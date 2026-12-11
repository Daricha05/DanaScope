import { createBrief, getBriefByToken } from "./briefs";
import { LIMITS, rateLimit } from "./rateLimit";

/**
 * Brief créé depuis la page d'accueil publique (`/`), sans invitation de l'agence.
 * Cookie : retrouver son brief en revenant sur `/` avec le même navigateur.
 */
export const LAST_BRIEF_COOKIE = "briefsite_brief";
export const LAST_BRIEF_MAX_AGE = 60 * 60 * 24 * 90; // 90 jours

export type StartResult = { ok: true; token: string } | { ok: false };

export async function startPublicBrief(ip: string): Promise<StartResult> {
  const { ok } = await rateLimit(`create:${ip}`, LIMITS.create.limit, LIMITS.create.window);
  if (!ok) return { ok: false };
  const brief = await createBrief();
  return { ok: true, token: brief.token };
}

/** Jeton du brief en cours de ce navigateur, s'il existe encore et n'est pas envoyé. */
export async function resumableToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  const brief = await getBriefByToken(token);
  return brief?.status === "DRAFT" ? brief.token : null;
}
