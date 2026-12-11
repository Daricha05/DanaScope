// Module serveur uniquement : tout accès BDD aux briefs passe ici (ARCHITECTURE.md §9).
import { randomBytes, randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { SaveRequest } from "@/lib/api/brief";
import { emptyBriefData } from "@/lib/brief/defaults";
import { denormalize } from "@/lib/brief/denormalize";
import { migrateBriefData } from "@/lib/brief/migrate";
import { normalize } from "@/lib/brief/normalize";
import type { ExportBriefInput } from "@/lib/brief/export";
import { briefDataDraftSchema, validateAll } from "@/lib/brief/schema";
import { STEP_KEYS } from "@/lib/brief/steps";
import type { BriefData, BriefFileInfo, BriefStatus, StepKey } from "@/lib/brief/types";
import { db } from "./db";

/** État d'un brief tel que le questionnaire le reçoit (jamais l'id interne). */
export interface ClientBrief {
  token: string;
  reference: string;
  status: BriefStatus;
  data: BriefData;
  version: number;
  completedSteps: StepKey[];
  /** Index (0-11) de la dernière étape ouverte. */
  currentStep: number;
  updatedAt: string;
  /** Date d'envoi (ISO), `null` tant que le brief est un brouillon. */
  submittedAt: string | null;
}

/** Jetons acceptés : alphabet URL-safe (nanoid), le jeton de démo compris. */
const TOKEN_PATTERN = /^[\w-]{4,64}$/;

const isStepKey = (key: unknown): key is StepKey =>
  typeof key === "string" && (STEP_KEYS as readonly string[]).includes(key);

/** `completedSteps` est un tableau JSON (MySQL n'a pas de tableau natif). */
const stepKeys = (value: Prisma.JsonValue): StepKey[] =>
  Array.isArray(value) ? value.filter(isStepKey) : [];

const clientSelect = {
  token: true,
  reference: true,
  status: true,
  data: true,
  version: true,
  completedSteps: true,
  currentStep: true,
  updatedAt: true,
  submittedAt: true,
} satisfies Prisma.BriefSelect;

function toClientBrief(row: Prisma.BriefGetPayload<{ select: typeof clientSelect }>): ClientBrief {
  return {
    token: row.token,
    reference: row.reference,
    status: row.status,
    // Anciens documents : remis à la forme actuelle (schema_version).
    data: migrateBriefData(row.data),
    version: row.version,
    completedSteps: stepKeys(row.completedSteps),
    currentStep: row.currentStep,
    updatedAt: row.updatedAt.toISOString(),
    submittedAt: row.submittedAt?.toISOString() ?? null,
  };
}

export async function getBriefByToken(token: string): Promise<ClientBrief | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const row = await db.brief.findUnique({ where: { token }, select: clientSelect });
  return row ? toClientBrief(row) : null;
}

/**
 * Chargement du questionnaire par le client : renvoie le brief et note la première
 * ouverture (`firstOpenedAt` + événement OPENED, une seule fois).
 */
export async function openBrief(token: string): Promise<ClientBrief | null> {
  const brief = await getBriefByToken(token);
  if (!brief) return null;
  const now = new Date();
  const { count } = await db.brief.updateMany({
    where: { token, firstOpenedAt: null },
    data: { firstOpenedAt: now, lastActivityAt: now },
  });
  if (count > 0) {
    await db.briefEvent.create({ data: { brief: { connect: { token } }, type: "OPENED" } });
  }
  return brief;
}

// ---------------------------------------------------------------------------
// Sauvegarde automatique (ARCHITECTURE.md §4)
// ---------------------------------------------------------------------------

/**
 * Délais de transaction plus larges que ceux de Prisma (2 s d'attente, 5 s d'exécution) :
 * une base lente (Docker sous Windows, offre gratuite en ligne) ne doit pas faire échouer
 * une sauvegarde. Le client réessaie de toute façon en cas d'erreur 5xx.
 */
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;

export type SaveResult =
  | { ok: true; version: number; savedAt: string }
  | { ok: false; code: "NOT_FOUND" | "BRIEF_LOCKED" | "INVALID_DATA" }
  | { ok: false; code: "VERSION_CONFLICT"; version: number };

/**
 * Enregistre l'état envoyé par le questionnaire : validation du brouillon, normalisation,
 * verrou optimiste sur `version`, colonnes dénormalisées, événements STEP_COMPLETED (étapes
 * nouvellement enregistrées) et SAVED_OFFLINE_SYNC.
 */
export async function saveBrief(token: string, input: SaveRequest): Promise<SaveResult> {
  if (!TOKEN_PATTERN.test(token)) return { ok: false, code: "NOT_FOUND" };
  const parsed = briefDataDraftSchema.safeParse(input.data);
  if (!parsed.success) return { ok: false, code: "INVALID_DATA" };
  const data = normalize(parsed.data);
  const completedSteps = STEP_KEYS.filter((key) => input.completedSteps.includes(key));

  return db.$transaction(async (tx): Promise<SaveResult> => {
    const brief = await tx.brief.findUnique({
      where: { token },
      select: { id: true, status: true, version: true, completedSteps: true },
    });
    if (!brief) return { ok: false, code: "NOT_FOUND" };
    if (brief.status !== "DRAFT") return { ok: false, code: "BRIEF_LOCKED" };
    if (brief.version !== input.version) {
      return { ok: false, code: "VERSION_CONFLICT", version: brief.version };
    }

    // Le filtre sur la version rend la mise à jour atomique face à une requête concurrente.
    const { count } = await tx.brief.updateMany({
      where: { id: brief.id, version: input.version, status: "DRAFT" },
      data: {
        data: data as Prisma.InputJsonValue,
        version: { increment: 1 },
        currentStep: input.currentStep,
        completedSteps,
        ...denormalize(data, completedSteps),
        lastActivityAt: new Date(),
      },
    });
    if (count === 0) {
      // Modifié, envoyé ou supprimé entre la lecture et l'écriture.
      const current = await tx.brief.findUnique({
        where: { id: brief.id },
        select: { version: true, status: true },
      });
      if (!current) return { ok: false, code: "NOT_FOUND" };
      if (current.status !== "DRAFT") return { ok: false, code: "BRIEF_LOCKED" };
      return { ok: false, code: "VERSION_CONFLICT", version: current.version };
    }

    const events: Prisma.BriefEventCreateManyInput[] = completedSteps
      .filter((key) => !stepKeys(brief.completedSteps).includes(key))
      .map((step) => ({ briefId: brief.id, type: "STEP_COMPLETED", payload: { step } }));
    if (input.offline) events.push({ briefId: brief.id, type: "SAVED_OFFLINE_SYNC" });
    if (events.length > 0) await tx.briefEvent.createMany({ data: events });

    const saved = await tx.brief.findUnique({
      where: { id: brief.id },
      select: { version: true, updatedAt: true },
    });
    if (!saved) return { ok: false, code: "NOT_FOUND" };
    return { ok: true, version: saved.version, savedAt: saved.updatedAt.toISOString() };
  }, TRANSACTION_OPTIONS);
}

// ---------------------------------------------------------------------------
// Envoi (ARCHITECTURE.md §6)
// ---------------------------------------------------------------------------

export type SubmitResult =
  | { ok: true; submittedAt: string }
  | Exclude<SaveResult, { ok: true }>
  | { ok: false; code: "INCOMPLETE"; steps: { key: StepKey; count: number }[] };

/**
 * Enregistre l'état reçu (même procédure que la sauvegarde), vérifie les 12 étapes puis
 * passe le brief en SUBMITTED (événement SUBMITTED). Ensuite, le brief est en lecture seule.
 */
export async function submitBrief(token: string, input: SaveRequest): Promise<SubmitResult> {
  const saved = await saveBrief(token, input);
  if (!saved.ok) return saved;

  const brief = await db.brief.findUniqueOrThrow({
    where: { token },
    select: { id: true, data: true },
  });
  const data = migrateBriefData(brief.data);
  const invalid = validateAll(data);
  const steps = STEP_KEYS.filter((key) => invalid[key]).map((key) => ({
    key,
    count: Object.keys(invalid[key] ?? {}).length,
  }));
  if (steps.length > 0) return { ok: false, code: "INCOMPLETE", steps };

  const submittedAt = new Date();
  return db.$transaction(async (tx): Promise<SubmitResult> => {
    const { count } = await tx.brief.updateMany({
      where: { id: brief.id, status: "DRAFT", version: saved.version },
      data: {
        status: "SUBMITTED",
        submittedAt,
        completedSteps: [...STEP_KEYS],
        progress: 100,
        version: { increment: 1 },
        lastActivityAt: submittedAt,
      },
    });
    if (count === 0) {
      const current = await tx.brief.findUnique({
        where: { id: brief.id },
        select: { version: true, status: true },
      });
      if (!current) return { ok: false, code: "NOT_FOUND" };
      if (current.status !== "DRAFT") return { ok: false, code: "BRIEF_LOCKED" };
      return { ok: false, code: "VERSION_CONFLICT", version: current.version };
    }
    await tx.briefEvent.create({ data: { briefId: brief.id, type: "SUBMITTED" } });
    return { ok: true, submittedAt: submittedAt.toISOString() };
  }, TRANSACTION_OPTIONS);
}

// ---------------------------------------------------------------------------
// Export JSON (DATA_MODEL.md §4)
// ---------------------------------------------------------------------------

/** Brief et fichiers envoyés, prêts pour `buildExport`. */
export async function getBriefForExport(
  token: string,
): Promise<{ id: string; brief: ExportBriefInput; files: BriefFileInfo[] } | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const row = await db.brief.findUnique({
    where: { token },
    select: {
      id: true,
      reference: true,
      status: true,
      data: true,
      createdAt: true,
      updatedAt: true,
      submittedAt: true,
      files: {
        where: { status: "UPLOADED", deletedAt: null },
        select: { id: true, originalName: true, mimeType: true, sizeBytes: true, category: true },
      },
    },
  });
  if (!row) return null;
  const { id, files, ...brief } = row;
  return { id, brief: { ...brief, data: migrateBriefData(brief.data) }, files };
}

// ---------------------------------------------------------------------------
// Création (seed, tests ; l'admin s'en servira en M8)
// ---------------------------------------------------------------------------

/** Base32 sans caractères ambigus (ni 0, O, 1, I, L). */
const REFERENCE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Référence lisible `BS-AAAAMMJJ-XXXX` (DATA_MODEL.md §3). */
export function generateReference(date = new Date()): string {
  const day = date.toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = Array.from(
    { length: 4 },
    () => REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)],
  ).join("");
  return `BS-${day}-${suffix}`;
}

/** Jeton du lien client : 32 caractères URL-safe (192 bits, équivalent à nanoid(32)). */
export const generateToken = () => randomBytes(24).toString("base64url");

export interface CreateBriefInput {
  token?: string;
  reference?: string;
  data?: BriefData;
  createdById?: string;
  inviteName?: string;
  inviteEmail?: string;
  internalNote?: string;
}

/** Crée un brief vide (événement CREATED). Régénère la référence en cas de collision. */
export async function createBrief(input: CreateBriefInput = {}): Promise<ClientBrief> {
  const data = input.data ?? emptyBriefData();
  for (let attempt = 0; ; attempt++) {
    try {
      const row = await db.brief.create({
        data: {
          token: input.token ?? generateToken(),
          reference: input.reference ?? generateReference(),
          data: data as Prisma.InputJsonValue,
          completedSteps: [],
          ...denormalize(data, []),
          createdById: input.createdById,
          inviteName: input.inviteName,
          inviteEmail: input.inviteEmail,
          internalNote: input.internalNote,
          events: { create: { type: "CREATED" } },
        },
        select: clientSelect,
      });
      return toClientBrief(row);
    } catch (error) {
      const referenceTaken =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        String(error.meta?.target).includes("reference");
      if (!referenceTaken || input.reference || attempt >= 4) throw error;
    }
  }
}

/** Événement « lien de reprise envoyé » (le contrôle de débit est fait par la route). */
export async function recordResumeLinkSent(token: string): Promise<void> {
  await db.briefEvent.create({
    data: { brief: { connect: { token } }, type: "RESUME_LINK_SENT" },
  });
}
