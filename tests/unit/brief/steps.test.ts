import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { emptyBriefData } from "@/lib/brief/defaults";
import {
  BUDGETS,
  codesOf,
  FEATURES,
  isSpecificDevelopment,
  labelOf,
  SECTORS,
} from "@/lib/brief/options";
import { getIn } from "@/lib/brief/path";
import { getStep, getStepBySlug, groupIndexOf, STEP_KEYS, STEPS } from "@/lib/brief/steps";

describe("STEPS", () => {
  it("décrit les 12 étapes dans l'ordre, numérotées de 1 à 12", () => {
    expect(STEPS.map((s) => s.key)).toEqual([...STEP_KEYS]);
    expect(STEPS.map((s) => s.number)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  });

  it("utilise les slugs d'ARCHITECTURE.md", () => {
    expect(STEPS.map((s) => s.slug)).toEqual([
      "identite",
      "activite",
      "clients",
      "objectifs",
      "pages",
      "design",
      "contenus",
      "confiance",
      "contact",
      "langues-seo",
      "technique",
      "budget",
    ]);
  });

  it("totalise 24 minutes (durées de QUESTIONNAIRE.md)", () => {
    expect(STEPS.map((s) => s.minutes)).toEqual([2, 3, 2, 1, 2, 2, 3, 2, 2, 2, 1, 2]);
  });

  it("ne référence que des champs qui existent dans BriefData", () => {
    const data = emptyBriefData();
    for (const step of STEPS) {
      expect(step.groups.length).toBeGreaterThan(0);
      for (const group of step.groups) {
        for (const field of group.fields) {
          expect(getIn(data, field), `${step.key} → ${field}`).not.toBeUndefined();
        }
      }
    }
  });

  it("trouve une étape par clé ou par slug", () => {
    expect(getStep("seo").slug).toBe("langues-seo");
    expect(getStepBySlug("langues-seo")?.key).toBe("seo");
    expect(getStepBySlug("inconnu")).toBeUndefined();
    expect(() => getStep("nope" as never)).toThrow("Unknown step key");
  });

  it("situe un champ dans sa partie (sous-chemins compris)", () => {
    expect(groupIndexOf("company", "company.city")).toBe(1);
    expect(groupIndexOf("business", "business.items.0.name")).toBe(2);
    expect(groupIndexOf("pages", "contact.whatsapp")).toBe(1);
    expect(groupIndexOf("pages", "features.booking.method")).toBe(2);
    expect(groupIndexOf("company", "seo.languages")).toBe(-1);
  });
});

describe("options", () => {
  it("expose les codes et libellés", () => {
    expect(codesOf(SECTORS)).toHaveLength(18);
    expect(labelOf(SECTORS, "Artisanat")).toBe("Artisanat");
    expect(labelOf(SECTORS, "")).toBe("");
    expect(labelOf(BUDGETS.EUR, "eur_gt_2000")).toBe("Plus de 2 000 €");
  });

  it("repère les fonctionnalités « développement spécifique »", () => {
    expect(FEATURES.filter((f) => isSpecificDevelopment(f.code)).map((f) => f.code)).toEqual([
      "catalogue",
      "booking",
      "blog",
      "client_area",
      "multilingual",
    ]);
  });
});

describe("pureté de src/lib/brief", () => {
  it("n'importe ni React ni Next", () => {
    const dir = join(process.cwd(), "src", "lib", "brief");
    for (const file of readdirSync(dir)) {
      const source = readFileSync(join(dir, file), "utf8");
      expect(source, file).not.toMatch(/from\s+["'](react|react-dom|next)(\/[^"']*)?["']/);
    }
  });
});
