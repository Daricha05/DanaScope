import { describe, expect, it } from "vitest";
import { visible } from "@/lib/brief/conditions";
import type { BriefData } from "@/lib/brief/types";
import { empty } from "./helpers";

type Case = [path: string, show: (d: BriefData) => void];

/** Chaque condition de QUESTIONNAIRE.md : masqué sur un brief vide, affiché après la recette. */
const CASES: Case[] = [
  ["company.sector_other", (d) => void (d.company.sector = "Autre")],
  ["company.website_url", (d) => void (d.company.has_website = "yes")],
  ["company.logo_files", (d) => void (d.company.has_logo = "yes")],
  ["business.price_display", (d) => void (d.business.has_prices = "yes")],
  ["business.items.item_1.price", (d) => void (d.business.has_prices = "yes")],
  ["target_audience.segments_other", (d) => void (d.target_audience.segments = ["Autres"])],
  ["objectives.goal_other", (d) => void (d.objectives.goals = ["other"])],
  ["objectives.priority", (d) => void (d.objectives.goals = ["quotes"])],
  ["pages.other", (d) => void (d.pages.selected = ["other"])],
  ["features.other", (d) => void (d.features.selected = ["other"])],
  ["features.catalogue.cta", (d) => void (d.features.selected = ["catalogue"])],
  ["features.booking.method", (d) => void (d.features.selected = ["booking"])],
  ["features.quote.info_needed", (d) => void (d.features.selected = ["quote"])],
  ["features.gallery.photo_count", (d) => void (d.features.selected = ["gallery"])],
  ["features.documents.list", (d) => void (d.features.selected = ["downloads"])],
  ["features.client_area", (d) => void (d.features.selected = ["client_area"])],
  ["design.brand_guide_files", (d) => void (d.design.has_brand_guide = "yes")],
  ["design.main_style", (d) => void (d.design.styles = ["minimal", "tech"])],
  ["credibility.details.awards.text", (d) => void (d.credibility.selected = ["awards"])],
  ["credibility.details.awards", (d) => void (d.credibility.selected = ["awards"])],
  ["contact.address", (d) => void (d.contact.address_same_as_hq = false)],
  ["seo.language_other", (d) => void (d.seo.languages = ["other"])],
  ["seo.main_language", (d) => void (d.seo.languages = ["fr", "en"])],
  ["technical.domain", (d) => void (d.technical.has_domain = "yes")],
  ["technical.hosting_provider", (d) => void (d.technical.has_hosting = "yes")],
  ["technical.replace_url", (d) => void (d.technical.replace_site = "yes")],
  ["technical.email_count", (d) => void (d.technical.wants_email = "yes")],
  ["timeline.deadline", (d) => void (d.timeline.has_deadline = "yes")],
  ["timeline.deadline_reason", (d) => void (d.timeline.has_deadline = "yes")],
];

describe("visible", () => {
  it.each(CASES)("%s : masqué par défaut, affiché si la condition est remplie", (path, show) => {
    expect(visible(path, empty())).toBe(false);
    expect(visible(path, empty(show))).toBe(true);
  });

  it("garde l'adresse du site masquée si le client répond Non", () => {
    expect(
      visible(
        "company.website_url",
        empty((d) => void (d.company.has_website = "no")),
      ),
    ).toBe(false);
  });

  it("garde « Autre » secteur masqué pour un autre secteur", () => {
    expect(
      visible(
        "company.sector_other",
        empty((d) => void (d.company.sector = "Artisanat")),
      ),
    ).toBe(false);
  });

  it("n'affiche le style principal qu'à partir de 2 styles", () => {
    expect(
      visible(
        "design.main_style",
        empty((d) => void (d.design.styles = ["minimal"])),
      ),
    ).toBe(false);
  });

  it("n'affiche la langue principale qu'à partir de 2 langues", () => {
    expect(
      visible(
        "seo.main_language",
        empty((d) => void (d.seo.languages = ["fr"])),
      ),
    ).toBe(false);
  });

  it("affiche les détails de crédibilité seulement pour les éléments cochés", () => {
    const d = empty((x) => void (x.credibility.selected = ["lab"]));
    expect(visible("credibility.details.lab.files", d)).toBe(true);
    expect(visible("credibility.details.awards.files", d)).toBe(false);
  });

  it("affiche toujours un champ sans condition", () => {
    expect(visible("company.city", empty())).toBe(true);
    expect(visible("features", empty())).toBe(true);
  });

  describe("champ partagé contact.whatsapp", () => {
    it("est toujours visible à l'étape 9 et hors contexte d'étape", () => {
      expect(visible("contact.whatsapp", empty(), "contact")).toBe(true);
      expect(visible("contact.whatsapp", empty())).toBe(true);
    });

    it("n'est visible à l'étape 5 que si le bouton WhatsApp est coché", () => {
      expect(visible("contact.whatsapp", empty(), "pages")).toBe(false);
      const withButton = empty((d) => void (d.features.selected = ["whatsapp"]));
      expect(visible("contact.whatsapp", withButton, "pages")).toBe(true);
    });
  });
});
