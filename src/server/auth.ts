// Module serveur uniquement : connexion au back-office (équipe de l'agence).
import { createHmac, timingSafeEqual } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { rateLimit, resetRateLimit } from "./rateLimit";

/**
 * Session minimale : cookie httpOnly signé (HMAC-SHA256, AUTH_SECRET) contenant l'id du
 * compte et une date d'expiration. Le compte est relu en base à chaque requête : un compte
 * supprimé perd l'accès immédiatement.
 */

export const SESSION_COOKIE = "briefsite_admin";
export const SESSION_DAYS = 14;
/** Connexion : 5 essais par 15 minutes et par IP (ARCHITECTURE.md §8). */
export const LOGIN_LIMIT = { limit: 5, window: 15 * 60 } as const;

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
}

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is missing");
  return "briefsite-dev-auth-secret";
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function encodeSession(userId: string, expiresAt: Date): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: expiresAt.getTime() })).toString(
    "base64url",
  );
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(value: string | undefined, now = Date.now()): string | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
      uid?: unknown;
      exp?: unknown;
    };
    return typeof uid === "string" && typeof exp === "number" && exp > now ? uid : null;
  } catch {
    return null;
  }
}

export const hashPassword = (password: string) => hash(password);

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Vérifie l'email et le mot de passe ; renvoie le compte, ou null. */
export async function checkCredentials(email: string, password: string): Promise<AdminUser | null> {
  const user = await db.user.findUnique({ where: { email: normalizeEmail(email) } });
  // Mot de passe vérifié même sans compte (temps de réponse comparable).
  const ok = await verify(
    user?.passwordHash ?? "$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0$0000000000000000000000000000000000000000000",
    password,
  ).catch(() => false);
  return user && ok ? { id: user.id, email: user.email, name: user.name } : null;
}

export type LoginResult = { ok: true } | { ok: false; code: "INVALID" | "RATE_LIMITED" };

/** Connexion : limite de débit, vérification, pose du cookie de session. */
export async function login(email: string, password: string, ip: string): Promise<LoginResult> {
  const { ok } = await rateLimit(`login:${ip}`, LOGIN_LIMIT.limit, LOGIN_LIMIT.window);
  if (!ok) return { ok: false, code: "RATE_LIMITED" };
  const user = await checkCredentials(email, password);
  if (!user) return { ok: false, code: "INVALID" };
  await resetRateLimit(`login:${ip}`);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  (await cookies()).set(SESSION_COOKIE, encodeSession(user.id, expiresAt), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/",
  });
  return { ok: true };
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Compte connecté (une seule lecture par requête), ou null. */
export const getCurrentUser = cache(async (): Promise<AdminUser | null> => {
  const userId = decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  return db.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true },
  });
});

/** Pages et actions du back-office : redirige vers la connexion si besoin. */
export async function requireUser(): Promise<AdminUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}
