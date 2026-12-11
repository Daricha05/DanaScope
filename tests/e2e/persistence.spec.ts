import type { Page } from "@playwright/test";
import { db } from "@/server/db";
import { expect, test } from "./fixtures";

/** M5 : sauvegarde automatique, reprise sur un autre navigateur, hors ligne, lien de reprise. */

test.use({ viewport: { width: 1440, height: 900 } });
// Plusieurs allers-retours serveur par test (sauvegardes, rechargements) : délai élargi.
test.setTimeout(120_000);

const pick = (page: Page, group: RegExp, option: string) =>
  page.getByRole("group", { name: group }).getByText(option, { exact: true }).click();

const status = (page: Page) =>
  page
    .getByRole("status")
    .filter({ hasText: /Enregistr|ligne|Sauvegarde/ })
    .first();

async function continueTo(page: Page, slug: string) {
  await page.getByRole("button", { name: "Enregistrer et continuer" }).click();
  // Premier appel de l'API : compilation à la demande du serveur de dev (lente).
  await expect(page).toHaveURL(new RegExp(`/${slug}$`), { timeout: 45_000 });
}

const eventTypes = async (token: string) =>
  (await db.briefEvent.findMany({ where: { brief: { token } }, select: { type: true } })).map(
    (e) => e.type,
  );

test("je remplis 3 étapes, je rouvre le lien ailleurs et je retrouve tout", async ({
  page,
  brief,
  browser,
}) => {
  await page.goto(`/b/${brief.token}/identite`);
  await page.getByLabel(/^Nom commercial/).fill("Tanà Bois");
  await page.getByLabel(/^Secteur d'activité/).selectOption("Artisanat");
  await page.getByLabel(/^Description courte/).fill("Menuiserie artisanale.");
  await page.getByLabel(/^Ville/).fill("Antananarivo");
  await continueTo(page, "activite");
  await page.getByLabel(/^Décrivez votre activité principale/).fill("Meubles sur mesure.");
  await continueTo(page, "clients");
  await pick(page, /particuliers, des entreprises ou les deux/, "Les deux");
  await pick(page, /Types de clients/, "Particuliers");
  await continueTo(page, "objectifs");
  await expect(status(page)).toHaveText(/Enregistré à \d\d:\d\d/, { timeout: 45_000 });
  // L'indicateur peut encore refléter la sauvegarde précédente : attendre celle de l'étape 3.
  await expect
    .poll(
      async () =>
        (await db.brief.findUniqueOrThrow({ where: { token: brief.token } })).currentStep,
      { timeout: 45_000 },
    )
    .toBe(3);

  // Un autre navigateur (aucune copie locale) : tout vient du serveur.
  const other = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page2 = await other.newPage();
  await page2.goto(`/b/${brief.token}`);
  await expect(page2.getByText("Brouillon en cours · étape 4 sur 12")).toBeVisible();
  await page2.getByRole("link", { name: /Reprendre où je m'étais arrêté/ }).click();
  await expect(page2).toHaveURL(/\/objectifs$/);
  await expect(page2.getByText(/≈ \d+ min restantes/).first()).toBeVisible();
  const nav = page2.getByRole("navigation", { name: "Étapes du questionnaire" });
  await expect(nav.getByRole("link", { name: /Identité.*terminée/ })).toBeVisible();
  await nav.getByRole("link", { name: /Identité/ }).click();
  await expect(page2.getByLabel(/^Nom commercial/)).toHaveValue("Tanà Bois");
  await expect(page2.getByLabel(/^Ville/)).toHaveValue("Antananarivo");
  await other.close();

  const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
  expect(row).toMatchObject({ companyName: "Tanà Bois", progress: 25, currentStep: 3 });
  const events = await eventTypes(brief.token);
  expect(events.filter((t) => t === "STEP_COMPLETED")).toHaveLength(3);
  expect(events).toContain("OPENED");
});

test("hors ligne : je continue à remplir, puis tout se synchronise", async ({
  page,
  context,
  brief,
}) => {
  await page.goto(`/b/${brief.token}/identite`);
  await expect(page.getByLabel(/^Nom commercial/)).toBeEditable();
  await context.setOffline(true);
  await page.getByLabel(/^Nom commercial/).fill("Atelier hors ligne");
  await expect(status(page)).toHaveText("Hors ligne, enregistré sur cet appareil");
  await page.screenshot({ path: "tests/e2e/__screenshots__/m5-offline-1440.png" });

  await context.setOffline(false);
  await expect(status(page)).toHaveText(/Enregistré à/, { timeout: 45_000 });
  const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
  expect(row.companyName).toBe("Atelier hors ligne");
  expect(await eventTypes(brief.token)).toContain("SAVED_OFFLINE_SYNC");
});

test("page fermée hors ligne : restauration des réponses gardées sur l'appareil", async ({
  context,
  brief,
}) => {
  const page = await context.newPage();
  await page.goto(`/b/${brief.token}/identite`);
  await expect(page.getByLabel(/^Nom commercial/)).toBeEditable();
  await context.setOffline(true);
  await page.getByLabel(/^Nom commercial/).fill("Brouillon local");
  await expect(status(page)).toHaveText("Hors ligne, enregistré sur cet appareil");
  await page.close();
  await context.setOffline(false);

  const again = await context.newPage();
  await again.goto(`/b/${brief.token}/identite`);
  const dialog = again.getByRole("dialog", {
    name: /Restaurer les réponses enregistrées sur cet appareil/,
  });
  await expect(dialog).toBeVisible();
  await again.screenshot({ path: "tests/e2e/__screenshots__/m5-restore-1440.png" });
  await dialog.getByRole("button", { name: "Restaurer mes réponses" }).click();
  await expect(again.getByLabel(/^Nom commercial/)).toHaveValue("Brouillon local");
  await expect(status(again)).toHaveText(/Enregistré à/, { timeout: 45_000 });
  expect((await db.brief.findUniqueOrThrow({ where: { token: brief.token } })).companyName).toBe(
    "Brouillon local",
  );
});

test("modifié ailleurs : conflit de version, proposition de recharger", async ({
  context,
  browser,
  brief,
}) => {
  // Deux appareils (contextes séparés) : deux onglets partageraient la copie locale, et
  // le second, hydraté après la frappe du premier, proposerait à juste titre de la restaurer.
  const first = await context.newPage();
  const other = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const second = await other.newPage();
  await first.goto(`/b/${brief.token}/identite`);
  await second.goto(`/b/${brief.token}/identite`);
  await first.getByLabel(/^Ville/).fill("Toamasina");
  await expect(status(first)).toHaveText(/Enregistré à/, { timeout: 45_000 });
  await second.getByLabel(/^Ville/).fill("Mahajanga");
  const dialog = second.getByRole("dialog", { name: "Vos réponses ont été modifiées ailleurs" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Recharger la page" }).click();
  await expect(second.getByLabel(/^Ville/)).toHaveValue("Toamasina");
  await other.close();
});

test("pause : envoi du lien de reprise par email", async ({ page, brief }) => {
  await page.goto(`/b/${brief.token}/pause`);
  const email = page.getByLabel("Votre adresse email");
  await email.fill("pas-un-email");
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByText("Indiquez une adresse email valide")).toBeVisible();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await email.fill("rasoa@tanabois.mg");
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByText("Lien envoyé à rasoa@tanabois.mg.")).toBeVisible({
    timeout: 45_000,
  });
  await page.screenshot({ path: "tests/e2e/__screenshots__/m5-pause-1440.png", fullPage: true });
  expect(await eventTypes(brief.token)).toContain("RESUME_LINK_SENT");
});

test("API : erreurs au format { error: { code, message } }", async ({ request, brief }) => {
  const unknown = await request.get("/api/b/inconnu-0000");
  expect(unknown.status()).toBe(404);
  expect(await unknown.json()).toMatchObject({ error: { code: "NOT_FOUND" } });

  const invalid = await request.patch(`/api/b/${brief.token}`, { data: { version: "x" } });
  expect(invalid.status()).toBe(400);
  expect(await invalid.json()).toMatchObject({ error: { code: "INVALID_REQUEST" } });

  const state = await request.get(`/api/b/${brief.token}`);
  expect(state.headers()["referrer-policy"]).toBe("no-referrer");
  const { data, version } = (await state.json()) as { data: unknown; version: number };
  const body = { data, version, currentStep: 0, completedSteps: [] };
  // sendBeacon : variante POST.
  const saved = await request.post(`/api/b/${brief.token}`, { data: body });
  expect(saved.status()).toBe(200);
  expect(await saved.json()).toMatchObject({ version: version + 1 });
  const conflict = await request.patch(`/api/b/${brief.token}`, { data: body });
  expect(conflict.status()).toBe(409);
  expect(await conflict.json()).toMatchObject({
    error: { code: "VERSION_CONFLICT" },
    version: version + 1,
  });
});
