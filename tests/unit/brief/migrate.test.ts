import { describe, expect, it } from "vitest";
import { emptyBriefData } from "@/lib/brief/defaults";
import { CURRENT_SCHEMA_VERSION, migrateBriefData } from "@/lib/brief/migrate";
import { full } from "./helpers";

describe("migrateBriefData", () => {
  it("rend un document à jour tel quel", () => {
    expect(migrateBriefData(full())).toEqual(full());
    expect(CURRENT_SCHEMA_VERSION).toBe(1);
  });

  it("complète les clés manquantes avec les valeurs par défaut", () => {
    const partial = {
      schema_version: 1,
      company: { legal_name: "Tanà Bois" },
      credibility: { selected: ["lab"], details: { lab: { text: "ok", files: [] } } },
    };
    const data = migrateBriefData(partial);
    expect(data.company.legal_name).toBe("Tanà Bois");
    expect(data.company.country).toBe("Madagascar");
    expect(data.contact.hours).toEqual(emptyBriefData().contact.hours);
    expect(data.credibility.details).toEqual({ lab: { text: "ok", files: [] } });
  });

  it("considère un document sans version comme version 1", () => {
    expect(migrateBriefData({}).schema_version).toBe(1);
  });

  it.each([null, "texte", [], 42])("refuse une valeur qui n'est pas un objet : %s", (raw) => {
    expect(() => migrateBriefData(raw)).toThrow("Brief data must be an object");
  });

  it.each([0, 2, 1.5])("refuse une version non prise en charge : %s", (version) => {
    expect(() => migrateBriefData({ schema_version: version })).toThrow(
      "Unsupported schema_version",
    );
  });

  it("refuse un document invalide après migration", () => {
    expect(() => migrateBriefData({ company: { sector: "Inconnu" } })).toThrow();
  });
});
