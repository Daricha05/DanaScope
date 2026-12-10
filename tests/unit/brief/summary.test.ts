import { describe, expect, it } from "vitest";
import { emptyBriefData } from "@/lib/brief/defaults";
import { STEP_KEYS } from "@/lib/brief/steps";
import { summary, summaryCount } from "@/lib/brief/summary";
import type { StepKey } from "@/lib/brief/types";
import { fullBriefFiles } from "../../fixtures/full-brief";
import { full } from "./helpers";

/** Valeur d'une ligne du récapitulatif, par libellé. */
const value = (rows: { label: string; value: string }[], label: string) =>
  rows.find((r) => r.label === label)?.value;

const fullSummary = (step: StepKey, recipe?: Parameters<typeof full>[0]) =>
  summary(step, full(recipe), fullBriefFiles);

describe("summary", () => {
  it.each(STEP_KEYS)("produit des lignes pour l'étape %s (brief vide et complet)", (step) => {
    const blank = summary(step, emptyBriefData());
    const filled = fullSummary(step);
    expect(blank.length).toBeGreaterThan(0);
    expect(filled.length).toBeGreaterThan(0);
    for (const row of [...blank, ...filled]) {
      expect(row.label).not.toBe("");
      expect(row.value).toBe(row.value.trim());
    }
  });

  it("étape 1", () => {
    const rows = fullSummary("company");
    expect(value(rows, "Secteur")).toBe("Artisanat");
    expect(value(rows, "Adresse")).toBe("Lot II A 12, Antananarivo, Madagascar");
    expect(value(rows, "Zone d'activité")).toBe("Nationale");
    expect(value(rows, "Site existant")).toBe("Non");
    expect(value(rows, "Logo")).toBe("logo.svg");
    const other = fullSummary("company", (d) => {
      d.company.sector = "Autre";
      d.company.has_website = "yes";
      d.company.logo_files = [];
    });
    expect(value(other, "Secteur")).toBe("Autre");
    expect(value(other, "Site existant")).toBe("Oui");
    expect(value(other, "Logo")).toBe("Oui (fichier à envoyer)");
  });

  it("étape 2", () => {
    const rows = fullSummary("business");
    expect(value(rows, "Tarifs affichés")).toBe("Oui · Prix « à partir de »");
    expect(value(rows, "Éléments détaillés")).toBe("Table basse (450 000 Ar) ★");
    const noPrices = fullSummary("business", (d) => {
      d.business.has_prices = "no";
    });
    expect(value(noPrices, "Tarifs affichés")).toBe("Non");
    expect(value(noPrices, "Éléments détaillés")).toBe("Table basse ★");
    const noMode = fullSummary("business", (d) => void (d.business.price_display = ""));
    expect(value(noMode, "Tarifs affichés")).toBe("Oui");
  });

  it("étape 3", () => {
    const rows = fullSummary("target_audience", (d) => {
      d.target_audience.segments = ["Particuliers", "Autres"];
      d.target_audience.segments_other = "Écoles";
    });
    expect(value(rows, "Type de clientèle")).toBe("Les deux");
    expect(value(rows, "Types de clients")).toBe("Particuliers, Autres (Écoles)");
  });

  it("étape 4", () => {
    const rows = fullSummary("objectives");
    expect(value(rows, "Objectifs")).toBe(
      "Obtenir des demandes de devis, Développer ma visibilité sur Google",
    );
    expect(value(rows, "Priorité principale")).toBe("Obtenir des demandes de devis");
    const other = fullSummary("objectives", (d) => {
      d.objectives.goals = ["other"];
      d.objectives.priority = "other";
      d.objectives.goal_other = "Recruter";
    });
    expect(value(other, "Priorité principale")).toBe("Recruter");
    expect(
      value(
        fullSummary("objectives", (d) => void (d.objectives.priority = "")),
        "Priorité principale",
      ),
    ).toBe("");
  });

  it("étape 5 : une ligne par fonctionnalité qui a des précisions", () => {
    const rows = fullSummary("pages", (d) => {
      d.pages.selected = ["home", "other"];
      d.pages.other = "Carrières";
      d.features.selected = [
        "whatsapp",
        "catalogue",
        "booking",
        "quote",
        "gallery",
        "downloads",
        "client_area",
        "other",
      ];
      d.features.other = "Chat";
      d.features.catalogue = {
        product_count: "50",
        categories: "Tables",
        show_prices: "yes",
        cta: "quote",
      };
      d.features.quote.info_needed = "Dimensions";
      d.features.gallery.photo_count = "30";
      d.features.documents.list = "Catalogue";
      d.features.client_area.needs = "Suivi";
    });
    expect(value(rows, "Pages")).toBe("Accueil, Carrières");
    expect(value(rows, "Fonctionnalités")).toContain("Chat");
    expect(value(rows, "Numéro WhatsApp")).toBe("+261 34 00 000 00");
    expect(value(rows, "Catalogue")).toBe(
      "50 produits, Tables, prix : oui, Bouton « Demander un devis »",
    );
    expect(value(rows, "Rendez-vous")).toBe(
      "Formulaire de demande, confirmation manuelle, Du lundi au vendredi",
    );
    expect(value(rows, "Infos pour devis")).toBe("Dimensions");
    expect(value(rows, "Galerie")).toBe("30 photos environ");
    expect(value(rows, "Documents téléchargeables")).toBe("Catalogue");
    expect(value(rows, "Espace client")).toBe("Suivi");
    const noGallery = fullSummary("pages", (d) => void (d.features.selected = ["gallery"]));
    expect(value(noGallery, "Galerie")).toBe("");
    expect(value(noGallery, "Numéro WhatsApp")).toBeUndefined();
  });

  it("étape 6", () => {
    const rows = fullSummary("design", (d) => {
      d.design.has_brand_guide = "yes";
      d.design.brand_guide_files = ["file_doc"];
    });
    expect(value(rows, "Logo")).toBe("Oui");
    expect(value(rows, "Charte graphique")).toBe("atelier.jpg");
    expect(value(rows, "Couleurs de l'entreprise")).toBe("vert olive #3F6212");
    expect(value(rows, "Style principal")).toBe("Naturel et écologique");
    expect(value(rows, "Inspirations")).toBe("https://exemple.com");
    const noFiles = fullSummary("design", (d) => void (d.design.has_brand_guide = "yes"));
    expect(value(noFiles, "Charte graphique")).toBe("Oui");
    expect(value(fullSummary("design"), "Charte graphique")).toBe("Non");
  });

  it("étape 7", () => {
    const rows = fullSummary("contents");
    expect(value(rows, "Textes disponibles")).toBe("En partie");
    expect(value(rows, "Fichiers importés")).toBe("1 fichier(s) : atelier.jpg");
    expect(
      value(
        fullSummary("contents", (d) => void (d.contents.files = [])),
        "Fichiers importés",
      ),
    ).toBe("");
  });

  it("étape 8", () => {
    expect(fullSummary("credibility")).toEqual([
      { label: "Années d'expérience", value: "Depuis 2015" },
    ]);
    const noDetail = fullSummary("credibility", (d) => {
      d.credibility.selected = ["awards"];
      d.credibility.details = {};
    });
    expect(noDetail).toEqual([{ label: "Récompenses", value: "Sélectionné" }]);
    expect(summary("credibility", emptyBriefData())).toEqual([
      { label: "Éléments de confiance", value: "" },
    ]);
  });

  it("étape 9", () => {
    const rows = fullSummary(
      "contact",
      (d) => void (d.contact.hours_note = "Fermé les jours fériés"),
    );
    expect(value(rows, "Horaires")).toBe(
      "Lun. 08:00–17:00 · Mar. 08:00–17:00 · Mer. 08:00–17:00 · Jeu. 08:00–17:00 · Ven. 08:00–17:00 (Fermé les jours fériés)",
    );
    expect(value(rows, "Réseaux sociaux")).toBe("facebook : facebook.com/tanabois");
    expect(value(rows, "Contact mis en avant")).toBe("WhatsApp");
    const closed = fullSummary("contact", (d) => {
      d.contact.hours = d.contact.hours.map((h) => ({ ...h, open: false }));
      d.contact.address_same_as_hq = false;
      d.contact.address = "Boutique";
    });
    expect(value(closed, "Horaires")).toBe("Aucun jour ouvert indiqué");
    expect(value(closed, "Adresse")).toBe("Boutique");
  });

  it("étape 10", () => {
    const rows = fullSummary("seo", (d) => {
      d.seo.languages = ["fr", "other"];
      d.seo.language_other = "Chinois";
    });
    expect(value(rows, "Langues")).toBe("Français, Chinois");
    expect(value(rows, "Mots-clés")).toBe("menuiserie Antananarivo");
    expect(value(rows, "Déjà référencé")).toBe("Je ne sais pas");
  });

  it("étape 11", () => {
    const rows = fullSummary("technical", (d) => {
      d.technical.has_domain = "yes";
      d.technical.has_hosting = "yes";
      d.technical.hosting_provider = "OVH";
      d.technical.replace_site = "yes";
      d.company.website_url = "https://ancien.mg";
    });
    expect(value(rows, "Nom de domaine")).toBe("Oui");
    expect(value(rows, "Hébergement")).toBe("OVH");
    expect(value(rows, "Site à remplacer")).toBe("https://ancien.mg");
    expect(value(rows, "Email professionnel")).toBe("Oui · 3");
    const no = fullSummary("technical", (d) => {
      d.technical.wants_email = "no";
      d.technical.replace_site = "yes";
      d.company.website_url = "";
    });
    expect(value(no, "Email professionnel")).toBe("Non");
    expect(value(no, "Site à remplacer")).toBe("Oui");
    const noCount = fullSummary("technical", (d) => void (d.technical.email_count = ""));
    expect(value(noCount, "Email professionnel")).toBe("Oui");
  });

  it("étape 12", () => {
    const rows = fullSummary("budget", (d) => {
      d.timeline.has_deadline = "yes";
      d.timeline.deadline = "2027-01-15";
      d.timeline.deadline_reason = "Salon";
    });
    expect(value(rows, "Budget")).toBe("3 000 000 – 6 000 000 Ar");
    expect(value(rows, "Lancement souhaité")).toBe("01/02/2027");
    expect(value(rows, "Date limite")).toBe("15/01/2027, Salon");
    expect(value(rows, "Responsable")).toBe("Jean Rakoto, Gérant");
    expect(value(rows, "Exactitude confirmée")).toBe("Oui");
    const blank = summary("budget", emptyBriefData());
    expect(value(blank, "Lancement souhaité")).toBe("");
    expect(value(blank, "Exactitude confirmée")).toBe("Non");
  });
});

describe("summaryCount", () => {
  it("compte les lignes renseignées", () => {
    expect(
      summaryCount([
        { label: "A", value: "x" },
        { label: "B", value: "" },
      ]),
    ).toEqual({ answered: 1, total: 2 });
  });
});
