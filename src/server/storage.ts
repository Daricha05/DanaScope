// Module serveur uniquement : stockage des fichiers (ARCHITECTURE.md §5).
import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { open } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Deux pilotes derrière la même interface (STORAGE_DRIVER) :
 * - `s3` : S3, Cloudflare R2 ou MinIO, URL présignées par le SDK AWS ;
 * - `local` (développement) : fichiers dans STORAGE_LOCAL_DIR, URL signées (HMAC) servies
 *   par /api/storage/[...key]. Le parcours du navigateur est identique : PUT direct sur
 *   l'URL reçue, le contenu ne transite jamais par les routes de l'API du brief.
 */

export interface ObjectInfo {
  size: number;
  contentType: string;
}

export interface PresignedUpload {
  url: string;
  headers: Record<string, string>;
}

export interface Storage {
  presignPut(key: string, contentType: string, size: number): Promise<PresignedUpload>;
  presignGet(key: string, options?: { fileName?: string; expiresIn?: number }): Promise<string>;
  head(key: string): Promise<ObjectInfo | null>;
  /** Premiers octets de l'objet (lecture des dimensions d'une image). */
  readStart(key: string, bytes: number): Promise<Uint8Array>;
  remove(key: string): Promise<void>;
}

/** Durées de validité (ARCHITECTURE.md §5). */
export const PUT_EXPIRES_IN = 10 * 60;
export const GET_EXPIRES_IN = 60 * 60;

const attachment = (fileName: string) =>
  `attachment; filename="${fileName.replace(/["\\\r\n]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;

// ---------------------------------------------------------------------------
// Pilote S3
// ---------------------------------------------------------------------------

function s3Storage(env: NodeJS.ProcessEnv): Storage {
  const bucket = env.S3_BUCKET || "briefsite";
  const client = new S3Client({
    region: env.S3_REGION || "auto",
    endpoint: env.S3_ENDPOINT || undefined,
    forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "",
    },
  });

  return {
    async presignPut(key, contentType, size) {
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: size,
      });
      const url = await getSignedUrl(client, command, { expiresIn: PUT_EXPIRES_IN });
      return { url, headers: { "Content-Type": contentType } };
    },
    presignGet(key, { fileName, expiresIn = GET_EXPIRES_IN } = {}) {
      const command = new GetObjectCommand({
        Bucket: bucket,
        Key: key,
        ...(fileName && { ResponseContentDisposition: attachment(fileName) }),
      });
      return getSignedUrl(client, command, { expiresIn });
    },
    async head(key) {
      try {
        const out = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return { size: out.ContentLength ?? 0, contentType: out.ContentType ?? "" };
      } catch (error) {
        const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata
          ?.httpStatusCode;
        if (status === 404) return null;
        throw error;
      }
    },
    async readStart(key, bytes) {
      const out = await client.send(
        new GetObjectCommand({ Bucket: bucket, Key: key, Range: `bytes=0-${bytes - 1}` }),
      );
      return out.Body ? await out.Body.transformToByteArray() : new Uint8Array();
    },
    async remove(key) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
  };
}

// ---------------------------------------------------------------------------
// Pilote local (développement)
// ---------------------------------------------------------------------------

export type LocalOperation = "put" | "get";

export interface LocalGrant {
  op: LocalOperation;
  key: string;
  /** Expiration (secondes depuis l'époque Unix). */
  exp: number;
  /** PUT : type et taille maximale autorisés. */
  type?: string;
  size?: number;
  /** GET : nom proposé au téléchargement. */
  name?: string;
}

const grantString = (g: LocalGrant) =>
  [g.op, g.key, g.exp, g.type ?? "", g.size ?? "", g.name ?? ""].join("\n");

export function signLocalGrant(grant: LocalGrant, secret: string): string {
  return createHmac("sha256", secret).update(grantString(grant)).digest("base64url");
}

export function verifyLocalGrant(
  grant: LocalGrant,
  signature: string,
  secret: string,
  now = Date.now(),
): boolean {
  if (grant.exp * 1000 < now) return false;
  const expected = Buffer.from(signLocalGrant(grant, secret));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Clé valide : segments sans « .. », caractères sûrs (les clés viennent du serveur). */
export const isSafeKey = (key: string) =>
  /^[a-z0-9][a-z0-9/_.-]*$/i.test(key) && !key.split("/").some((s) => s === "" || s === "..");

export function localGrantUrl(baseUrl: string, grant: LocalGrant, secret: string): string {
  const params = new URLSearchParams({ op: grant.op, exp: String(grant.exp) });
  if (grant.type) params.set("type", grant.type);
  if (grant.size !== undefined) params.set("size", String(grant.size));
  if (grant.name) params.set("name", grant.name);
  params.set("sig", signLocalGrant(grant, secret));
  return `${baseUrl}/api/storage/${grant.key}?${params}`;
}

export function localSecret(env: NodeJS.ProcessEnv = process.env): string {
  const secret = env.STORAGE_LOCAL_SECRET || env.AUTH_SECRET;
  if (secret) return secret;
  if (env.NODE_ENV === "production") throw new Error("STORAGE_LOCAL_SECRET is missing");
  return "briefsite-dev-storage-secret";
}

export const localDir = (env: NodeJS.ProcessEnv = process.env) =>
  path.resolve(env.STORAGE_LOCAL_DIR || ".storage");

/** Chemin disque d'une clé (et de ses métadonnées : type de contenu). */
export function localPaths(key: string, env: NodeJS.ProcessEnv = process.env) {
  if (!isSafeKey(key)) throw new Error("Invalid storage key");
  const file = path.join(localDir(env), ...key.split("/"));
  return { file, meta: `${file}.meta.json` };
}

export async function writeLocalObject(
  key: string,
  body: Uint8Array,
  contentType: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  const { file, meta } = localPaths(key, env);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
  await writeFile(meta, JSON.stringify({ contentType }));
}

export async function readLocalObject(
  key: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ body: Buffer; contentType: string } | null> {
  const { file, meta } = localPaths(key, env);
  try {
    const [body, info] = await Promise.all([readFile(file), readFile(meta, "utf8")]);
    return { body, contentType: (JSON.parse(info) as { contentType: string }).contentType };
  } catch {
    return null;
  }
}

function localStorage(env: NodeJS.ProcessEnv): Storage {
  const baseUrl = () => (env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const exp = (seconds: number) => Math.floor(Date.now() / 1000) + seconds;

  return {
    async presignPut(key, contentType, size) {
      const grant: LocalGrant = { op: "put", key, exp: exp(PUT_EXPIRES_IN), type: contentType, size };
      return {
        url: localGrantUrl(baseUrl(), grant, localSecret(env)),
        headers: { "Content-Type": contentType },
      };
    },
    async presignGet(key, { fileName, expiresIn = GET_EXPIRES_IN } = {}) {
      const grant: LocalGrant = { op: "get", key, exp: exp(expiresIn), name: fileName };
      return localGrantUrl(baseUrl(), grant, localSecret(env));
    },
    async head(key) {
      const { file, meta } = localPaths(key, env);
      try {
        const [info, raw] = await Promise.all([stat(file), readFile(meta, "utf8")]);
        return { size: info.size, contentType: (JSON.parse(raw) as { contentType: string }).contentType };
      } catch {
        return null;
      }
    },
    async readStart(key, bytes) {
      const handle = await open(localPaths(key, env).file, "r");
      try {
        const buffer = Buffer.alloc(bytes);
        const { bytesRead } = await handle.read(buffer, 0, bytes, 0);
        return buffer.subarray(0, bytesRead);
      } finally {
        await handle.close();
      }
    },
    async remove(key) {
      const { file, meta } = localPaths(key, env);
      await Promise.all([rm(file, { force: true }), rm(meta, { force: true })]);
    },
  };
}

// ---------------------------------------------------------------------------

export const storageDriver = (env: NodeJS.ProcessEnv = process.env) =>
  env.STORAGE_DRIVER === "local" ? "local" : "s3";

export function getStorage(env: NodeJS.ProcessEnv = process.env): Storage {
  return storageDriver(env) === "local" ? localStorage(env) : s3Storage(env);
}

export { attachment as contentDisposition };
