import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { cleanupFiles } from "@/server/files";
import { apiError, noStore, withErrors } from "@/server/http";

/**
 * Nettoyage du stockage (ARCHITECTURE.md §5, étape 6), à planifier (ex. cron Vercel,
 * une fois par jour). Protégé par `Authorization: Bearer <CRON_SECRET>`.
 */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const GET = withErrors(async (request: Request) => {
  if (!authorized(request)) return apiError("UNAUTHORIZED");
  const result = await cleanupFiles();
  return NextResponse.json(result, { headers: noStore });
});
