import type { ApiError, FileResponse, UploadTicket } from "@/lib/api/brief";
import {
  checkFile,
  DEFAULT_UPLOAD_LIMITS,
  fileProblemMessage,
  resolveMimeType,
  shouldCompress,
  type UploadLimits,
} from "@/lib/brief/files";

/**
 * Envoi de fichiers. L'interface `Uploader` isole les champs du mode d'envoi :
 * `createS3Uploader` (URL présignée, ARCHITECTURE.md §5) dans le questionnaire,
 * `fakeUploader` (simulé) pour la page /dev/fields.
 */

export interface UploadRequest {
  file: File;
  /** Chemin du champ dans le brief (ex. "company.logo_files"). */
  field: string;
  category: string;
  /** Octets déjà utilisés par le brief (limite totale). */
  usedBytes: number;
  onProgress: (percent: number) => void;
  signal?: AbortSignal;
}

export interface UploadResult {
  id: string;
  name: string;
  /** Taille réellement envoyée (après compression éventuelle). */
  size: number;
  mimeType: string;
  /** URL d'aperçu à afficher pour une image. */
  previewUrl?: string;
}

export interface Uploader {
  limits: UploadLimits;
  upload(request: UploadRequest): Promise<UploadResult>;
  remove(id: string): Promise<void>;
}

/** Erreur dont le message peut être affiché tel quel au client. */
export class UploadError extends Error {}

export { formatBytes } from "@/lib/brief/files";

const randomId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const localPreview = (file: File) =>
  file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;

/**
 * Envoi simulé : progression sur ~1 s, aperçu par URL d'objet local (valable tant que
 * la page est ouverte). Rien ne quitte le navigateur.
 */
export const fakeUploader: Uploader = {
  limits: DEFAULT_UPLOAD_LIMITS,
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
            name: file.name,
            size: file.size,
            mimeType: file.type,
            previewUrl: localPreview(file),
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

/** Compression dans le navigateur (2 400 px, qualité 0,82), chargée seulement si besoin. */
async function compress(file: File, signal?: AbortSignal): Promise<File> {
  const { default: imageCompression } = await import("browser-image-compression");
  const output = await imageCompression(file, {
    maxWidthOrHeight: 2400,
    initialQuality: 0.82,
    maxSizeMB: 1.4,
    // Le worker serait chargé depuis un CDN externe : compression sur le fil principal.
    useWebWorker: false,
    signal,
  });
  // Rien gagné (image déjà optimisée) : on garde l'original.
  return output.size < file.size ? new File([output], file.name, { type: file.type }) : file;
}

async function apiFailure(response: Response): Promise<UploadError> {
  const body = (await response.json().catch(() => null)) as ApiError | null;
  return new UploadError(
    body?.error.code === "FILE_REJECTED" || body?.error.code === "BRIEF_LOCKED"
      ? body.error.message
      : "",
  );
}

/** PUT direct vers le stockage, en XHR pour suivre la progression réelle. */
function put(
  ticket: UploadTicket,
  file: File,
  onProgress: (percent: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", ticket.uploadUrl);
    for (const [name, value] of Object.entries(ticket.headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new UploadError(""));
    xhr.onerror = () => reject(new UploadError(""));
    xhr.onabort = () => reject(new DOMException("Envoi annulé", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort());
    xhr.send(file);
  });
}

/** Envoi réel : URL présignée → PUT (progression) → confirmation par le serveur. */
export function createS3Uploader(token: string, limits: UploadLimits): Uploader {
  const base = `/api/b/${encodeURIComponent(token)}/files`;
  return {
    limits,
    async upload({ file: original, field, category, usedBytes, onProgress, signal }) {
      const mimeType = resolveMimeType(original);
      let file = original;
      if (shouldCompress(original, category)) {
        try {
          file = await compress(original, signal);
        } catch (error) {
          if ((error as Error).name === "AbortError") throw error;
          // Compression impossible (format exotique) : on tente l'original.
          console.warn("Compression impossible, envoi de l'original :", error);
        }
      }
      const problem = checkFile(file, usedBytes, limits);
      if (problem || !mimeType) {
        throw new UploadError(fileProblemMessage(problem ?? { code: "TYPE", name: file.name }));
      }

      const ticketResponse = await fetch(base, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field, category, name: original.name, mimeType, size: file.size }),
        signal,
      });
      if (!ticketResponse.ok) throw await apiFailure(ticketResponse);
      const ticket = (await ticketResponse.json()) as UploadTicket;

      await put(ticket, file, onProgress, signal);

      const confirm = await fetch(`${base}/${ticket.fileId}`, { method: "PATCH", signal });
      if (!confirm.ok) throw await apiFailure(confirm);
      const { file: saved } = (await confirm.json()) as FileResponse;
      onProgress(100);
      return {
        id: saved.id,
        name: saved.name,
        size: saved.size,
        mimeType: saved.mimeType,
        // Aperçu local immédiat (l'URL signée du serveur prend le relais au rechargement).
        previewUrl: localPreview(file) ?? saved.previewUrl,
      };
    },
    async remove(id) {
      const response = await fetch(`${base}/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!response.ok && response.status !== 404) throw await apiFailure(response);
    },
  };
}
