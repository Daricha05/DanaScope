import { BriefWelcome } from "@/components/brief/BriefWelcome";
import { requireDraft } from "@/server/pageBrief";

/** Accueil du brief : Commencer / Reprendre (brief envoyé : page de confirmation). */
export default async function BriefHomePage({ params }: { params: Promise<{ token: string }> }) {
  await requireDraft((await params).token);
  return <BriefWelcome />;
}
