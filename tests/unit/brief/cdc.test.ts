import { describe, expect, it } from "vitest";
import { buildCdc, cdcFileName, NOT_ANSWERED } from "@/lib/brief/cdc";
import { emptyBriefData } from "@/lib/brief/defaults";
import { STEPS } from "@/lib/brief/steps";
import { fullBrief, fullBriefFiles } from "../../fixtures/full-brief";

const base = {
  reference: "BS-20261214-AB2C",
  progress: 100,
  updatedAt: new Date("2026-12-14T09:00:00Z"),
};

describe("buildCdc", () => {
  it("brief envoyé : 12 sections, entreprise, contact, fichiers résolus", () => {
    const cdc = buildCdc(
      { ...base, status: "SUBMITTED", data: fullBrief(), submittedAt: new Date("2026-12-14T10:00:00Z") },
      fullBriefFiles,
    );
    expect(cdc.title).toBe("Cahier des charges — Tanà Bois");
    expect(cdc.statusLabel).toBe("Envoyé");
    expect(cdc.dateLabel).toMatch(/^Envoyé le 14 décembre 2026/);
    expect(cdc.contact).toMatchObject({ name: "Jean Rakoto", email: "jean@tanabois.mg" });
    expect(cdc.sections.map((s) => s.title)).toEqual(STEPS.map((s) => s.title));
    const identity = cdc.sections[0]!;
    expect(identity.rows.find((r) => r.value === "Tanà Bois")).toBeTruthy();
    expect(identity.answered).toBeGreaterThan(0);
    expect(cdc.files).toHaveLength(fullBriefFiles.length);
    expect(cdc.files[0]).toMatchObject({ category: expect.any(String), size: expect.stringMatching(/o$/) });
  });

  it("brouillon vide : « Non renseigné » partout, date de dernière modification", () => {
    const cdc = buildCdc({ ...base, status: "DRAFT", data: emptyBriefData(), submittedAt: null }, []);
    expect(cdc.company).toBe("Entreprise non renseignée");
    expect(cdc.statusLabel).toBe("En cours de rédaction");
    expect(cdc.dateLabel).toMatch(/^Dernière modification le/);
    const values = cdc.sections.flatMap((s) => s.rows.map((r) => r.value));
    expect(values.length).toBeGreaterThan(12);
    expect(values.every((v) => v === NOT_ANSWERED || v.length > 0)).toBe(true);
    expect(cdc.sections[0]!.rows[0]!.value).toBe(NOT_ANSWERED);
    expect(cdc.files).toEqual([]);
  });
});

describe("cdcFileName", () => {
  it("cdc-<entreprise>-<référence>.<ext>", () => {
    expect(cdcFileName({ company: "Tanà Bois & Fils", reference: "BS-1" }, "pdf")).toBe(
      "cdc-tana-bois-fils-BS-1.pdf",
    );
    expect(cdcFileName({ company: "★", reference: "BS-1" }, "docx")).toBe("cdc-brief-BS-1.docx");
  });
});
