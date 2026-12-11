import { test as base } from "@playwright/test";
import { createBrief, type ClientBrief } from "@/server/briefs";
import { db } from "@/server/db";

/**
 * Chaque test reçoit un brief neuf, créé en base (celle du serveur de dev) puis supprimé :
 * les tests restent indépendants, même lancés en parallèle.
 */
export const test = base.extend<{ brief: ClientBrief }>({
  // Le bandeau d'erreurs du serveur de dev (avertissements d'hydratation dus au
  // remplissage automatique de Chrome, par ex.) se place en bas de l'écran et intercepte
  // les clics sur le pied fixe mobile : masqué pendant les tests (la console garde tout).
  page: async ({ page }, provide) => {
    await page.addInitScript(() => {
      const style = document.createElement("style");
      style.textContent = "nextjs-portal { display: none !important; }";
      document.addEventListener("DOMContentLoaded", () => document.head.append(style));
    });
    await provide(page);
  },
  // `provide` : le nom `use` de Playwright déclencherait la règle des hooks React.
  brief: async ({}, provide) => {
    const brief = await createBrief();
    await provide(brief);
    await db.brief.delete({ where: { token: brief.token } }).catch(() => {});
  },
});

export { expect } from "@playwright/test";
