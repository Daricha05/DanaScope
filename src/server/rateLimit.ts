import { db } from "./db";

/**
 * Limitation de débit à fenêtre fixe, stockée dans PostgreSQL (table RateLimit, sans Redis).
 * Une seule requête SQL atomique : incrémente le compteur ou repart à 1 si la fenêtre est
 * échue.
 */

export interface RateLimitResult {
  ok: boolean;
  /** Secondes avant la fin de la fenêtre. */
  retryAfter: number;
}

export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const rows = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, now() + (${windowSeconds}::int * interval '1 second'))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= now() THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;
  const row = rows[0];
  if (!row) return { ok: true, retryAfter: 0 };
  return {
    ok: row.count <= limit,
    retryAfter: Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 1000)),
  };
}

/** Limites des routes publiques du questionnaire (ARCHITECTURE.md §4 et §8). */
export const LIMITS = {
  /** Sauvegardes : 60 par minute et par jeton. */
  save: { limit: 60, window: 60 },
  /** Toutes les routes /api/b/* : 300 par minute et par IP. */
  ip: { limit: 300, window: 60 },
  /** Lien de reprise : 3 envois par heure et par brief. */
  resumeLink: { limit: 3, window: 3600 },
} as const;
