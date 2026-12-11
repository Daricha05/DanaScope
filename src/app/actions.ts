"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { LAST_BRIEF_COOKIE, LAST_BRIEF_MAX_AGE, startPublicBrief } from "@/server/publicStart";

/** « Commencer mon brief » sur `/` : crée un brief et ouvre l'étape 1. */
export async function startBrief() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const result = await startPublicBrief(ip);
  if (!result.ok) redirect("/?limite=1");
  (await cookies()).set(LAST_BRIEF_COOKIE, result.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: LAST_BRIEF_MAX_AGE,
    path: "/",
  });
  redirect(`/b/${result.token}/identite`);
}
