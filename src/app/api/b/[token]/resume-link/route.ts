import { NextResponse } from "next/server";
import { resumeLinkRequestSchema } from "@/lib/api/brief";
import { isValidEmail } from "@/lib/brief/schema";
import { getBriefByToken, recordResumeLinkSent } from "@/server/briefs";
import { sendResumeLink } from "@/server/email";
import { apiError, limitByIp, noStore, readJson, withErrors } from "@/server/http";
import { LIMITS, rateLimit } from "@/server/rateLimit";

type Context = { params: Promise<{ token: string }> };

/** Envoi du lien de reprise par email (3 envois par heure et par brief). */
export const POST = withErrors(async (request: Request, { params }: Context) => {
  const { token } = await params;
  const limited = await limitByIp(request);
  if (limited) return limited;

  const body = resumeLinkRequestSchema.safeParse(await readJson(request));
  if (!body.success) return apiError("INVALID_REQUEST");
  if (!isValidEmail(body.data.email)) return apiError("INVALID_EMAIL");

  const brief = await getBriefByToken(token);
  if (!brief) return apiError("NOT_FOUND");

  const { ok, retryAfter } = await rateLimit(
    `resume:${token}`,
    LIMITS.resumeLink.limit,
    LIMITS.resumeLink.window,
  );
  if (!ok) return apiError("RATE_LIMITED", {}, { "Retry-After": String(retryAfter) });

  try {
    await sendResumeLink(body.data.email, brief.token, brief.reference);
  } catch (error) {
    console.error("Resume link email failed", error);
    return apiError("EMAIL_FAILED");
  }
  await recordResumeLinkSent(token);
  return NextResponse.json({ sent: true }, { headers: noStore });
});
