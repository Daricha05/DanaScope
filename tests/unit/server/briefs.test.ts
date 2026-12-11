import { afterAll, describe, expect, it } from "vitest";
import type { SaveRequest } from "@/lib/api/brief";
import { emptyBriefData } from "@/lib/brief/defaults";
import { STEP_KEYS } from "@/lib/brief/steps";
import {
  createBrief,
  generateReference,
  generateToken,
  getBriefByToken,
  getBriefForExport,
  openBrief,
  recordResumeLinkSent,
  saveBrief,
  submitBrief,
} from "@/server/briefs";
import { db } from "@/server/db";
import { rateLimit } from "@/server/rateLimit";
import { fullBrief } from "../../fixtures/full-brief";

/**
 * src/server/briefs.ts sur la base de test (DATABASE_URL_TEST, migrations appliquées par
 * tests/global-setup.ts). Chaque test crée ses propres briefs, supprimés à la fin.
 */

const hasDb = !!process.env.DATABASE_URL_TEST;
const created: string[] = [];

async function newBrief() {
  const brief = await createBrief();
  created.push(brief.token);
  return brief;
}

const request = (patch: Partial<SaveRequest> = {}): SaveRequest => ({
  data: emptyBriefData(),
  version: 0,
  currentStep: 0,
  completedSteps: [],
  ...patch,
});

const eventsOf = (token: string) =>
  db.briefEvent.findMany({
    where: { brief: { token } },
    orderBy: { createdAt: "asc" },
    select: { type: true, payload: true },
  });

afterAll(async () => {
  if (!hasDb) return;
  await db.brief.deleteMany({ where: { token: { in: created } } });
  await db.$disconnect();
});

describe("références et jetons", () => {
  it("référence BS-AAAAMMJJ-XXXX sans caractères ambigus", () => {
    const ref = generateReference(new Date("2026-12-10T08:00:00Z"));
    expect(ref).toMatch(/^BS-20261210-[2-9A-HJKMNP-Z]{4}$/);
  });

  it("jeton de 32 caractères URL-safe, différent à chaque fois", () => {
    const token = generateToken();
    expect(token).toMatch(/^[\w-]{32}$/);
    expect(generateToken()).not.toBe(token);
  });
});

describe.skipIf(!hasDb)("briefs (base de test)", () => {
  it("createBrief : brief vide en brouillon, événement CREATED", async () => {
    const brief = await newBrief();
    expect(brief).toMatchObject({
      status: "DRAFT",
      version: 0,
      completedSteps: [],
      currentStep: 0,
    });
    expect(brief.data).toEqual(emptyBriefData());
    expect(await eventsOf(brief.token)).toEqual([{ type: "CREATED", payload: null }]);
  });

  it("getBriefByToken : jeton inconnu ou mal formé → null", async () => {
    expect(await getBriefByToken("inconnu-0000")).toBeNull();
    expect(await getBriefByToken("../etc/passwd")).toBeNull();
    expect(await getBriefByToken("")).toBeNull();
  });

  it("openBrief : note la première ouverture une seule fois", async () => {
    const brief = await newBrief();
    await openBrief(brief.token);
    await openBrief(brief.token);
    const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
    expect(row.firstOpenedAt).toBeInstanceOf(Date);
    expect((await eventsOf(brief.token)).map((e) => e.type)).toEqual(["CREATED", "OPENED"]);
    expect(await openBrief("inconnu-0000")).toBeNull();
  });

  it("saveBrief : enregistre, normalise, incrémente la version et dénormalise", async () => {
    const brief = await newBrief();
    const data = emptyBriefData();
    data.company.brand_name = "Tanà Bois";
    data.project_contact.full_name = "Rasoa Hery";
    data.project_contact.email = "rasoa@tanabois.mg";
    data.seo.languages = ["fr", "en"]; // normalize : + Multilingue
    const result = await saveBrief(brief.token, request({ data, currentStep: 3 }));
    expect(result).toMatchObject({ ok: true, version: 1 });

    const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
    expect(row).toMatchObject({
      version: 1,
      currentStep: 3,
      companyName: "Tanà Bois",
      contactName: "Rasoa Hery",
      contactEmail: "rasoa@tanabois.mg",
      progress: 0,
    });
    expect(row.lastActivityAt).toBeInstanceOf(Date);
    const saved = await getBriefByToken(brief.token);
    expect(saved?.data.features.selected).toContain("multilingual");
    expect(saved?.data.company.brand_name).toBe("Tanà Bois");
  });

  it("saveBrief : progression et événements STEP_COMPLETED des nouvelles étapes", async () => {
    const brief = await newBrief();
    const data = fullBrief();
    await saveBrief(brief.token, request({ data, completedSteps: ["company", "business"] }));
    await saveBrief(
      brief.token,
      request({ data, version: 1, completedSteps: ["business", "company", "target_audience"] }),
    );
    const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
    expect(row.progress).toBe(25);
    // Ordre des étapes conservé, sans doublon.
    expect(row.completedSteps).toEqual(["company", "business", "target_audience"]);
    const steps = (await eventsOf(brief.token))
      .filter((e) => e.type === "STEP_COMPLETED")
      .map((e) => (e.payload as { step: string }).step);
    expect(steps.sort()).toEqual(["business", "company", "target_audience"]);

    await saveBrief(brief.token, request({ data, version: 2, completedSteps: [...STEP_KEYS] }));
    expect((await db.brief.findUniqueOrThrow({ where: { token: brief.token } })).progress).toBe(
      100,
    );
  });

  it("saveBrief : synchronisation hors ligne → événement SAVED_OFFLINE_SYNC", async () => {
    const brief = await newBrief();
    await saveBrief(brief.token, request({ offline: true }));
    expect((await eventsOf(brief.token)).map((e) => e.type)).toContain("SAVED_OFFLINE_SYNC");
  });

  it("saveBrief : version dépassée → VERSION_CONFLICT avec la version serveur", async () => {
    const brief = await newBrief();
    await saveBrief(brief.token, request());
    expect(await saveBrief(brief.token, request({ version: 0 }))).toEqual({
      ok: false,
      code: "VERSION_CONFLICT",
      version: 1,
    });
  });

  it("saveBrief : deux sauvegardes simultanées sur la même version → une seule passe", async () => {
    const brief = await newBrief();
    const results = await Promise.all([
      saveBrief(brief.token, request()),
      saveBrief(brief.token, request()),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toMatchObject({ code: "VERSION_CONFLICT" });
  });

  it("saveBrief : brief envoyé → BRIEF_LOCKED ; inconnu → NOT_FOUND", async () => {
    const brief = await newBrief();
    await db.brief.update({ where: { token: brief.token }, data: { status: "SUBMITTED" } });
    expect(await saveBrief(brief.token, request())).toEqual({ ok: false, code: "BRIEF_LOCKED" });
    expect(await saveBrief("inconnu-0000", request())).toEqual({ ok: false, code: "NOT_FOUND" });
    expect(await saveBrief("../x", request())).toEqual({ ok: false, code: "NOT_FOUND" });
  });

  it("saveBrief : document invalide refusé sans rien enregistrer", async () => {
    const brief = await newBrief();
    const data = { ...emptyBriefData(), budget: { currency: "USD", range: "", note: "" } };
    expect(await saveBrief(brief.token, request({ data }))).toEqual({
      ok: false,
      code: "INVALID_DATA",
    });
    const tooLong = emptyBriefData();
    tooLong.company.brand_name = "x".repeat(1000);
    expect(await saveBrief(brief.token, request({ data: tooLong }))).toMatchObject({
      code: "INVALID_DATA",
    });
    expect((await db.brief.findUniqueOrThrow({ where: { token: brief.token } })).version).toBe(0);
  });

  it("recordResumeLinkSent : événement RESUME_LINK_SENT", async () => {
    const brief = await newBrief();
    await recordResumeLinkSent(brief.token);
    expect((await eventsOf(brief.token)).map((e) => e.type)).toContain("RESUME_LINK_SENT");
  });

  it("createBrief : référence imposée en double → erreur", async () => {
    const brief = await newBrief();
    await expect(createBrief({ reference: brief.reference })).rejects.toThrow();
  });
});

describe.skipIf(!hasDb)("submitBrief (base de test)", () => {
  it("brief incomplet : INCOMPLETE avec les étapes et le nombre d'informations, reste en brouillon", async () => {
    const brief = await newBrief();
    const result = await submitBrief(brief.token, request());
    expect(result).toMatchObject({ ok: false, code: "INCOMPLETE" });
    const steps = result.ok ? [] : "steps" in result ? result.steps : [];
    expect(steps.map((s) => s.key)).toContain("company");
    expect(steps.every((s) => s.count > 0)).toBe(true);
    // L'état reçu est tout de même enregistré.
    const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
    expect(row).toMatchObject({ status: "DRAFT", version: 1 });
  });

  it("brief complet : SUBMITTED, toutes les étapes, 100 %, événement SUBMITTED, puis verrouillé", async () => {
    const brief = await newBrief();
    const result = await submitBrief(brief.token, request({ data: fullBrief() }));
    expect(result).toMatchObject({ ok: true });
    const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
    expect(row).toMatchObject({
      status: "SUBMITTED",
      progress: 100,
      completedSteps: [...STEP_KEYS],
    });
    expect(row.submittedAt).toBeInstanceOf(Date);
    expect((await eventsOf(brief.token)).map((e) => e.type)).toContain("SUBMITTED");
    expect((await getBriefByToken(brief.token))?.submittedAt).toBe(row.submittedAt?.toISOString());

    expect(await saveBrief(brief.token, request({ version: row.version }))).toEqual({
      ok: false,
      code: "BRIEF_LOCKED",
    });
    expect(await submitBrief(brief.token, request({ version: row.version }))).toEqual({
      ok: false,
      code: "BRIEF_LOCKED",
    });
  });

  it("version dépassée : VERSION_CONFLICT", async () => {
    const brief = await newBrief();
    await saveBrief(brief.token, request());
    expect(await submitBrief(brief.token, request({ data: fullBrief() }))).toMatchObject({
      code: "VERSION_CONFLICT",
    });
  });

  it("getBriefForExport : brief et fichiers envoyés ; jeton inconnu → null", async () => {
    const brief = await newBrief();
    const found = await getBriefForExport(brief.token);
    expect(found?.brief).toMatchObject({ reference: brief.reference, status: "DRAFT" });
    expect(found?.files).toEqual([]);
    expect(await getBriefForExport("inconnu-0000")).toBeNull();
  });
});

describe.skipIf(!hasDb)("rateLimit (base de test)", () => {
  it("compte les requêtes dans la fenêtre puis refuse", async () => {
    const key = `test:${generateToken()}`;
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await rateLimit(key, 3, 60));
    expect(results.map((r) => r.ok)).toEqual([true, true, true, false]);
    expect(results[3]!.retryAfter).toBeGreaterThan(0);
    expect(results[3]!.retryAfter).toBeLessThanOrEqual(60);
    await db.rateLimit.delete({ where: { key } });
  });

  it("repart à zéro quand la fenêtre est échue", async () => {
    const key = `test:${generateToken()}`;
    await db.rateLimit.create({ data: { key, count: 99, resetAt: new Date(Date.now() - 1000) } });
    expect((await rateLimit(key, 3, 60)).ok).toBe(true);
    await db.rateLimit.delete({ where: { key } });
  });
});
