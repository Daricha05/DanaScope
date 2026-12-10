import { NextResponse } from "next/server";
import { saveRequestSchema, type SaveResponse } from "@/lib/api/brief";
import { getBriefByToken, saveBrief } from "@/server/briefs";
import { apiError, limitByIp, noStore, readJson, withErrors } from "@/server/http";
import { LIMITS, rateLimit } from "@/server/rateLimit";

type Context = { params: Promise<{ token: string }> };

/** État du brief (reprise, rechargement après un conflit). */
export const GET = withErrors(async (request: Request, { params }: Context) => {
  const limited = await limitByIp(request);
  if (limited) return limited;
  const brief = await getBriefByToken((await params).token);
  if (!brief) return apiError("NOT_FOUND");
  return NextResponse.json(brief, { headers: noStore });
});

/** Sauvegarde automatique (ARCHITECTURE.md §4). */
export const PATCH = withErrors(async (request: Request, { params }: Context) => {
  const { token } = await params;
  const limited = await limitByIp(request);
  if (limited) return limited;
  const { ok, retryAfter } = await rateLimit(
    `save:${token}`,
    LIMITS.save.limit,
    LIMITS.save.window,
  );
  if (!ok) return apiError("RATE_LIMITED", {}, { "Retry-After": String(retryAfter) });

  const body = saveRequestSchema.safeParse(await readJson(request));
  if (!body.success) return apiError("INVALID_REQUEST");

  const result = await saveBrief(token, body.data);
  if (!result.ok) {
    return result.code === "VERSION_CONFLICT"
      ? apiError(result.code, { version: result.version })
      : apiError(result.code);
  }
  return NextResponse.json<SaveResponse>(
    { version: result.version, savedAt: result.savedAt },
    { headers: noStore },
  );
});

/** Variante POST : `navigator.sendBeacon` à la fermeture de la page n'envoie que du POST. */
export const POST = PATCH;
