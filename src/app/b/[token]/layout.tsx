import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BriefAutosave } from "@/components/brief/BriefAutosave";
import { BriefStoreProvider } from "@/components/brief/BriefStoreProvider";
import { BriefUploads } from "@/components/brief/BriefUploads";
import { openBrief } from "@/server/briefs";
import { listClientFiles, uploadLimits } from "@/server/files";

export const metadata: Metadata = {
  title: { template: "%s · BriefSite", default: "Votre brief · BriefSite" },
  robots: { index: false, follow: false },
};

/**
 * Charge le brief côté serveur (404 si jeton inconnu), crée le store du questionnaire et
 * branche la sauvegarde automatique. Le layout reste monté d'une étape à l'autre : le
 * store et la file de sauvegarde survivent à la navigation.
 */
export default async function BriefLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const brief = await openBrief(token);
  if (!brief) notFound();
  const files = await listClientFiles(token);

  return (
    <BriefStoreProvider
      token={brief.token}
      reference={brief.reference}
      status={brief.status}
      data={brief.data}
      version={brief.version}
      submittedAt={brief.submittedAt}
      completedSteps={brief.completedSteps}
      currentStep={brief.currentStep}
      files={Object.fromEntries(files.map((f) => [f.id, f]))}
    >
      <BriefUploads token={brief.token} limits={uploadLimits()}>
        <BriefAutosave updatedAt={brief.updatedAt}>{children}</BriefAutosave>
      </BriefUploads>
    </BriefStoreProvider>
  );
}
