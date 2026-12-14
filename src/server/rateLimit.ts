import { db } from "./db";

/**
 * Limitation de débit à fenêtre fixe, stockée dans la base (table RateLimit, sans Redis).
 * MySQL : `INSERT … ON DUPLICATE KEY UPDATE` incrémente le compteur, ou le remet à 1 si la
 * fenêtre est échue, de façon atomique ; la lecture suit dans la même transaction. Les
 * dates sont calculées ici (UTC, comme Prisma), jamais avec NOW() côté serveur MySQL, dont
 * le fuseau peut différer.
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
  const now = new Date();
  const reset = new Date(now.getTime() + windowSeconds * 1000);
  const [, row] = await db.$transaction([
    // Les affectations s'évaluent de gauche à droite : `resetAt` est encore l'ancienne
    // valeur quand `count` est calculé.
    db.$executeRaw`
      INSERT INTO RateLimit (\`key\`, \`count\`, resetAt)
      VALUES (${key}, 1, ${reset})
      ON DUPLICATE KEY UPDATE
        \`count\` = IF(resetAt <= ${now}, 1, \`count\` + 1),
        resetAt = IF(resetAt <= ${now}, ${reset}, resetAt)`,
    db.rateLimit.findUnique({ where: { key } }),
  ]);
  if (!row) return { ok: true, retryAfter: 0 };
  return {
    ok: row.count <= limit,
    retryAfter: Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000)),
  };
}

/** Remet un compteur à zéro (ex. connexion réussie : seuls les échecs successifs comptent). */
export async function resetRateLimit(key: string): Promise<void> {
  await db.rateLimit.deleteMany({ where: { key } });
}

/** Limites des routes publiques du questionnaire (ARCHITECTURE.md §4 et §8). */
export const LIMITS = {
  /** Sauvegardes : 60 par minute et par jeton. */
  save: { limit: 60, window: 60 },
  /** Toutes les routes /api/b/* : 300 par minute et par IP. */
  ip: { limit: 300, window: 60 },
  /** Lien de reprise : 3 envois par heure et par brief. */
  resumeLink: { limit: 3, window: 3600 },
  /** Fichiers (URL d'envoi, confirmation, suppression) : 60 par minute et par jeton. */
  files: { limit: 60, window: 60 },
  /** Nouveau brief depuis la page d'accueil publique : 10 par heure et par IP. */
  create: { limit: 10, window: 3600 },
} as const;
