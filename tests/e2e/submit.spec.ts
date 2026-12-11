import { createBrief } from "@/server/briefs";
import { db } from "@/server/db";
import { fullBrief } from "../fixtures/full-brief";
import { expect, test } from "./fixtures";

/** Récapitulatif, informations manquantes, envoi, confirmation et lecture seule. */

test.use({ viewport: { width: 1440, height: 900 } });
test.setTimeout(120_000);

test("récapitulatif d'un brief incomplet : sections, fenêtre des informations manquantes", async ({
  page,
  brief,
}) => {
  await page.goto(`/b/${brief.token}/recapitulatif`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Récapitulatif de votre brief" }),
  ).toBeVisible();
  await expect(page.getByText(`Référence ${brief.reference}`)).toBeVisible();

  const identity = page.getByRole("button", { name: /1\. Identité de l'entreprise/ });
  await expect(identity).toHaveAttribute("aria-expanded", "false");
  await expect(identity).toContainText(/information.* obligatoire.* manquante/);
  await page.getByRole("button", { name: "Tout déplier" }).click();
  await expect(identity).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Non renseigné").first()).toBeVisible();
  await page.screenshot({ path: "tests/e2e/__screenshots__/recap-1440.png", fullPage: true });

  await page.getByRole("button", { name: "Confirmer et envoyer mon brief" }).click();
  const dialog = page.getByRole("dialog", { name: "Quelques informations manquent" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("link", { name: /Étape 1 · Identité de l'entreprise/ }).click();
  await expect(page).toHaveURL(/\/identite\?verifier=1$/);
  // Les erreurs s'affichent dès l'arrivée.
  await expect(
    page.getByText("Indiquez au moins le nom officiel ou le nom commercial."),
  ).toBeVisible();
});

test("brief complet : envoi, confirmation, JSON, lecture seule", async ({ page }) => {
  const brief = await createBrief({ data: fullBrief() });
  try {
    await page.goto(`/b/${brief.token}/recapitulatif`);
    await expect(page.getByRole("button", { name: /1\. Identité de l'entreprise/ })).toContainText(
      /réponses? sur/,
    );
    await page.getByRole("button", { name: "Confirmer et envoyer mon brief" }).click();
    await expect(page).toHaveURL(/\/merci$/, { timeout: 45_000 });

    // Texte exact de QUESTIONNAIRE.md §Confirmation.
    await expect(page.getByRole("heading", { name: "Merci pour votre confiance !" })).toBeVisible();
    for (const text of [
      "Votre brief a bien été préparé.",
      "Nous disposons maintenant des informations nécessaires pour étudier votre projet de création de site web.",
      "Notre équipe pourra prochainement revenir vers vous concernant les prochaines étapes.",
      brief.reference,
    ]) {
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    }
    await page.screenshot({ path: "tests/e2e/__screenshots__/done-1440.png", fullPage: true });

    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Télécharger le brief JSON" }).click();
    expect((await download).suggestedFilename()).toMatch(
      new RegExp(`^brief-.+-${brief.reference}\\.json$`),
    );
    await page.getByRole("button", { name: "Voir le JSON" }).click();
    await expect(page.getByRole("dialog", { name: "Brief JSON" })).toContainText(
      `"reference": "${brief.reference}"`,
    );
    await page.keyboard.press("Escape");

    const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
    expect(row).toMatchObject({ status: "SUBMITTED", progress: 100 });

    // Lecture seule : les étapes mènent à la confirmation ; le récapitulatif reste consultable.
    await page.goto(`/b/${brief.token}/identite`);
    await expect(page).toHaveURL(/\/merci$/);
    await page.getByRole("link", { name: "Relire mes réponses" }).click();
    await expect(
      page.getByText("Ce brief a été envoyé : il est consultable en lecture seule."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Confirmer et envoyer mon brief" })).toHaveCount(
      0,
    );
    await expect(page.getByRole("link", { name: /Modifier l'étape/ })).toHaveCount(0);
  } finally {
    await db.brief.delete({ where: { token: brief.token } }).catch(() => {});
  }
});
