// Module serveur uniquement : fichiers des briefs (ARCHITECTURE.md §5).
import { randomBytes } from "node:crypto";
import {
  checkFile,
  isVideo,
  limitsFromEnv,
  resolveMimeType,
  storageFileName,
  type FileProblem,
  type UploadLimits,
} from "@/lib/brief/files";
import { db } from "./db";
import { IMAGE_HEADER_BYTES, readImageSize } from "./imageSize";
import { getStorage, type Storage } from "./storage";

/** Fichier tel que le questionnaire l'affiche. */
export interface ClientFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  category: string;
  /** Images : URL de lecture signée (1 h). */
  previewUrl?: string;
}

export const uploadLimits = (): UploadLimits => limitsFromEnv(process.env);

/** Fichiers restés PENDING au-delà de ce délai : supprimés par le nettoyage. */
export const PENDING_TTL_MS = 24 * 60 * 60 * 1000;

const TOKEN_PATTERN = /^[\w-]{4,64}$/;
const FILE_ID_PATTERN = /^[\w-]{8,40}$/;
/** Chemins de champ admis (DATA_MODEL.md §3, `BriefFile.field`). */
const FIELD_PATTERN = /^[a-z_]+(\.[\w-]+){1,4}$/;
const CATEGORY_PATTERN = /^[a-z0-9_]{1,40}$/;

export interface UploadInput {
  field: string;
  category: string;
  name: string;
  mimeType: string;
  size: number;
}

export type FileError =
  | { ok: false; code: "NOT_FOUND" | "BRIEF_LOCKED" | "INVALID_REQUEST" | "UPLOAD_INCOMPLETE" }
  | { ok: false; code: "FILE_REJECTED"; problem: FileProblem };

async function draftBrief(token: string) {
  if (!TOKEN_PATTERN.test(token)) return null;
  return db.brief.findUnique({ where: { token }, select: { id: true, status: true } });
}

/** Octets déjà utilisés par le brief (fichiers envoyés ou en cours, non supprimés). */
async function usedBytes(briefId: string): Promise<number> {
  const { _sum } = await db.briefFile.aggregate({
    where: { briefId, deletedAt: null, status: { in: ["PENDING", "UPLOADED"] } },
    _sum: { sizeBytes: true },
  });
  return _sum.sizeBytes ?? 0;
}

const newFileId = () => randomBytes(12).toString("base64url").replace(/[-_]/g, "x");

/** Étape 3 : vérifie, crée le BriefFile PENDING et renvoie l'URL d'envoi présignée. */
export async function createUpload(
  token: string,
  input: UploadInput,
  storage: Storage = getStorage(),
): Promise<
  { ok: true; fileId: string; uploadUrl: string; headers: Record<string, string> } | FileError
> {
  if (
    !FIELD_PATTERN.test(input.field) ||
    !CATEGORY_PATTERN.test(input.category) ||
    !Number.isInteger(input.size) ||
    input.size <= 0
  ) {
    return { ok: false, code: "INVALID_REQUEST" };
  }
  const brief = await draftBrief(token);
  if (!brief) return { ok: false, code: "NOT_FOUND" };
  if (brief.status !== "DRAFT") return { ok: false, code: "BRIEF_LOCKED" };

  const mimeType = resolveMimeType({ type: input.mimeType, name: input.name });
  const problem = checkFile(
    { type: mimeType ?? input.mimeType, name: input.name, size: input.size },
    await usedBytes(brief.id),
    uploadLimits(),
  );
  if (problem || !mimeType) {
    return { ok: false, code: "FILE_REJECTED", problem: problem ?? { code: "TYPE", name: input.name } };
  }

  const id = newFileId();
  const storageKey = `briefs/${brief.id}/${id}-${storageFileName(input.name, mimeType)}`;
  await db.briefFile.create({
    data: {
      id,
      briefId: brief.id,
      field: input.field,
      category: input.category,
      originalName: input.name.slice(0, 200),
      mimeType,
      sizeBytes: input.size,
      storageKey,
    },
  });
  const { url, headers } = await storage.presignPut(storageKey, mimeType, input.size);
  return { ok: true, fileId: id, uploadUrl: url, headers };
}

async function findFile(token: string, fileId: string) {
  if (!FILE_ID_PATTERN.test(fileId)) return null;
  const brief = await draftBrief(token);
  if (!brief) return null;
  const file = await db.briefFile.findFirst({
    where: { id: fileId, briefId: brief.id, deletedAt: null },
  });
  return file ? { brief, file } : null;
}

/** Étape 5 : contrôle de l'objet réellement stocké, puis UPLOADED (+ dimensions des images). */
export async function confirmUpload(
  token: string,
  fileId: string,
  storage: Storage = getStorage(),
): Promise<{ ok: true; file: ClientFile } | FileError> {
  const found = await findFile(token, fileId);
  if (!found) return { ok: false, code: "NOT_FOUND" };
  const { brief, file } = found;
  if (brief.status !== "DRAFT") return { ok: false, code: "BRIEF_LOCKED" };
  if (file.status === "UPLOADED") return { ok: true, file: await toClientFile(file, storage) };

  const object = await storage.head(file.storageKey);
  if (!object) return { ok: false, code: "UPLOAD_INCOMPLETE" };

  // Taille et type réels : un objet différent de celui annoncé est refusé et supprimé.
  const limits = uploadLimits();
  const max = isVideo(file.mimeType) ? limits.videoBytes : limits.fileBytes;
  const realType = object.contentType.split(";")[0]!.trim();
  if (object.size > max || object.size > file.sizeBytes || realType !== file.mimeType) {
    await storage.remove(file.storageKey);
    await db.briefFile.update({ where: { id: file.id }, data: { status: "FAILED" } });
    return {
      ok: false,
      code: "FILE_REJECTED",
      problem: { code: "SIZE", name: file.originalName, max, video: isVideo(file.mimeType) },
    };
  }

  let dimensions: { width: number; height: number } | null = null;
  if (file.mimeType.startsWith("image/") && file.mimeType !== "image/svg+xml") {
    dimensions = readImageSize(await storage.readStart(file.storageKey, IMAGE_HEADER_BYTES));
  }
  const updated = await db.briefFile.update({
    where: { id: file.id },
    data: {
      status: "UPLOADED",
      sizeBytes: object.size,
      width: dimensions?.width ?? null,
      height: dimensions?.height ?? null,
    },
  });
  return { ok: true, file: await toClientFile(updated, storage) };
}

/** Étape 6 : suppression logique (le client retire l'id de `data`). */
export async function deleteFile(
  token: string,
  fileId: string,
): Promise<{ ok: true } | FileError> {
  const found = await findFile(token, fileId);
  if (!found) return { ok: false, code: "NOT_FOUND" };
  if (found.brief.status !== "DRAFT") return { ok: false, code: "BRIEF_LOCKED" };
  await db.briefFile.update({ where: { id: fileId }, data: { deletedAt: new Date() } });
  return { ok: true };
}

async function toClientFile(
  file: { id: string; originalName: string; sizeBytes: number; mimeType: string; category: string; storageKey: string },
  storage: Storage,
): Promise<ClientFile> {
  return {
    id: file.id,
    name: file.originalName,
    size: file.sizeBytes,
    mimeType: file.mimeType,
    category: file.category,
    previewUrl: file.mimeType.startsWith("image/")
      ? await storage.presignGet(file.storageKey)
      : undefined,
  };
}

/** Fichiers envoyés d'un brief, avec aperçus signés (chargement du questionnaire). */
export async function listClientFiles(
  token: string,
  storage: Storage = getStorage(),
): Promise<ClientFile[]> {
  if (!TOKEN_PATTERN.test(token)) return [];
  const files = await db.briefFile.findMany({
    where: { brief: { token }, status: "UPLOADED", deletedAt: null },
    orderBy: { createdAt: "asc" },
  });
  return Promise.all(files.map((f) => toClientFile(f, storage)));
}

/**
 * Nettoyage (route cron) : efface du stockage les fichiers supprimés et ceux restés
 * PENDING ou FAILED depuis plus de 24 h, puis leurs lignes.
 */
export async function cleanupFiles(
  storage: Storage = getStorage(),
  now = new Date(),
): Promise<{ removed: number; failed: number }> {
  const files = await db.briefFile.findMany({
    where: {
      OR: [
        { deletedAt: { not: null } },
        {
          status: { in: ["PENDING", "FAILED"] },
          createdAt: { lt: new Date(now.getTime() - PENDING_TTL_MS) },
        },
      ],
    },
    select: { id: true, storageKey: true },
    take: 500,
  });
  let failed = 0;
  const removed: string[] = [];
  for (const file of files) {
    try {
      await storage.remove(file.storageKey);
      removed.push(file.id);
    } catch (error) {
      failed += 1;
      console.error(`Nettoyage : ${file.storageKey}`, error);
    }
  }
  await db.briefFile.deleteMany({ where: { id: { in: removed } } });
  return { removed: removed.length, failed };
}
