import type { Metadata } from "next";
import { BriefPause } from "@/components/brief/BriefPause";
import { requireDraft } from "@/server/pageBrief";

export const metadata: Metadata = { title: "Progression enregistrée" };

/** « Quitter et reprendre plus tard » : progression et envoi du lien par email. */
export default async function PausePage({ params }: { params: Promise<{ token: string }> }) {
  await requireDraft((await params).token);
  return <BriefPause />;
}
