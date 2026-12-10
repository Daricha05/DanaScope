// Module serveur uniquement (importé par des Server Components).
import { emptyBriefData } from "@/lib/brief/defaults";
import type { BriefData, BriefStatus, StepKey } from "@/lib/brief/types";

/**
 * Accès aux briefs. M3 : données en mémoire avec le seul jeton `demo`.
 * M5 remplacera ce module par Prisma, sans changer sa signature.
 */

export interface ClientBrief {
  token: string;
  reference: string;
  status: BriefStatus;
  data: BriefData;
  version: number;
  completedSteps: StepKey[];
  /** Index (0-11) de la dernière étape ouverte. */
  currentStep: number;
  updatedAt: string;
}

export async function getBriefByToken(token: string): Promise<ClientBrief | null> {
  if (token !== "demo") return null;
  return {
    token,
    reference: "BS-20261210-DEMO",
    status: "DRAFT",
    data: emptyBriefData(),
    version: 1,
    completedSteps: [],
    currentStep: 0,
    updatedAt: new Date().toISOString(),
  };
}
