import type { Page } from "@playwright/test";
import { db } from "@/server/db";
import { expect, test } from "./fixtures";

/**
 * M6 : fichiers réels (pilote de stockage du serveur de dev, `local` ou `s3`).
 * Envoi d'une grande photo compressée, aperçu après rechargement, refus d'un PDF trop
 * gros, suppression.
 */

test.use({ viewport: { width: 1440, height: 900 } });
test.setTimeout(120_000);

const MB = 1024 * 1024;
const zone = (page: Page) => page.locator('[data-path="contents.files"]');

/**
 * Photo d'environ 8 Mo générée dans la page, proche d'une photo d'appareil (6 000 × 4 000,
 * dégradés et grain), puis déposée dans le champ comme par le client.
 */
async function dropLargePhoto(page: Page): Promise<number> {
  return page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 6000;
    canvas.height = 4000;
    const ctx = canvas.getContext("2d")!;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const { width } = canvas;
    for (let i = 0, p = 0; i < image.data.length; i += 4, p++) {
      const x = p % width;
      const y = (p / width) | 0;
      const grain = (Math.random() * 40) | 0;
      image.data[i] = ((x / 24) % 255) + grain;
      image.data[i + 1] = ((y / 16) % 255) + grain;
      image.data[i + 2] = (((x + y) / 40) % 255) + grain;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    const blob = await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.92),
    );
    const file = new File([blob], "atelier.jpg", { type: "image/jpeg" });
    const input = document.querySelector<HTMLInputElement>(
      '[data-path="contents.files"] input[type=file]',
    )!;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return file.size;
  });
}

const files = (token: string) =>
  db.briefFile.findMany({ where: { brief: { token } }, orderBy: { createdAt: "asc" } });

test("grande photo compressée, aperçu après rechargement, suppression", async ({ page, brief }) => {
  await page.goto(`/b/${brief.token}/contenus`);
  await expect(zone(page).getByText("Glissez vos fichiers ici")).toBeVisible();
  // « Logo » (premier type proposé) n'est jamais recompressé : le client choisit « Photos ».
  await zone(page).getByLabel("Type de document").selectOption("photos_products");

  const originalSize = await dropLargePhoto(page);
  expect(originalSize).toBeGreaterThan(6 * MB);
  const item = zone(page).getByRole("listitem").filter({ hasText: "atelier.jpg" });
  await expect(item.getByText("Ajouté")).toBeVisible({ timeout: 60_000 });

  // Envoyé compressé : moins de 1,5 Mo, 2 400 px au plus, dimensions lues par le serveur.
  const [saved] = await files(brief.token);
  console.info(`Photo : ${originalSize} octets envoyée en ${saved?.sizeBytes} octets (${saved?.width}×${saved?.height})`);
  expect(saved).toMatchObject({
    status: "UPLOADED",
    mimeType: "image/jpeg",
    field: "contents.files",
    category: "photos_products",
  });
  expect(saved!.sizeBytes).toBeLessThan(1.5 * MB);
  expect(Math.max(saved!.width ?? 0, saved!.height ?? 0)).toBeLessThanOrEqual(2400);
  expect(saved!.width).toBeGreaterThan(0);

  // L'id est enregistré dans les réponses (sauvegarde auto).
  await expect
    .poll(async () => {
      const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
      return (row.data as { contents: { files: string[] } }).contents.files;
    }, { timeout: 30_000 })
    .toEqual([saved!.id]);

  // Rechargement : aperçu par URL signée du serveur.
  await page.reload();
  const thumb = zone(page).getByRole("listitem").filter({ hasText: "atelier.jpg" }).locator("img");
  await expect(thumb).toBeVisible();
  const src = await thumb.getAttribute("src");
  expect(src).toMatch(/sig=|X-Amz-Signature=/);
  const preview = await page.request.get(src!);
  expect(preview.status()).toBe(200);
  expect(preview.headers()["content-type"]).toBe("image/jpeg");

  // Suppression : retirée du champ, des réponses et marquée supprimée en base.
  await zone(page).getByRole("button", { name: "Supprimer atelier.jpg" }).click();
  await expect(zone(page).getByRole("listitem")).toHaveCount(0);
  await expect
    .poll(async () => (await files(brief.token))[0]?.deletedAt ?? null, { timeout: 30_000 })
    .not.toBeNull();
  await expect
    .poll(async () => {
      const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
      return (row.data as { contents: { files: string[] } }).contents.files;
    }, { timeout: 30_000 })
    .toEqual([]);
});

test("un PDF de 12 Mo est refusé avec un message clair (navigateur et serveur)", async ({
  page,
  brief,
}) => {
  await page.goto(`/b/${brief.token}/contenus`);
  await zone(page)
    .locator("input[type=file]")
    .setInputFiles({
      name: "plaquette.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.alloc(12 * MB, 0x25),
    });
  await expect(
    zone(page).getByText("« plaquette.pdf » dépasse 10 Mo. Réduisez sa taille puis réessayez."),
  ).toBeVisible();
  expect(await files(brief.token)).toHaveLength(0);

  // Le serveur revérifie (requête directe, sans le navigateur).
  const response = await page.request.post(`/api/b/${brief.token}/files`, {
    data: {
      field: "contents.files",
      category: "other",
      name: "plaquette.pdf",
      mimeType: "application/pdf",
      size: 12 * MB,
    },
  });
  expect(response.status()).toBe(422);
  expect(await response.json()).toEqual({
    error: {
      code: "FILE_REJECTED",
      message: "« plaquette.pdf » dépasse 10 Mo. Réduisez sa taille puis réessayez.",
    },
  });
});

test("petit PDF envoyé tel quel ; URL d'envoi falsifiée refusée", async ({ page, brief }) => {
  await page.goto(`/b/${brief.token}/contenus`);
  const pdf = Buffer.from("%PDF-1.4\n% BriefSite test\n%%EOF\n");
  await zone(page)
    .locator("input[type=file]")
    .setInputFiles({ name: "Tarifs 2026.pdf", mimeType: "application/pdf", buffer: pdf });
  await expect(
    zone(page).getByRole("listitem").filter({ hasText: "Tarifs 2026.pdf" }).getByText("Ajouté"),
  ).toBeVisible({ timeout: 45_000 });
  const [saved] = await files(brief.token);
  expect(saved).toMatchObject({ status: "UPLOADED", sizeBytes: pdf.length, width: null });

  // Une URL de stockage sans signature valide est refusée.
  const forged = await page.request.put(`/api/storage/${saved!.storageKey}?op=put&exp=9999999999&type=application%2Fpdf&size=99&sig=abc`, {
    headers: { "Content-Type": "application/pdf" },
    data: Buffer.from("%PDF-pirate"),
  });
  expect([403, 404]).toContain(forged.status());
});

test("route de nettoyage : refusée sans le secret CRON_SECRET", async ({ request }) => {
  const attempts: Record<string, string>[] = [{}, { Authorization: "Bearer mauvais-secret" }];
  for (const headers of attempts) {
    const response = await request.get("/api/cron/cleanup", { headers });
    expect(response.status()).toBe(401);
    expect((await response.json()).error.code).toBe("UNAUTHORIZED");
  }
});
