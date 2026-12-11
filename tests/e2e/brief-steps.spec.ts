import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/** M3 : coquille du questionnaire et étapes 1 à 4 (un brief neuf par test, voir fixtures.ts). */

const SHOTS = "tests/e2e/__screenshots__";

/** Les radios et cases sont visuellement masqués : on clique sur leur libellé. */
const pick = (page: Page, group: RegExp, option: string) =>
  page.getByRole("group", { name: group }).getByText(option, { exact: true }).click();

async function fillStep1(page: Page) {
  await page.getByLabel(/Nom commercial/).fill("Tanà Bois");
  await page.getByLabel(/Secteur d'activité/).selectOption("Artisanat");
  await page.getByLabel(/Description courte/).fill("Menuiserie artisanale à Antananarivo.");
  await page.getByLabel(/^Ville/).fill("Antananarivo");
}

test.describe("ordinateur", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("accueil puis étape 1", async ({ page, brief }) => {
    await page.goto(`/b/${brief.token}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Préparons votre futur site web" }),
    ).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/brief-welcome-1440.png`, fullPage: true });
    await page.getByRole("link", { name: /Commencer mon brief/ }).click();
    await expect(page).toHaveURL(/\/identite$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Identité de l'entreprise" }),
    ).toBeVisible();
    await expect(page.getByText("Conseils pour cette étape")).toBeVisible();
    await expect(page.getByLabel(/^Pays/)).toHaveValue("Madagascar");
    await page.screenshot({ path: `${SHOTS}/brief-step1-1440.png`, fullPage: true });
  });

  test("validation : encadré, toast, focus sur la première erreur", async ({ page, brief }) => {
    await page.goto(`/b/${brief.token}/identite`);
    await page.getByRole("button", { name: /Enregistrer et continuer/ }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Quelques informations sont à compléter" }),
    ).toBeVisible();
    await expect(page.getByText("4 informations à compléter avant de continuer")).toBeVisible();
    await expect(
      page.getByText("Indiquez au moins le nom officiel ou le nom commercial."),
    ).toBeVisible();
    await expect(page.getByLabel(/Nom commercial/)).toBeFocused();
    await page.screenshot({ path: `${SHOTS}/brief-step1-errors-1440.png`, fullPage: true });

    // Corriger efface l'erreur du champ.
    await page.getByLabel(/Nom commercial/).fill("Tanà Bois");
    await expect(
      page.getByText("Indiquez au moins le nom officiel ou le nom commercial."),
    ).toHaveCount(0);
  });

  test("enregistrer, étape suivante, état terminé, bouton Retour du navigateur", async ({
    page,
    brief,
  }) => {
    await page.goto(`/b/${brief.token}/identite`);
    await fillStep1(page);
    await page.getByRole("button", { name: /Enregistrer et continuer/ }).click();
    await expect(page.getByText("Étape 1 enregistrée")).toBeVisible();
    await expect(page).toHaveURL(/\/activite$/);
    const nav = page.getByRole("navigation", { name: "Étapes du questionnaire" });
    await expect(nav.getByRole("link", { name: /Étape 1.*Identité.*terminée/ })).toBeVisible();
    await expect(nav.getByRole("link", { name: /Étape 2/ })).toHaveAttribute(
      "aria-current",
      "step",
    );
    await expect(page.getByText(/≈ \d+ min restantes · 8 %/)).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/identite$/);
    await expect(page.getByLabel(/Nom commercial/)).toHaveValue("Tanà Bois");

    // Étape devenue invalide : triangle « à compléter ».
    await page.getByLabel(/^Ville/).fill("");
    await nav.getByRole("link", { name: /Étape 2/ }).click();
    await expect(nav.getByRole("link", { name: /Étape 1.*à compléter/ })).toBeVisible();
  });

  test("navigation libre et Précédent", async ({ page, brief }) => {
    await page.goto(`/b/${brief.token}/identite`);
    await page
      .getByRole("navigation", { name: "Étapes du questionnaire" })
      .getByRole("link", { name: /Objectifs/ })
      .click();
    await expect(page).toHaveURL(/\/objectifs$/);
    await page.getByRole("button", { name: "Précédent" }).click();
    await expect(page).toHaveURL(/\/clients$/);
  });

  test("étape 2 : prix et liste détaillée", async ({ page, brief }) => {
    await page.goto(`/b/${brief.token}/activite`);
    await expect(page.getByLabel(/Comment souhaitez-vous afficher vos prix/)).toHaveCount(0);
    await pick(page, /Avez-vous des tarifs/, "Oui");
    await expect(
      page.getByRole("group", { name: /Comment souhaitez-vous afficher vos prix/ }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Ajouter un produit" }).click();
    await expect(page.getByText("Produit 1")).toBeVisible();
    await expect(page.locator('[data-path="business.items.0.price"] input')).toBeVisible();
  });

  test("étape 3 : « Autres » révèle la précision obligatoire", async ({ page, brief }) => {
    await page.goto(`/b/${brief.token}/clients`);
    await page
      .getByRole("group", { name: /Types de clients/ })
      .getByText("Autres", { exact: true })
      .click();
    await expect(page.getByLabel(/Précisez les autres types de clients/)).toBeVisible();
  });

  test("étape 4 : la priorité ne propose que les objectifs cochés", async ({ page, brief }) => {
    await page.goto(`/b/${brief.token}/objectifs`);
    await expect(
      page.getByText("Choisissez d'abord un ou plusieurs objectifs ci-dessus."),
    ).toBeVisible();
    const goals = page.getByRole("group", { name: /Sélectionnez vos objectifs/ });
    await goals.getByText("Obtenir des demandes de devis").click();
    const priority = page.getByRole("group", { name: /Quelle est votre priorité principale/ });
    // Un seul objectif : il devient la priorité.
    await expect(
      priority.getByRole("radio", { name: "Obtenir des demandes de devis" }),
    ).toBeChecked();
    await goals.getByText("Autre", { exact: true }).click();
    await page.getByLabel(/Précisez votre autre objectif/).fill("Recruter des artisans");
    await expect(priority.getByRole("radio")).toHaveCount(2);
    await expect(priority.getByRole("radio", { name: "Recruter des artisans" })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/brief-step4-1440.png`, fullPage: true });
  });

  test("Quitter et reprendre plus tard", async ({ page, brief }) => {
    await page.goto(`/b/${brief.token}/clients`);
    await page.getByRole("link", { name: "Quitter et reprendre plus tard" }).click();
    await expect(
      page.getByRole("heading", { name: "Votre progression est enregistrée" }),
    ).toBeVisible();
    await page.getByRole("link", { name: /Reprendre maintenant/ }).click();
    await expect(page).toHaveURL(/\/clients$/);
  });

  test("jeton ou étape inconnus : 404", async ({ page, brief }) => {
    expect((await page.goto("/b/inconnu"))?.status()).toBe(404);
    expect((await page.goto(`/b/${brief.token}/nimporte`))?.status()).toBe(404);
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  // Plusieurs navigations entre étapes : délai élargi sur un poste lent (suite complète).
  test.setTimeout(120_000);

  test("une partie à la fois, pied fixe, Continuer valide la partie", async ({ page, brief }) => {
    await page.goto(`/b/${brief.token}/identite`);
    await expect(page.getByText("Partie 1 sur 3 · Votre entreprise")).toBeVisible();
    await expect(page.getByLabel(/^Ville/)).toBeHidden();
    await page.screenshot({ path: `${SHOTS}/brief-step1-390.png`, fullPage: true });

    const next = page.getByRole("button", { name: "Continuer" });
    const box = await next.boundingBox();
    expect(box!.y + box!.height).toBeGreaterThan(844 - 90); // pied fixé en bas

    await next.click();
    await expect(page.getByText("Choisissez votre secteur d'activité.")).toBeVisible();
    await expect(page.getByText("Partie 1 sur 3 · Votre entreprise")).toBeVisible();

    await page.getByLabel(/Nom commercial/).fill("Tanà Bois");
    await page.getByLabel(/Secteur d'activité/).selectOption("Artisanat");
    await page.getByLabel(/Description courte/).fill("Menuiserie artisanale.");
    await next.click();
    await expect(page.getByText("Partie 2 sur 3 · Localisation")).toBeVisible();
    await page.getByLabel(/^Ville/).fill("Antananarivo");
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page.getByText("Partie 3 sur 3 · Site et logo")).toBeVisible();
    await page.getByRole("button", { name: /Enregistrer et continuer/ }).click();
    await expect(page).toHaveURL(/\/activite$/);
    await expect(page.getByText("Partie 1 sur 3 · Votre activité")).toBeVisible();

    // Précédent depuis la partie 1 : dernière partie de l'étape précédente.
    await page.getByRole("button", { name: "Précédent" }).click();
    await expect(page).toHaveURL(/\/identite$/);
    await expect(page.getByText("Partie 3 sur 3 · Site et logo")).toBeVisible();
  });

  test("tiroir des étapes", async ({ page, brief }) => {
    await page.goto(`/b/${brief.token}/identite`);
    await page.getByRole("button", { name: "Voir les étapes" }).click();
    const drawer = page.getByRole("dialog", { name: "Étapes" });
    await expect(drawer).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/brief-drawer-390.png` });
    await drawer.getByRole("link", { name: /Clients/ }).click();
    await expect(page).toHaveURL(/\/clients$/);
    await expect(drawer).toBeHidden();
  });

  test("pas de défilement horizontal", async ({ page, brief }) => {
    for (const path of [
      `/b/${brief.token}`,
      `/b/${brief.token}/identite`,
      `/b/${brief.token}/activite`,
      `/b/${brief.token}/clients`,
      `/b/${brief.token}/objectifs`,
    ]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
    await page.goto(`/b/${brief.token}`);
    await page.screenshot({ path: `${SHOTS}/brief-welcome-390.png`, fullPage: true });
  });
});
