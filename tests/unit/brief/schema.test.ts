import { describe, expect, it } from "vitest";
import { emptyBriefData } from "@/lib/brief/defaults";
import {
  briefDataDraftSchema,
  isValidEmail,
  isValidPhone,
  isValidUrl,
  LIMITS,
  stepSchemas,
  validateAll,
  validateGroup,
  validateStep,
} from "@/lib/brief/schema";
import { STEP_KEYS } from "@/lib/brief/steps";
import type { BriefData } from "@/lib/brief/types";
import { edit, empty, errorsOf, full } from "./helpers";

type Recipe = (d: BriefData) => void;

const REQUIRED = "Ce champ est requis.";

describe("briefDataDraftSchema (brouillon)", () => {
  it("accepte un brief vide et un brief complet", () => {
    expect(briefDataDraftSchema.safeParse(emptyBriefData()).success).toBe(true);
    expect(briefDataDraftSchema.safeParse(full()).success).toBe(true);
  });

  it("n'exige aucun champ, contrairement aux schémas d'étape", () => {
    const blank = empty((d) => {
      d.company.country = "";
      d.pages.selected = [];
      d.seo.languages = [];
    });
    expect(briefDataDraftSchema.safeParse(blank).success).toBe(true);
    expect(STEP_KEYS.filter((step) => !stepSchemas[step].safeParse(blank).success)).toContain(
      "company",
    );
  });

  it.each<[string, Recipe]>([
    ["texte trop long", (d) => void (d.company.city = "x".repeat(LIMITS.text + 1))],
    [
      "zone de texte trop longue",
      (d) => void (d.business.main_activity = "x".repeat(LIMITS.textarea + 1)),
    ],
    ["code d'option inconnu", (d) => void ((d.company as { sector: string }).sector = "Pêche")],
    ["doublon dans une liste", (d) => void (d.pages.selected = ["home", "home"])],
    ["couleur hors format", (d) => void (d.design.brand_colors = [{ hex: "red", name: "" }])],
    [
      "trop de couleurs",
      (d) =>
        void (d.design.wanted_colors = Array.from({ length: LIMITS.colors + 1 }, () => ({
          hex: "#000000",
          name: "",
        }))),
    ],
    [
      "trop de mots-clés",
      (d) => void (d.seo.keywords = Array.from({ length: LIMITS.keywords + 1 }, (_, i) => `k${i}`)),
    ],
    [
      "trop d'inspirations",
      (d) =>
        void (d.design.inspirations = Array.from({ length: LIMITS.inspirations + 1 }, (_, i) => ({
          id: `i${i}`,
          url: "",
          note: "",
        }))),
    ],
    ["date hors format", (d) => void (d.timeline.launch_date = "01/02/2027")],
    ["heure hors format", (d) => void (d.contact.hours[0]!.from = "8h")],
    ["horaires incomplets", (d) => void d.contact.hours.pop()],
    [
      "jours dans le désordre",
      (d) =>
        void ([d.contact.hours[0], d.contact.hours[1]] = [
          d.contact.hours[1]!,
          d.contact.hours[0]!,
        ]),
    ],
    ["mauvaise version", (d) => void ((d as { schema_version: number }).schema_version = 2)],
    [
      "document trop volumineux",
      (d) =>
        void (d.business.items = Array.from({ length: LIMITS.items }, (_, i) => ({
          id: `i${i}`,
          kind: "product" as const,
          name: "",
          description: "é".repeat(LIMITS.textarea),
          price: "",
          featured: false,
          photo: null,
        }))),
    ],
  ])("refuse : %s", (_, recipe) => {
    expect(briefDataDraftSchema.safeParse(full(recipe)).success).toBe(false);
  });

  it("donne des messages en français", () => {
    const result = briefDataDraftSchema.safeParse(
      full((d) => void (d.company.city = "x".repeat(201))),
    );
    expect(result.error?.issues[0]?.message).toBe(
      "Ce texte est trop long (200 caractères maximum).",
    );
  });
});

describe("formats", () => {
  it.each([
    ["contact@entreprise.mg", true],
    ["  a@b.co ", true],
    ["a@b", false],
    ["a b@c.de", false],
  ])("email %s → %s", (value, ok) => expect(isValidEmail(value)).toBe(ok));

  it.each([
    ["https://www.site.mg", true],
    ["site.mg/page", true],
    ["http://a.b", true],
    ["pas une url", false],
    ["localhost", false],
  ])("url %s → %s", (value, ok) => expect(isValidUrl(value)).toBe(ok));

  it.each([
    ["+261 34 00 000 00", true],
    ["12345678", true],
    ["1234 567", false],
  ])("téléphone %s → %s", (value, ok) => expect(isValidPhone(value)).toBe(ok));
});

describe("brief complet", () => {
  it("est valide à toutes les étapes", () => {
    expect(validateAll(full())).toEqual({});
  });
});

describe("étape 1 — Identité", () => {
  it("exige au moins un des deux noms (message sous brand_name)", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.company.legal_name = " ";
      d.company.brand_name = "";
    };
    expect(errorsOf("company", recipe)["company.brand_name"]).toBe(
      "Indiquez au moins le nom officiel ou le nom commercial.",
    );
    expect(errorsOf("company", (d) => void (d.company.legal_name = ""))).toEqual({});
    expect(errorsOf("company", (d) => void (d.company.brand_name = ""))).toEqual({});
  });

  it.each<[string, Recipe, string]>([
    ["company.sector", (d) => void (d.company.sector = ""), "Choisissez votre secteur d'activité."],
    [
      "company.short_description",
      (d) => void (d.company.short_description = "  "),
      "Décrivez votre entreprise en une phrase.",
    ],
    ["company.city", (d) => void (d.company.city = ""), REQUIRED],
    ["company.country", (d) => void (d.company.country = ""), REQUIRED],
  ])("exige %s", (path, recipe, message) => {
    expect(errorsOf("company", recipe)[path]).toBe(message);
  });

  it("exige la précision du secteur seulement si « Autre »", () => {
    expect(errorsOf("company", (d) => void (d.company.sector = "Autre"))).toEqual({
      "company.sector_other": REQUIRED,
    });
    const ok = (d: ReturnType<typeof full>) => {
      d.company.sector = "Autre";
      d.company.sector_other = "Pêche";
    };
    expect(errorsOf("company", ok)).toEqual({});
  });

  it.each([
    ["2015", true],
    ["1800", true],
    [String(new Date().getFullYear()), true],
    ["", true],
    ["1799", false],
    [String(new Date().getFullYear() + 1), false],
    ["15", false],
    ["deux mille", false],
  ])("année de création « %s » valide : %s", (year, ok) => {
    const errors = errorsOf("company", (d) => void (d.company.founded_year = year));
    expect(errors["company.founded_year"]).toBe(
      ok ? undefined : "Indiquez une année sur 4 chiffres (ex. 2015).",
    );
  });

  it("vérifie l'URL du site existant seulement si elle est affichée", () => {
    const bad = (hasWebsite: "yes" | "no") => (d: ReturnType<typeof full>) => {
      d.company.has_website = hasWebsite;
      d.company.website_url = "pas une url";
    };
    expect(errorsOf("company", bad("yes"))["company.website_url"]).toBe(
      "Cette adresse ne semble pas valide.",
    );
    expect(errorsOf("company", bad("no"))).toEqual({});
  });
});

describe("étape 2 — Activité", () => {
  it("exige l'activité principale", () => {
    expect(errorsOf("business", (d) => void (d.business.main_activity = ""))).toEqual({
      "business.main_activity": "Décrivez votre activité principale.",
    });
  });
});

describe("étape 3 — Clients", () => {
  it("exige le type de clientèle et au moins un type de client", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.target_audience.customer_kind = "";
      d.target_audience.segments = [];
    };
    expect(errorsOf("target_audience", recipe)).toEqual({
      "target_audience.customer_kind": "Choisissez une réponse.",
      "target_audience.segments": "Sélectionnez au moins un type de client.",
    });
  });

  it("exige la précision si « Autres » est coché", () => {
    expect(
      errorsOf("target_audience", (d) => void d.target_audience.segments.push("Autres")),
    ).toEqual({ "target_audience.segments_other": REQUIRED });
  });
});

describe("étape 4 — Objectifs", () => {
  it("exige au moins un objectif, sans exiger la priorité (masquée)", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.objectives.goals = [];
      d.objectives.priority = "";
    };
    expect(errorsOf("objectives", recipe)).toEqual({
      "objectives.goals": "Sélectionnez au moins un objectif.",
    });
  });

  it("exige la priorité quand des objectifs sont cochés", () => {
    expect(errorsOf("objectives", (d) => void (d.objectives.priority = ""))).toEqual({
      "objectives.priority": "Choisissez votre priorité principale.",
    });
  });

  it("exige la précision de l'objectif « Autre »", () => {
    expect(errorsOf("objectives", (d) => void d.objectives.goals.push("other"))).toEqual({
      "objectives.goal_other": REQUIRED,
    });
  });
});

describe("étape 5 — Pages et fonctionnalités", () => {
  it("exige au moins une page", () => {
    expect(errorsOf("pages", (d) => void (d.pages.selected = []))).toEqual({
      "pages.selected": "Sélectionnez au moins une page.",
    });
  });

  it("exige les précisions « Autre » des pages et des fonctionnalités", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.pages.selected.push("other");
      d.features.selected.push("other");
    };
    expect(errorsOf("pages", recipe)).toEqual({
      "pages.other": REQUIRED,
      "features.other": REQUIRED,
    });
  });

  it("exige un numéro WhatsApp complet si le bouton est coché", () => {
    expect(errorsOf("pages", (d) => void (d.contact.whatsapp = ""))).toEqual({
      "contact.whatsapp": "Indiquez le numéro WhatsApp à relier au bouton.",
    });
    expect(errorsOf("pages", (d) => void (d.contact.whatsapp = "034 12"))).toEqual({
      "contact.whatsapp": "Ce numéro semble incomplet.",
    });
    const noButton = (d: ReturnType<typeof full>) => {
      d.features.selected = ["contact_form"];
      d.contact.whatsapp = "";
    };
    expect(errorsOf("pages", noButton)).toEqual({});
  });

  it("exige la méthode de rendez-vous seulement si la prise de rendez-vous est cochée", () => {
    expect(errorsOf("pages", (d) => void (d.features.booking.method = ""))).toEqual({
      "features.booking.method": "Indiquez comment gérer les rendez-vous.",
    });
    const noBooking = (d: ReturnType<typeof full>) => {
      d.features.selected = ["whatsapp"];
      d.features.booking.method = "";
    };
    expect(errorsOf("pages", noBooking)).toEqual({});
  });
});

describe("étape 6 — Design", () => {
  it("signale le premier lien d'inspiration invalide", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.design.inspirations.push({ id: "i2", url: "pas un lien", note: "" });
      d.design.inspirations.push({ id: "i3", url: "", note: "sans lien" });
    };
    expect(errorsOf("design", recipe)).toEqual({
      "design.inspirations": "Le lien « pas un lien » ne semble pas valide.",
    });
  });

  it("n'exige rien d'autre", () => {
    expect(validateStep("design", emptyBriefData())).toEqual({});
  });
});

describe("étape 7 — Contenus", () => {
  it("exige le rédacteur des textes", () => {
    expect(errorsOf("contents", (d) => void (d.contents.writer = ""))).toEqual({
      "contents.writer": "Indiquez qui rédigera les textes.",
    });
  });
});

describe("étape 8 — Confiance", () => {
  it("n'a aucun champ obligatoire", () => {
    expect(validateStep("credibility", emptyBriefData())).toEqual({});
  });
});

describe("étape 9 — Contact", () => {
  const noContact = (d: ReturnType<typeof full>) => {
    d.contact.phone_main = "";
    d.contact.email = "";
    d.contact.whatsapp = "";
    d.features.selected = [];
    d.contact.highlight = "form";
  };

  it("exige au moins un moyen de contact", () => {
    expect(errorsOf("contact", noContact)).toEqual({
      "contact.phone_main": "Indiquez au moins un téléphone, un WhatsApp ou un email.",
    });
  });

  it.each<[string, Recipe, string]>([
    [
      "contact.email",
      (d) => void (d.contact.email = "a@b"),
      "Cette adresse email ne semble pas valide.",
    ],
    [
      "contact.phone_main",
      (d) => void (d.contact.phone_main = "12 34"),
      "Ce numéro semble incomplet.",
    ],
    [
      "contact.phone_secondary",
      (d) => void (d.contact.phone_secondary = "12"),
      "Ce numéro semble incomplet.",
    ],
    ["contact.whatsapp", (d) => void (d.contact.whatsapp = "12"), "Ce numéro semble incomplet."],
  ])("vérifie le format de %s", (path, recipe, message) => {
    expect(errorsOf("contact", recipe)).toEqual({ [path]: message });
  });

  it("exige WhatsApp si le bouton WhatsApp est coché", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.contact.whatsapp = "";
      d.contact.highlight = "phone";
    };
    expect(errorsOf("contact", recipe)).toEqual({
      "contact.whatsapp": "Le bouton WhatsApp a besoin d'un numéro.",
    });
  });

  it("exige le contact mis en avant", () => {
    expect(errorsOf("contact", (d) => void (d.contact.highlight = ""))).toEqual({
      "contact.highlight": "Choisissez le moyen de contact à mettre en avant.",
    });
  });

  it.each<["whatsapp" | "email" | "phone", Recipe, string, string]>([
    [
      "whatsapp",
      (d) => {
        d.features.selected = [];
        d.contact.whatsapp = "";
      },
      "contact.whatsapp",
      "Indiquez le numéro WhatsApp à mettre en avant.",
    ],
    [
      "email",
      (d) => void (d.contact.email = ""),
      "contact.email",
      "Indiquez l'email à mettre en avant.",
    ],
    [
      "phone",
      (d) => void (d.contact.phone_main = ""),
      "contact.phone_main",
      "Indiquez le téléphone à mettre en avant.",
    ],
  ])("exige le moyen mis en avant : %s", (highlight, recipe, path, message) => {
    const errors = errorsOf("contact", (d) => {
      recipe(d);
      d.contact.highlight = highlight;
    });
    expect(errors).toEqual({ [path]: message });
  });
});

describe("étape 10 — Langues et SEO", () => {
  it("exige au moins une langue", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.seo.languages = [];
      d.seo.main_language = "";
    };
    expect(errorsOf("seo", recipe)).toEqual({ "seo.languages": "Choisissez au moins une langue." });
  });

  it("exige la langue principale à partir de 2 langues, et la précision « Autres »", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.seo.languages = ["fr", "other"];
      d.seo.main_language = "";
    };
    expect(errorsOf("seo", recipe)).toEqual({
      "seo.language_other": REQUIRED,
      "seo.main_language": "Choisissez la langue principale.",
    });
  });
});

describe("étape 11 — Technique", () => {
  it("exige le nom de domaine seulement si le client en possède un", () => {
    expect(errorsOf("technical", (d) => void (d.technical.has_domain = "yes"))).toEqual({
      "technical.domain": "Indiquez votre nom de domaine.",
    });
    expect(errorsOf("technical", (d) => void (d.technical.has_domain = "unknown"))).toEqual({});
  });
});

describe("étape 12 — Budget et validation", () => {
  it("exige le responsable du projet et la confirmation", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.project_contact = { full_name: "", role: "", email: "", phone: "", confirmed: false };
    };
    expect(errorsOf("budget", recipe)).toEqual({
      "project_contact.full_name": REQUIRED,
      "project_contact.email": REQUIRED,
      "project_contact.phone": REQUIRED,
      "project_contact.confirmed": "Merci de cocher cette case pour valider votre brief.",
    });
  });

  it("vérifie l'email et le téléphone du responsable", () => {
    const recipe = (d: ReturnType<typeof full>) => {
      d.project_contact.email = "jean@";
      d.project_contact.phone = "034";
    };
    expect(errorsOf("budget", recipe)).toEqual({
      "project_contact.email": "Cette adresse email ne semble pas valide.",
      "project_contact.phone": "Ce numéro semble incomplet.",
    });
  });

  it("exige la date limite seulement s'il y en a une", () => {
    expect(errorsOf("budget", (d) => void (d.timeline.has_deadline = "yes"))).toEqual({
      "timeline.deadline": "Indiquez la date limite.",
    });
  });
});

describe("validateGroup (mobile : une partie à la fois)", () => {
  it("ne renvoie que les erreurs de la partie affichée", () => {
    const data = edit(emptyBriefData(), () => {});
    expect(Object.keys(validateGroup("company", 0, data)).sort()).toEqual([
      "company.brand_name",
      "company.sector",
      "company.short_description",
    ]);
    expect(Object.keys(validateGroup("company", 1, data))).toEqual(["company.city"]);
    expect(validateGroup("company", 2, data)).toEqual({});
  });

  it("couvre les sous-chemins d'une partie", () => {
    const data = full((d) => void (d.timeline.has_deadline = "yes"));
    expect(validateGroup("budget", 1, data)).toEqual({
      "timeline.deadline": "Indiquez la date limite.",
    });
  });

  it("renvoie un objet vide pour une partie inconnue", () => {
    expect(validateGroup("company", 9, emptyBriefData())).toEqual({});
  });
});

describe("validateAll", () => {
  it("liste les étapes invalides d'un brief vide", () => {
    expect(Object.keys(validateAll(emptyBriefData()))).toEqual([
      "company",
      "business",
      "target_audience",
      "objectives",
      "contents",
      "contact",
      "budget",
    ]);
  });
});
