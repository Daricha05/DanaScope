/**
 * Règles des fichiers (ARCHITECTURE.md §5), partagées par le navigateur (vérification avant
 * l'envoi) et le serveur (revérification à la demande d'URL et à la confirmation).
 */

export interface UploadLimits {
  fileBytes: number;
  videoBytes: number;
  totalBytes: number;
}

const MB = 1024 * 1024;

/** Limites par défaut ; le serveur les lit dans l'environnement (UPLOAD_MAX_*_MB). */
export const DEFAULT_UPLOAD_LIMITS: UploadLimits = {
  fileBytes: 10 * MB,
  videoBytes: 50 * MB,
  totalBytes: 150 * MB,
};

export function limitsFromEnv(env: Record<string, string | undefined>): UploadLimits {
  const mb = (value: string | undefined, fallback: number) => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? Math.round(n * MB) : fallback;
  };
  return {
    fileBytes: mb(env.UPLOAD_MAX_FILE_MB, DEFAULT_UPLOAD_LIMITS.fileBytes),
    videoBytes: mb(env.UPLOAD_MAX_VIDEO_MB, DEFAULT_UPLOAD_LIMITS.videoBytes),
    totalBytes: mb(env.UPLOAD_MAX_TOTAL_MB, DEFAULT_UPLOAD_LIMITS.totalBytes),
  };
}

export const ACCEPTED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "application/pdf",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/postscript",
] as const;

/** Les .ai/.eps ont souvent un type vide côté navigateur : on les envoie en PostScript. */
const POSTSCRIPT_EXTENSIONS = [".ai", ".eps"];

/** Type MIME retenu pour l'envoi, ou null si le fichier n'est pas accepté. */
export function resolveMimeType(file: { type: string; name: string }): string | null {
  if ((ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type)) return file.type;
  const name = file.name.toLowerCase();
  return POSTSCRIPT_EXTENSIONS.some((ext) => name.endsWith(ext)) ? "application/postscript" : null;
}

export const isAcceptedType = (file: { type: string; name: string }) =>
  resolveMimeType(file) !== null;

export const isVideo = (mimeType: string) => mimeType.startsWith("video/");

/** Catégories jamais recompressées (le logo doit rester intact). */
const NEVER_COMPRESSED_CATEGORIES = ["logo"];

/** Images recompressées dans le navigateur au-delà de 1 Mo (jamais SVG, PDF ni logos). */
export const COMPRESS_THRESHOLD_BYTES = 1 * MB;

export function shouldCompress(file: { type: string; size: number }, category: string): boolean {
  return (
    ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
    file.size > COMPRESS_THRESHOLD_BYTES &&
    !NEVER_COMPRESSED_CATEGORIES.includes(category)
  );
}

/** Taille lisible : 18 Ko, 2,4 Mo. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < MB) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / MB).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}

export type FileProblem =
  | { code: "TYPE"; name: string }
  | { code: "SIZE"; name: string; max: number; video: boolean }
  | { code: "TOTAL"; max: number };

/**
 * Problème bloquant pour ce fichier, ou null. `skipSize` : la taille sera revérifiée après
 * la compression (une photo de 12 Mo peut passer sous la limite une fois compressée).
 */
export function checkFile(
  file: { type: string; name: string; size: number },
  currentTotalBytes: number,
  limits: UploadLimits,
  { skipSize = false }: { skipSize?: boolean } = {},
): FileProblem | null {
  const mimeType = resolveMimeType(file);
  if (!mimeType) return { code: "TYPE", name: file.name };
  if (skipSize) return null;
  const video = isVideo(mimeType);
  const max = video ? limits.videoBytes : limits.fileBytes;
  if (file.size > max) return { code: "SIZE", name: file.name, max, video };
  if (currentTotalBytes + file.size > limits.totalBytes) {
    return { code: "TOTAL", max: limits.totalBytes };
  }
  return null;
}

/** Message affiché au client (texte poli qui dit quoi faire). */
export function fileProblemMessage(problem: FileProblem): string {
  switch (problem.code) {
    case "TYPE":
      return `« ${problem.name} » n'est pas un format accepté (images, PDF, vidéos, documents Office, AI, EPS).`;
    case "SIZE":
      return `« ${problem.name} » dépasse ${formatBytes(problem.max)}${problem.video ? " pour une vidéo" : ""}. Réduisez sa taille puis réessayez.`;
    case "TOTAL":
      return `Le brief ne peut pas dépasser ${formatBytes(problem.max)} de fichiers au total.`;
  }
}

/** Nom de fichier sûr pour la clé de stockage : « Mon Logo (1).PNG » → « mon-logo-1.png ». */
export function storageFileName(fullName: string, mimeType: string): string {
  const name = fullName.split(/[\\/]/).pop() ?? "";
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const rawExt = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  const ext = /^[a-z0-9]{1,8}$/.test(rawExt) ? rawExt : (EXTENSION_BY_MIME[mimeType] ?? "bin");
  return `${base || "fichier"}.${ext}`;
}

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};
