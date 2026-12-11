import { db } from "@/server/db";
import { expect, test } from "./fixtures";

test("accueil public : écran d'accueil, Commencer crée un brief, retour sur / reprend", async ({
  page,
}) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "Préparons votre futur site web" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Commencer mon brief" }).click();
  await expect(page).toHaveURL(/\/b\/[\w-]+\/identite$/, { timeout: 45_000 });
  const token = new URL(page.url()).pathname.split("/")[2]!;
  try {
    await expect(page.getByLabel(/^Nom commercial/)).toBeVisible();

    // Même navigateur : / renvoie vers le brief en cours.
    await page.goto("/");
    await expect(page).toHaveURL(new RegExp(`/b/${token}$`));
  } finally {
    await db.brief.delete({ where: { token } }).catch(() => {});
  }
});
