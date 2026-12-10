import { describe, expect, it } from "vitest";
import { denormalize } from "@/lib/brief/denormalize";
import { STEP_KEYS } from "@/lib/brief/steps";
import { empty, full } from "./helpers";

describe("denormalize (DATA_MODEL.md §5)", () => {
  it("brief vide : colonnes nulles, 0 %", () => {
    expect(denormalize(empty(), [])).toEqual({
      companyName: null,
      contactName: null,
      contactEmail: null,
      progress: 0,
    });
  });

  it("nom commercial, sinon nom officiel", () => {
    const both = empty((d) => {
      d.company.brand_name = "Tanà Bois";
      d.company.legal_name = "SARL Tanà Bois";
    });
    expect(denormalize(both, []).companyName).toBe("Tanà Bois");
    const legalOnly = empty((d) => {
      d.company.brand_name = "  ";
      d.company.legal_name = "SARL Tanà Bois";
    });
    expect(denormalize(legalOnly, []).companyName).toBe("SARL Tanà Bois");
  });

  it("contact du projet et progression des étapes enregistrées et valides", () => {
    const data = full();
    const result = denormalize(data, STEP_KEYS);
    expect(result.contactName).toBe(data.project_contact.full_name);
    expect(result.contactEmail).toBe(data.project_contact.email);
    expect(result.progress).toBe(100);
    expect(denormalize(data, ["company", "business", "target_audience"]).progress).toBe(25);
    // Étape enregistrée mais invalide : non comptée.
    expect(denormalize(empty(), ["company"]).progress).toBe(0);
  });
});
