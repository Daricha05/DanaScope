import type { Page } from "@playwright/test";
import { hashPassword } from "@/server/auth";
import { createBrief, saveBrief, submitBrief } from "@/server/briefs";
import { db } from "@/server/db";
import { emptyBriefData } from "@/lib/brief/defaults";
import { fullBrief } from "../fixtures/full-brief";
import { expect, test } from "./fixtures";

/** Back-office : connexion, briefs envoyés / en cours, cahier des charges PDF et Word, équipe. */

test.use({ viewport: { width: 1440, height: 900 } });
test.setTimeout(120_000);

const unique = `${Date.now()}`;
const account = { email: `e2e-${unique}@agence.mg`, password: "motdepasse-e2e" };
const tokens: string[] = [];

test.beforeAll(async () => {
  await db.user.create({
    data: { email: account.email, name: "Équipe E2E", passwordHash: await hashPassword(account.password) },
  });
});

test.afterAll(async () => {
  await db.brief.deleteMany({ where: { token: { in: tokens } } });
  await db.user.deleteMany({ where: { email: { contains: unique } } });
});

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Mot de passe").fill(account.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 45_000 });
}

test("accès protégé ; mauvais mot de passe refusé", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Mot de passe").fill("mauvais");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Email ou mot de passe incorrect." })).toBeVisible();

  const response = await page.request.get("/api/admin/briefs/xxxxxxxxxx/cdc?format=pdf");
  expect(response.status()).toBe(401);
});

test("briefs envoyés et en cours, cahier des charges, PDF et Word", async ({ page }) => {
  const data = fullBrief();
  data.company.brand_name = `Atelier ${unique}`;
  const sent = await createBrief();
  tokens.push(sent.token);
  await submitBrief(sent.token, { data, version: 0, currentStep: 11, completedSteps: [] });

  const started = await createBrief();
  tokens.push(started.token);
  const draft = emptyBriefData();
  draft.company.brand_name = `Brouillon ${unique}`;
  await saveBrief(started.token, { data: draft, version: 0, currentStep: 0, completedSteps: [] });

  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Briefs des clients" })).toBeVisible();

  // Onglet « Envoyés » + recherche.
  await page.getByRole("searchbox").fill(unique);
  await page.getByRole("button", { name: "Rechercher" }).click();
  await expect(page.getByRole("link", { name: `Atelier ${unique}` })).toBeVisible();
  await expect(page.getByText(`Brouillon ${unique}`)).toHaveCount(0);

  // Onglet « En cours » (la recherche est conservée).
  await page.getByRole("link", { name: /^En cours/ }).click();
  await expect(page.getByRole("link", { name: `Brouillon ${unique}` })).toBeVisible();
  await page.getByRole("link", { name: /^Envoyés/ }).click();

  // Cahier des charges.
  await page.getByRole("link", { name: `Atelier ${unique}` }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Atelier ${unique}` })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^1\. Identité de l'entreprise/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^12\. / })).toBeVisible();
  await expect(page.getByText(sent.reference).first()).toBeVisible();
  await page.screenshot({ path: "tests/e2e/__screenshots__/admin-cdc-1440.png", fullPage: true });

  for (const [label, ext] of [
    ["Télécharger en PDF", "pdf"],
    ["Télécharger en Word", "docx"],
  ] as const) {
    const download = page.waitForEvent("download", { timeout: 60_000 });
    await page.getByRole("link", { name: label }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe(`cdc-atelier-${unique}-${sent.reference}.${ext}`);
  }
});

test("équipe : ajouter puis supprimer un membre ; déconnexion", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Équipe" }).click();
  await expect(page.getByText("Équipe E2E (vous)")).toBeVisible();

  const member = `membre-${unique}@agence.mg`;
  await page.getByLabel("Nom").fill("Nouveau membre");
  await page.getByLabel("Email").fill(member);
  await page.getByLabel("Mot de passe provisoire").fill("provisoire123");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(page.getByText("Nouveau membre")).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: `Supprimer le compte ${member}` }).click();
  await expect(page.getByText("Nouveau membre")).toHaveCount(0);
  expect(await db.user.findUnique({ where: { email: member } })).toBeNull();

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});
