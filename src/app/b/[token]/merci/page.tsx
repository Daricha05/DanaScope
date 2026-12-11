import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BriefDone } from "@/components/brief/recap/BriefDone";
import { fr } from "@/lib/i18n/fr";
import { requireBrief } from "@/server/pageBrief";

export const metadata: Metadata = { title: fr.done.title };

/** Confirmation après l'envoi (un brouillon est renvoyé au récapitulatif). */
export default async function DonePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const brief = await requireBrief(token);
  if (brief.status === "DRAFT") redirect(`/b/${token}/recapitulatif`);
  return <BriefDone />;
}
