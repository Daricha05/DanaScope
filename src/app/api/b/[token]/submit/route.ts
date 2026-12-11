import { after, NextResponse } from "next/server";
import { saveRequestSchema, type IncompleteError, type SubmitResponse } from "@/lib/api/brief";
import { fr } from "@/lib/i18n/fr";
import { submitBrief } from "@/server/briefs";
import { apiError, limitByIp, noStore, readJson, withErrors } from "@/server/http";
import { notifySubmitted } from "@/server/notify";
import { LIMITS, rateLimit } from "@/server/rateLimit";

type Context = { params: Promise<{ token: string }> };

/** Envoi du brief (ARCHITECTURE.md §6) : 422 INCOMPLETE avec les étapes à compléter. */
export const POST = withErrors(async (request: Request, { params }: Context) => {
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

  const result = await submitBrief(token, body.data);
  if (result.ok) {
    // Emails en arrière-plan, après la réponse : le client n'attend pas l'envoi.
    after(() => notifySubmitted(token));
    return NextResponse.json<SubmitResponse>(
      { submittedAt: result.submittedAt },
      { headers: noStore },
    );
  }
  if (result.code === "INCOMPLETE") {
    return NextResponse.json<IncompleteError>(
      { error: { code: "INCOMPLETE", message: fr.api.INCOMPLETE, steps: result.steps } },
      { status: 422, headers: noStore },
    );
  }
  return result.code === "VERSION_CONFLICT"
    ? apiError(result.code, { version: result.version })
    : apiError(result.code);
});
