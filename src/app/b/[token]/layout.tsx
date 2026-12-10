import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BriefStoreProvider } from "@/components/brief/BriefStoreProvider";
import { getBriefByToken } from "@/server/briefs";

export const metadata: Metadata = {
  title: { template: "%s · BriefSite", default: "Votre brief · BriefSite" },
  robots: { index: false, follow: false },
};

/** Charge le brief côté serveur et crée le store du questionnaire (404 si jeton inconnu). */
export default async function BriefLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const brief = await getBriefByToken(token);
  if (!brief) notFound();

  return (
    <BriefStoreProvider
      token={brief.token}
      reference={brief.reference}
      status={brief.status}
      data={brief.data}
      completedSteps={brief.completedSteps}
      currentStep={brief.currentStep}
    >
      {children}
    </BriefStoreProvider>
  );
}
