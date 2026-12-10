import type { FullConfig } from "@playwright/test";
import { createBrief } from "@/server/briefs";
import { db } from "@/server/db";

/**
 * Serveur de dev : chaque route est compilée à sa première visite (jusqu'à 20 s sous
 * Windows), ce qui bloque les autres requêtes et fausse les délais des tests. On visite
 * donc une fois les pages et l'API du questionnaire avant de lancer la suite.
 */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL) return;
  const brief = await createBrief();
  try {
    const base = `${baseURL}/b/${brief.token}`;
    for (const path of ["", "/identite", "/pause"]) await fetch(base + path);
    const api = `${baseURL}/api/b/${brief.token}`;
    const state = (await (await fetch(api)).json()) as { data: unknown; version: number };
    await fetch(api, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: state.data,
        version: state.version,
        currentStep: 0,
        completedSteps: [],
      }),
    });
    await fetch(`${api}/resume-link`, { method: "POST", body: "{}" });
  } finally {
    await db.brief.delete({ where: { token: brief.token } }).catch(() => {});
  }
}
