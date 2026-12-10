import { test as base } from "@playwright/test";
import { createBrief, type ClientBrief } from "@/server/briefs";
import { db } from "@/server/db";

/**
 * Chaque test reçoit un brief neuf, créé en base (celle du serveur de dev) puis supprimé :
 * les tests restent indépendants, même lancés en parallèle.
 */
export const test = base.extend<{ brief: ClientBrief }>({
  // `provide` : le nom `use` de Playwright déclencherait la règle des hooks React.
  brief: async ({}, provide) => {
    const brief = await createBrief();
    await provide(brief);
    await db.brief.delete({ where: { token: brief.token } }).catch(() => {});
  },
});

export { expect } from "@playwright/test";
