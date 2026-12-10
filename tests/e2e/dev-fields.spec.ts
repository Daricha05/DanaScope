import { expect, test } from "@playwright/test";

/** Page de démonstration des champs (M2) : rendu, clavier, révélations, fichiers. */

const SHOTS = "tests/e2e/__screenshots__";

for (const width of [360, 768, 1440]) {
  for (const state of ["empty", "filled", "errors"] as const) {
    test(`rendu ${state} à ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/dev/fields?state=${state}`);
      await expect(
        page.getByRole("heading", { level: 1, name: "Composants de champ" }),
      ).toBeVisible();
      // Pas de défilement horizontal.
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await page.screenshot({ path: `${SHOTS}/fields-${state}-${width}.png`, fullPage: true });
    });
  }
}

test("navigation au clavier dans un choix unique", async ({ page }) => {
  await page.goto("/dev/fields");
  const zone = page.getByRole("group", { name: /Zone d'activité/ });
  await zone.getByRole("radio").first().focus();
  await page.keyboard.press("Space");
  await expect(zone.getByRole("radio").first()).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(zone.getByRole("radio").nth(1)).toBeChecked();
  await expect(zone.getByRole("radio").nth(1)).toBeFocused();
});

test("cases multiples au clavier (Tab + Espace)", async ({ page }) => {
  await page.goto("/dev/fields");
  const group = page.getByRole("group", { name: /Quelles fonctionnalités/ });
  const first = group.getByRole("checkbox").first();
  await first.focus();
  await page.keyboard.press("Space");
  await expect(first).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(group.getByRole("checkbox").nth(1)).toBeChecked();
});

test("révélations conditionnelles", async ({ page }) => {
  await page.goto("/dev/fields");
  const url = page.getByLabel(/Adresse du site existant/);
  await expect(url).toHaveCount(0);
  // Les radios sont visuellement masqués : on clique sur leur libellé, comme un utilisateur.
  await page
    .getByRole("group", { name: /Avez-vous déjà un site web/ })
    .getByText("Oui", { exact: true })
    .click();
  await expect(url).toBeVisible();

  await page.getByLabel(/Secteur d'activité/).selectOption("Autre");
  await expect(page.getByLabel(/Précisez votre secteur/)).toBeVisible();

  await expect(page.getByText("Développement spécifique possible").first()).toBeVisible(); // encadré statique
  const features = page.getByRole("group", { name: /Quelles fonctionnalités/ });
  await features.getByText("Prise de rendez-vous").click();
  await expect(
    page.getByRole("listitem").filter({ hasText: /Prise de rendez-vous :/ }),
  ).toBeVisible();
});

test("état désactivé : aucun champ modifiable", async ({ page }) => {
  await page.goto("/dev/fields?state=disabled");
  await expect(page.getByLabel(/^Ville/)).toBeDisabled();
  await expect(
    page
      .getByRole("group", { name: /Zone d'activité/ })
      .getByRole("radio")
      .first(),
  ).toBeDisabled();
});

test("état erreurs : message lié au champ", async ({ page }) => {
  await page.goto("/dev/fields?state=errors");
  const city = page.getByLabel(/^Ville/);
  await expect(city).toHaveAttribute("aria-invalid", "true");
  await city.fill("Antananarivo");
  await expect(city).not.toHaveAttribute("aria-invalid", "true");
});

test("envoi simulé d'un fichier", async ({ page }) => {
  await page.goto("/dev/fields");
  const docs = page.locator('[data-path="contents.files"]');
  await docs.locator('input[type="file"]').setInputFiles({
    name: "plaquette.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 demo"),
  });
  await expect(docs.getByText("plaquette.pdf")).toBeVisible();
  await expect(docs.getByRole("button", { name: "Supprimer plaquette.pdf" })).toBeVisible({
    timeout: 5000,
  });
  await docs.getByRole("button", { name: "Supprimer plaquette.pdf" }).click();
  await expect(docs.getByText("plaquette.pdf")).toHaveCount(0);
});

test("fichier refusé : message clair", async ({ page }) => {
  await page.goto("/dev/fields");
  const docs = page.locator('[data-path="contents.files"]');
  await docs.locator('input[type="file"]').setInputFiles({
    name: "virus.exe",
    mimeType: "application/x-msdownload",
    buffer: Buffer.from("MZ"),
  });
  await expect(docs.getByText(/virus\.exe/)).toBeVisible();
  await expect(docs.getByRole("button", { name: "Supprimer virus.exe" })).toHaveCount(0);
});
