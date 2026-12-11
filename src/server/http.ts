// Module serveur uniquement : réponses des route handlers de l'API publique.
import { NextResponse } from "next/server";
import type { ApiError, ApiErrorCode } from "@/lib/api/brief";
import { fileProblemMessage } from "@/lib/brief/files";
import { fr } from "@/lib/i18n/fr";
import type { FileError } from "./files";
import { LIMITS, rateLimit } from "./rateLimit";

const STATUS: Record<ApiErrorCode, number> = {
  NOT_FOUND: 404,
  BRIEF_LOCKED: 409,
  VERSION_CONFLICT: 409,
  INCOMPLETE: 422,
  INVALID_REQUEST: 400,
  INVALID_DATA: 422,
  INVALID_EMAIL: 422,
  RATE_LIMITED: 429,
  EMAIL_FAILED: 502,
  FILE_REJECTED: 422,
  UPLOAD_INCOMPLETE: 409,
  UNAUTHORIZED: 401,
  SERVER_ERROR: 500,
};

/** Réponse d'erreur `{ error: { code, message } }` (message court, poli, en français). */
export function apiError(
  code: ApiErrorCode,
  extra: Omit<ApiError, "error"> = {},
  headers?: HeadersInit,
  message: string = fr.api[code],
): NextResponse<ApiError> {
  return NextResponse.json(
    { error: { code, message }, ...extra },
    { status: STATUS[code], headers: { "Cache-Control": "no-store", ...headers } },
  );
}

export const noStore = { "Cache-Control": "no-store" } as const;

/** Adresse IP du client (derrière un proxy : premier élément de X-Forwarded-For). */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

/** Limite par IP commune à toutes les routes /api/b/* ; renvoie une réponse 429 si dépassée. */
export async function limitByIp(request: Request): Promise<NextResponse<ApiError> | null> {
  const { ok, retryAfter } = await rateLimit(
    `ip:${clientIp(request)}`,
    LIMITS.ip.limit,
    LIMITS.ip.window,
  );
  return ok ? null : apiError("RATE_LIMITED", {}, { "Retry-After": String(retryAfter) });
}

/** Lit un corps JSON ; `undefined` si le corps n'est pas du JSON. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return JSON.parse(await request.text());
  } catch {
    return undefined;
  }
}

/** Toute exception imprévue devient une erreur générique (aucune trace de pile renvoyée). */
export function withErrors<A extends unknown[]>(
  handler: (...args: A) => Promise<Response>,
): (...args: A) => Promise<Response> {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (error) {
      console.error(error);
      return apiError("SERVER_ERROR");
    }
  };
}

/** Réponse d'erreur d'une opération sur un fichier (message précis si le fichier est refusé). */
export function fileError(result: FileError): NextResponse<ApiError> {
  if (result.code === "FILE_REJECTED") {
    return apiError("FILE_REJECTED", {}, undefined, fileProblemMessage(result.problem));
  }
  return apiError(result.code);
}

/** Limite par jeton des opérations sur les fichiers ; réponse 429 si dépassée. */
export async function limitFiles(token: string): Promise<NextResponse<ApiError> | null> {
  const { ok, retryAfter } = await rateLimit(`files:${token}`, LIMITS.files.limit, LIMITS.files.window);
  return ok ? null : apiError("RATE_LIMITED", {}, { "Retry-After": String(retryAfter) });
}
