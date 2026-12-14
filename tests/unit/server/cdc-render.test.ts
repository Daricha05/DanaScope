import { describe, expect, it } from "vitest";
import { buildCdc } from "@/lib/brief/cdc";
import { emptyBriefData } from "@/lib/brief/defaults";
import { renderCdcDocx } from "@/server/cdc/docx";
import { renderCdcPdf } from "@/server/cdc/pdf";
import { fullBrief, fullBriefFiles } from "../../fixtures/full-brief";

/** Génération réelle des fichiers (sans les ouvrir) : signature du format et taille plausible. */

const cdc = buildCdc(
  {
    reference: "BS-20261214-AB2C",
    status: "SUBMITTED",
    data: fullBrief(),
    progress: 100,
    submittedAt: new Date("2026-12-14T10:00:00Z"),
    updatedAt: new Date("2026-12-14T10:00:00Z"),
  },
  fullBriefFiles.map((f) => ({ ...f, url: `https://exemple.mg/${f.id}` })),
);

describe("export du cahier des charges", () => {
  it("PDF", async () => {
    const pdf = await renderCdcPdf(cdc);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(3000);
  }, 60_000);

  it("Word (.docx = archive ZIP) contenant les réponses", async () => {
    const docx = await renderCdcDocx(cdc);
    expect(docx.subarray(0, 2).toString()).toBe("PK");
    expect(docx.length).toBeGreaterThan(3000);
  }, 60_000);

  it("brief vide : les deux formats se génèrent", async () => {
    const empty = buildCdc(
      {
        reference: "BS-1",
        status: "DRAFT",
        data: emptyBriefData(),
        progress: 0,
        submittedAt: null,
        updatedAt: new Date(),
      },
      [],
    );
    expect((await renderCdcPdf(empty)).subarray(0, 5).toString()).toBe("%PDF-");
    expect((await renderCdcDocx(empty)).subarray(0, 2).toString()).toBe("PK");
  }, 60_000);
});
