import { z } from "zod";
import { STEP_KEYS, TOTAL_STEPS } from "@/lib/brief/steps";
import type { StepKey } from "@/lib/brief/types";

/**
 * Contrat de l'API publique du questionnaire (/api/b/{token}), partagé par le navigateur
 * (useAutosave) et les route handlers. `data` est validé à part par briefDataDraftSchema.
 */

export const saveRequestSchema = z.object({
  data: z.unknown(),
  version: z.number().int().min(0),
  currentStep: z
    .number()
    .int()
    .min(0)
    .max(TOTAL_STEPS - 1),
  completedSteps: z.array(z.enum(STEP_KEYS)).max(TOTAL_STEPS),
  /** Envoi d'un brouillon fait hors ligne (événement SAVED_OFFLINE_SYNC). */
  offline: z.boolean().optional(),
});

export type SaveRequest = z.infer<typeof saveRequestSchema>;

export interface SaveResponse {
  version: number;
  savedAt: string;
}

export const resumeLinkRequestSchema = z.object({
  email: z.string().trim().max(200),
});

export type ApiErrorCode =
  | "NOT_FOUND"
  | "BRIEF_LOCKED"
  | "VERSION_CONFLICT"
  | "INCOMPLETE"
  | "INVALID_REQUEST"
  | "INVALID_DATA"
  | "INVALID_EMAIL"
  | "RATE_LIMITED"
  | "EMAIL_FAILED"
  | "FILE_REJECTED"
  | "UPLOAD_INCOMPLETE"
  | "UNAUTHORIZED"
  | "SERVER_ERROR";

/** Format de toutes les réponses d'erreur. */
export interface ApiError {
  error: { code: ApiErrorCode; message: string };
  /** VERSION_CONFLICT : version actuelle côté serveur. */
  version?: number;
}

/** 422 INCOMPLETE : étapes à compléter et nombre d'informations manquantes. */
export interface IncompleteError {
  error: { code: "INCOMPLETE"; message: string; steps: { key: StepKey; count: number }[] };
}

export interface SubmitResponse {
  submittedAt: string;
}

/** POST /api/b/{token}/files : demande d'URL d'envoi présignée. */
export const uploadRequestSchema = z.object({
  field: z.string().max(120),
  category: z.string().max(40),
  name: z.string().min(1).max(255),
  mimeType: z.string().max(120),
  size: z.number().int().positive(),
});
export type UploadRequestBody = z.infer<typeof uploadRequestSchema>;

export interface UploadTicket {
  fileId: string;
  uploadUrl: string;
  headers: Record<string, string>;
}

/** Fichier confirmé (PATCH /api/b/{token}/files/{fileId}). */
export interface FileResponse {
  file: {
    id: string;
    name: string;
    size: number;
    mimeType: string;
    category: string;
    previewUrl?: string;
  };
}
