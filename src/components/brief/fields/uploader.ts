/**
 * Envoi de fichiers. L'interface `Uploader` isole les champs du mode d'envoi :
 * M2-M5 utilisent `fakeUploader` (simulé), M6 le remplacera par un envoi S3 présigné.
 */

export interface UploadRequest {
  file: File;
  /** Chemin du champ dans le brief (ex. "company.logo_files"). */
  field: string;
  category: string;
  onProgress: (percent: number) => void;
  signal?: AbortSignal;
}

export interface UploadResult {
  id: string;
  /** URL d'aperçu à afficher pour une image. */
  previewUrl?: string;
}

export interface Uploader {
  upload(request: UploadRequest): Promise<UploadResult>;
  remove(id: string): Promise<void>;
}

/** Limites par défaut (ARCHITECTURE.md §5) ; M6 les lira depuis l'environnement. */
export const UPLOAD_LIMITS = {
  fileBytes: 10 * 1024 * 1024,
  videoBytes: 50 * 1024 * 1024,
  totalBytes: 150 * 1024 * 1024,
} as const;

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

/** Extensions acceptées en plus des types MIME (les .ai/.eps ont souvent un type vide). */
const ACCEPTED_EXTENSIONS = [".ai", ".eps"];

export function isAcceptedType(file: Pick<File, "type" | "name">): boolean {
  const name = file.name.toLowerCase();
  return (
    (ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type) ||
    ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext))
  );
}

/** Message d'erreur si le fichier est refusé avant l'envoi, sinon null. */
export function checkFile(
  file: Pick<File, "type" | "name" | "size">,
  currentTotalBytes: number,
): string | null {
  if (!isAcceptedType(file)) {
    return `« ${file.name} » n'est pas un format accepté (images, PDF, vidéos, documents Office, AI, EPS).`;
  }
  const isVideo = file.type.startsWith("video/");
  const max = isVideo ? UPLOAD_LIMITS.videoBytes : UPLOAD_LIMITS.fileBytes;
  if (file.size > max) {
    return `« ${file.name} » dépasse ${formatBytes(max)}${isVideo ? " pour une vidéo" : ""}. Réduisez sa taille puis réessayez.`;
  }
  if (currentTotalBytes + file.size > UPLOAD_LIMITS.totalBytes) {
    return `Le brief ne peut pas dépasser ${formatBytes(UPLOAD_LIMITS.totalBytes)} de fichiers au total.`;
  }
  return null;
}

/** Taille lisible : 18 Ko, 2,4 Mo. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / 1024 / 1024).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}

const randomId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

/**
 * Envoi simulé : progression sur ~1 s, aperçu par URL d'objet local (valable tant que
 * la page est ouverte). Rien ne quitte le navigateur.
 */
export const fakeUploader: Uploader = {
  upload({ file, onProgress, signal }) {
    return new Promise((resolve, reject) => {
      let percent = 0;
      const timer = setInterval(() => {
        percent = Math.min(100, percent + 20);
        onProgress(percent);
        if (percent === 100) {
          clearInterval(timer);
          resolve({
            id: `local-${randomId()}`,
            previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
          });
        }
      }, 180);
      signal?.addEventListener("abort", () => {
        clearInterval(timer);
        reject(new DOMException("Envoi annulé", "AbortError"));
      });
    });
  },
  async remove() {},
};
