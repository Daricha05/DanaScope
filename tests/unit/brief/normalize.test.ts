import { describe, expect, it } from "vitest";
import { emptyBriefData } from "@/lib/brief/defaults";
import { normalize } from "@/lib/brief/normalize";
import { empty, full } from "./helpers";

describe("normalize", () => {
  it("renvoie le même objet quand il n'y a rien à corriger", () => {
    const data = full();
    expect(normalize(data)).toBe(data);
    const blank = emptyBriefData();
    expect(normalize(blank)).toBe(blank);
  });

  it("est idempotente", () => {
    const data = empty((d) => {
      d.objectives.goals = ["quotes"];
      d.seo.languages = ["fr", "en"];
      d.design.styles = ["tech"];
    });
    const once = normalize(data);
    expect(normalize(once)).toBe(once);
  });

  it("ne modifie jamais l'objet reçu", () => {
    const data = empty((d) => void (d.objectives.goals = ["quotes"]));
    const snapshot = structuredClone(data);
    normalize(data);
    expect(data).toEqual(snapshot);
  });

  describe("1. priorité", () => {
    it("vide la priorité si elle n'est plus dans les objectifs", () => {
      const data = empty((d) => {
        d.objectives.goals = ["quotes", "google"];
        d.objectives.priority = "calls";
      });
      expect(normalize(data).objectives.priority).toBe("");
    });

    it("vide la priorité quand plus aucun objectif n'est coché", () => {
      const data = empty((d) => void (d.objectives.priority = "calls"));
      expect(normalize(data).objectives.priority).toBe("");
    });

    it("prend l'unique objectif comme priorité", () => {
      const data = empty((d) => {
        d.objectives.goals = ["google"];
        d.objectives.priority = "calls";
      });
      expect(normalize(data).objectives.priority).toBe("google");
    });

    it("garde une priorité valide", () => {
      const data = empty((d) => {
        d.objectives.goals = ["quotes", "google"];
        d.objectives.priority = "google";
      });
      expect(normalize(data).objectives.priority).toBe("google");
    });
  });

  describe("2. langue principale", () => {
    it("prend l'unique langue comme langue principale", () => {
      const data = empty((d) => {
        d.seo.languages = ["mg"];
        d.seo.main_language = "fr";
      });
      expect(normalize(data).seo.main_language).toBe("mg");
    });

    it("vide la langue principale si elle n'est plus cochée", () => {
      const data = empty((d) => {
        d.seo.languages = ["en", "mg"];
        d.seo.main_language = "fr";
      });
      expect(normalize(data).seo.main_language).toBe("");
    });

    it("garde une langue principale cochée", () => {
      const data = empty((d) => void (d.seo.languages = ["fr", "en"]));
      expect(normalize(data).seo.main_language).toBe("fr");
    });
  });

  describe("3. multilingue", () => {
    it("ajoute « Multilingue » avec plusieurs langues", () => {
      const data = empty((d) => {
        d.seo.languages = ["fr", "en"];
        d.features.selected = ["whatsapp"];
      });
      expect(normalize(data).features.selected).toEqual(["whatsapp", "multilingual"]);
    });

    it("ne l'ajoute pas deux fois, ni avec une seule langue", () => {
      const twice = empty((d) => {
        d.seo.languages = ["fr", "en"];
        d.features.selected = ["multilingual"];
      });
      expect(normalize(twice).features.selected).toEqual(["multilingual"]);
      expect(normalize(empty()).features.selected).toEqual([]);
    });
  });

  describe("4. tranche de budget", () => {
    it("vide la tranche après un changement de devise", () => {
      const data = empty((d) => {
        d.budget.range = "mga_3_6";
        d.budget.currency = "EUR";
      });
      expect(normalize(data).budget.range).toBe("");
    });

    it("garde « Je ne sais pas encore », commun aux deux devises", () => {
      const data = empty((d) => {
        d.budget.range = "unknown";
        d.budget.currency = "EUR";
      });
      expect(normalize(data).budget.range).toBe("unknown");
    });
  });

  describe("5. détails de crédibilité", () => {
    it("retire les détails des éléments décochés", () => {
      const data = empty((d) => {
        d.credibility.selected = ["lab"];
        d.credibility.details = {
          lab: { text: "Analyses", files: [] },
          awards: { text: "Prix 2020", files: ["f1"] },
        };
      });
      expect(normalize(data).credibility.details).toEqual({ lab: { text: "Analyses", files: [] } });
    });

    it("complète un détail partiel (un seul champ écrit par l'interface)", () => {
      const data = empty((d) => {
        d.credibility.selected = ["lab", "awards"];
        // Écriture par chemin : `credibility.details.lab.files` crée { files } seul.
        d.credibility.details = { lab: { files: ["f1"] }, awards: { text: "Prix" } } as never;
      });
      expect(normalize(data).credibility.details).toEqual({
        lab: { text: "", files: ["f1"] },
        awards: { text: "Prix", files: [] },
      });
    });
  });

  describe("6. style principal", () => {
    it("prend l'unique style comme style principal", () => {
      const data = empty((d) => void (d.design.styles = ["premium"]));
      expect(normalize(data).design.main_style).toBe("premium");
    });

    it("vide le style principal s'il n'est plus coché", () => {
      const data = empty((d) => {
        d.design.styles = ["minimal", "tech"];
        d.design.main_style = "premium";
      });
      expect(normalize(data).design.main_style).toBe("");
    });

    it("garde un style principal coché parmi plusieurs", () => {
      const data = empty((d) => {
        d.design.styles = ["minimal", "tech"];
        d.design.main_style = "tech";
      });
      expect(normalize(data).design.main_style).toBe("tech");
    });
  });
});
