import type { Metadata } from "next";
import { BriefHeader } from "@/components/brief/BriefHeader";
import { BriefShell } from "@/components/brief/BriefShell";
import { BriefRecap } from "@/components/brief/recap/BriefRecap";
import { fr } from "@/lib/i18n/fr";
import { requireBrief } from "@/server/pageBrief";

export const metadata: Metadata = { title: fr.recap.title };

/** Récapitulatif avant envoi ; après l'envoi, consultable en lecture seule. */
export default async function RecapPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const brief = await requireBrief(token);
  if (brief.status === "DRAFT") {
    return (
      <BriefShell stepIndex="recap">
        <BriefRecap />
      </BriefShell>
    );
  }
  return (
    <div className="min-h-dvh">
      <BriefHeader token={token} />
      <main className="mx-auto max-w-[880px] px-4 py-6 sm:px-6 sm:py-10">
        <BriefRecap readOnly />
      </main>
    </div>
  );
}
