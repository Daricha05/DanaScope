// Module serveur uniquement : brief des pages /b/{token}/* (une seule lecture par requête).
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getBriefByToken } from "./briefs";

const loadBrief = cache(getBriefByToken);

/**
 * Page modifiable du questionnaire : 404 si le jeton est inconnu ; un brief déjà envoyé
 * est en lecture seule, toute visite mène à la page de confirmation.
 */
export async function requireDraft(token: string) {
  const brief = await loadBrief(token);
  if (!brief) notFound();
  if (brief.status !== "DRAFT") redirect(`/b/${token}/merci`);
  return brief;
}

export async function requireBrief(token: string) {
  const brief = await loadBrief(token);
  if (!brief) notFound();
  return brief;
}
