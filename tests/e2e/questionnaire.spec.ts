import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/**
 * M4 : parcours des 12 étapes sur ordinateur, avec chaque condition clé de ROADMAP.md
 * (logo, WhatsApp, rendez-vous, plusieurs langues → langue principale et Multilingue,
 * échéance). Données en mémoire : tout le parcours se fait dans une seule page.
 */

const SHOTS = "tests/e2e/__screenshots__";

test.use({ viewport: { width: 1440, height: 900 } });
test.setTimeout(180_000);

const group = (page: Page, name: RegExp) => page.getByRole("group", { name });
/** Radios et cases visuellement masqués : on clique sur leur libellé, comme un utilisateur. */
const pick = (scope: Locator, option: string) => scope.getByText(option, { exact: true }).click();
const field = (page: Page, path: string) => page.locator(`[data-path="${path}"]`);

async function next(page: Page, slug: string, stepNumber: number) {
  await page
    .getByRole("button", { name: /^Enregistrer et (continuer|voir le récapitulatif)/ })
    .click();
  await expect(page.getByText(`Étape ${stepNumber} enregistrée`)).toBeVisible();
  if (slug) await expect(page).toHaveURL(new RegExp(`/${slug}$`));
}

test("parcours complet des 12 étapes", async ({ page, brief }) => {
  await page.goto(`/b/${brief.token}/identite`);

  // Étape 1 — logo envoyé (envoi réel vers le stockage).
  await page.getByLabel(/^Nom commercial/).fill("Tanà Bois");
  await page.getByLabel(/^Secteur d'activité/).selectOption("Artisanat");
  await page.getByLabel(/^Description courte/).fill("Menuiserie artisanale.");
  await page.getByLabel(/^Ville/).fill("Antananarivo");
  await pick(group(page, /Disposez-vous d'un logo/), "Oui");
  await field(page, "company.logo_files")
    .locator('input[type="file"]')
    .setInputFiles({
      name: "logo.png",
      mimeType: "image/png",
      buffer: Buffer.from("89504e470d0a1a0a", "hex"),
    });
  // Envoi réel (URL présignée) : premier appel des routes de fichiers, compilées à la demande.
  await expect(page.getByRole("button", { name: "Supprimer logo.png" })).toBeVisible({
    timeout: 45_000,
  });
  await next(page, "activite", 1);

  // Étapes 2 à 4.
  await page.getByLabel(/^Décrivez votre activité principale/).fill("Meubles sur mesure.");
  await next(page, "clients", 2);
  await pick(group(page, /particuliers, des entreprises ou les deux/), "Les deux");
  await pick(group(page, /Types de clients/), "Particuliers");
  await next(page, "objectifs", 3);
  await pick(group(page, /Sélectionnez vos objectifs/), "Obtenir des demandes de devis");
  await next(page, "pages", 4);

  // Étape 5 — WhatsApp et rendez-vous.
  const features = group(page, /Quelles fonctionnalités souhaitez-vous/);
  await expect(page.getByLabel(/^Numéro WhatsApp à utiliser/)).toHaveCount(0);
  await pick(features, "Bouton WhatsApp");
  await expect(page.getByLabel(/^Numéro WhatsApp à utiliser/)).toBeVisible();
  await expect(
    page.getByText("Aucune précision nécessaire pour les fonctionnalités choisies."),
  ).toBeVisible();
  await pick(features, "Prise de rendez-vous");
  await expect(page.getByText("Développement spécifique possible")).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Nécessite un outil de réservation" }),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Prise de rendez-vous" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/q-step5-1440.png`, fullPage: true });

  await page.getByRole("button", { name: "Enregistrer et continuer" }).click();
  await expect(page.getByText("Indiquez le numéro WhatsApp à relier au bouton.")).toBeVisible();
  await expect(page.getByText("Indiquez comment gérer les rendez-vous.")).toBeVisible();
  await expect(page.getByLabel(/^Numéro WhatsApp à utiliser/)).toBeFocused();
  await page.getByLabel(/^Numéro WhatsApp à utiliser/).fill("+261 34 12 345 67");
  await pick(
    group(page, /Comment souhaitez-vous gérer les rendez-vous/),
    "Formulaire de demande, confirmation manuelle",
  );
  await next(page, "design", 5);

  // Étape 6 — logo partagé avec l'étape 1 : pas de nouvelle zone d'envoi.
  await expect(
    group(page, /Disposez-vous d'un logo/).getByRole("radio", { name: "Oui" }),
  ).toBeChecked();
  await expect(page.getByText("1 fichier(s) de logo déjà ajouté(s) à l'étape 1.")).toBeVisible();
  await expect(page.getByText("Importez votre logo")).toHaveCount(0);
  // Styles : le style principal n'apparaît qu'à partir de 2 styles.
  const styles = group(page, /Quels styles vous correspondent/);
  await styles.getByText("Naturel et écologique").click();
  await expect(group(page, /Quel est le style principal/)).toHaveCount(0);
  await styles.getByText("Élégant et haut de gamme").click();
  // Le premier style coché reste principal (normalize) : badge sur sa carte.
  const main = group(page, /Quel est le style principal/);
  await expect(main.getByRole("radio", { name: "Naturel et écologique" })).toBeChecked();
  await expect(styles.getByText("Principal", { exact: true })).toBeVisible();
  await pick(main, "Élégant et haut de gamme");
  await expect(
    styles.locator("label").filter({ hasText: "Élégant et haut de gamme" }).getByText("Principal"),
  ).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/q-step6-1440.png`, fullPage: true });
  await next(page, "contenus", 6);

  // Étapes 7 et 8.
  await pick(group(page, /Qui rédigera les textes du site/), "Nous fournissons les textes");
  await next(page, "confiance", 7);
  await expect(
    page.getByText("Sélectionnez des éléments ci-dessus pour les détailler."),
  ).toBeVisible();
  await pick(group(page, /Sélectionnez les éléments dont vous disposez/), "Certifications");
  await page.getByLabel(/^Précisions : Certifications/).fill("ISO 9001, 2022");
  await next(page, "contact", 8);

  // Étape 9 — WhatsApp : même valeur qu'à l'étape 5, et obligatoire.
  const whatsapp = page.getByRole("textbox", { name: /^WhatsApp/ });
  await expect(whatsapp).toHaveValue("+261 34 12 345 67");
  await expect(whatsapp).toHaveAttribute("aria-required", "true");
  await pick(group(page, /Quel moyen de contact souhaitez-vous mettre en avant/), "WhatsApp");
  await next(page, "langues-seo", 9);

  // Étape 10 — plusieurs langues → langue principale (obligatoire) + Multilingue.
  const languages = group(page, /En quelles langues/);
  await expect(group(page, /Quelle est la langue principale/)).toHaveCount(0);
  await pick(languages, "Anglais");
  await expect(
    page.getByText(/la fonctionnalité « Multilingue » est automatiquement incluse/),
  ).toBeVisible();
  // La langue déjà choisie reste principale (normalize) ; on peut en changer.
  const mainLanguage = group(page, /Quelle est la langue principale/);
  await expect(mainLanguage.getByRole("radio", { name: "Français" })).toBeChecked();
  await pick(mainLanguage, "Anglais");
  await expect(mainLanguage.getByRole("radio", { name: "Anglais" })).toBeChecked();
  // Décocher la langue principale (il en reste deux) la remet à zéro : obligatoire.
  await pick(languages, "Malagasy");
  await pick(languages, "Anglais");
  await expect(mainLanguage.getByRole("radio", { checked: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Enregistrer et continuer" }).click();
  await expect(page.getByText("Choisissez la langue principale.")).toBeVisible();
  await pick(mainLanguage, "Français");
  await next(page, "technique", 10);

  // Étape 11.
  await next(page, "budget", 11);

  // Étape 12 — tranches selon la devise, échéance, confirmation.
  const range = group(page, /Quel est votre budget estimatif/);
  await expect(range.getByText("Moins de 1 500 000 Ar")).toBeVisible();
  await pick(range, "Moins de 1 500 000 Ar");
  await pick(group(page, /^Devise/), "Euro (€)");
  await expect(range.getByText("Moins de 300 €")).toBeVisible();
  await expect(range.getByRole("radio", { checked: true })).toHaveCount(0); // tranche remise à zéro

  await expect(page.getByLabel(/^Date limite/)).toHaveCount(0);
  await pick(group(page, /Avez-vous une date limite particulière/), "Oui");
  await page.getByLabel(/^Nom et prénom/).fill("Rasoa Hery");
  await page.getByLabel(/^Email/).fill("rasoa@tanabois.mg");
  await page.getByLabel(/^Téléphone/).fill("+261 34 00 000 00");
  await page.getByRole("button", { name: "Enregistrer et voir le récapitulatif" }).click();
  await expect(page.getByText("Indiquez la date limite.")).toBeVisible();
  await expect(
    page.getByText("Merci de cocher cette case pour valider votre brief."),
  ).toBeVisible();
  await page.getByLabel(/^Date limite/).fill("2027-03-01");
  await page.getByText(/^Je confirme que les informations communiquées sont exactes/).click();
  await page.screenshot({ path: `${SHOTS}/q-step12-1440.png`, fullPage: true });
  await next(page, "", 12);
  // La dernière étape mène au récapitulatif (première compilation de la page : lente).
  await expect(page).toHaveURL(/\/recapitulatif$/, { timeout: 45_000 });

  // Les 12 étapes sont terminées.
  await expect(page.getByText(/Prêt à envoyer · 100 %/)).toBeVisible();

  // Retour à l'étape 5 : « Multilingue » a été ajouté automatiquement.
  await page
    .getByRole("navigation", { name: "Étapes du questionnaire" })
    .getByRole("link", { name: /Pages/ })
    .click();
  await expect(page).toHaveURL(/\/pages$/);
  await expect(features.getByRole("checkbox", { name: /Multilingue/ })).toBeChecked();
});

test("étape 7 : types de documents cochés et jauge", async ({ page, brief }) => {
  await page.goto(`/b/${brief.token}/contenus`);
  const select = field(page, "contents.files").getByLabel("Type de document");
  await expect(select.locator("option")).toHaveCount(9);
  await pick(group(page, /Quels documents pouvez-vous fournir/), "Brochure commerciale");
  await expect(select.locator("option")).toHaveCount(1);
  await expect(select).toHaveValue("brochure");
  await field(page, "contents.files")
    .locator('input[type="file"]')
    .setInputFiles({
      name: "brochure.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.alloc(2048),
    });
  await expect(page.getByText("1 fichier dans votre brief · 2 Ko sur 150 Mo")).toBeVisible();
  await expect(page.getByText(/brochure\.pdf/)).toBeVisible();
  await expect(
    field(page, "contents.files").getByRole("listitem").filter({ hasText: "brochure.pdf" }),
  ).toContainText("Brochure commerciale");
});

test("étape 9 : au moins un moyen de contact", async ({ page, brief }) => {
  await page.goto(`/b/${brief.token}/contact`);
  await page.getByRole("button", { name: "Enregistrer et continuer" }).click();
  await expect(
    page.getByText("Indiquez au moins un téléphone, un WhatsApp ou un email."),
  ).toBeVisible();
  await expect(page.getByLabel(/^Téléphone principal/)).toBeFocused();
  // Adresse : affichée seulement si la case « siège » est décochée.
  await expect(page.getByLabel(/^Adresse physique à afficher/)).toHaveCount(0);
  await page.getByText("L'adresse à afficher est celle du siège (adresse, ville, pays)").click();
  await expect(page.getByLabel(/^Adresse physique à afficher/)).toBeVisible();
});
