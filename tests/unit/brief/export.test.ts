import { describe, expect, it } from "vitest";
import { emptyBriefData } from "@/lib/brief/defaults";
import {
  buildExport,
  EXPORT_KEYS,
  exportFileName,
  type ExportBriefInput,
} from "@/lib/brief/export";
import type { BriefData } from "@/lib/brief/types";
import { fullBriefFiles } from "../../fixtures/full-brief";
import { empty, full } from "./helpers";

const NOW = new Date("2026-12-10T09:00:00.000Z");

const brief = (data: BriefData, overrides: Partial<ExportBriefInput> = {}): ExportBriefInput => ({
  reference: "BS-20261210-7K3Q",
  status: "SUBMITTED",
  data,
  createdAt: "2026-12-10T08:12:00.000Z",
  updatedAt: new Date("2026-12-10T08:41:00.000Z"),
  submittedAt: "2026-12-10T08:41:00.000Z",
  ...overrides,
});

const exportOf = (data: BriefData) => buildExport(brief(data), fullBriefFiles, { now: NOW });

describe("buildExport — brief vide", () => {
  const out = buildExport(brief(emptyBriefData(), { status: "DRAFT", submittedAt: null }), [], {
    now: NOW,
  });

  it("respecte l'ordre des clés de premier niveau", () => {
    expect(Object.keys(out)).toEqual([...EXPORT_KEYS]);
  });

  it("met null à la place des chaînes vides et des choix vides", () => {
    expect(out.company.legal_name).toBeNull();
    expect(out.company.sector).toBeNull();
    expect(out.company.founded_year).toBeNull();
    expect(out.company.activity_zone).toBeNull();
    expect(out.company.existing_website).toEqual({ has_website: null, url: null });
    expect(out.company.logo).toEqual({ available: null, files: [] });
    expect(out.objectives).toEqual({ goals: [], main_priority: null });
    expect(out.contact.highlighted_contact).toBeNull();
    expect(out.budget).toEqual({ currency: "MGA", range: null, note: null });
    expect(out.submitted_at).toBeNull();
  });

  it("garde les valeurs par défaut", () => {
    expect(out.company.country).toBe("Madagascar");
    expect(out.pages).toEqual({
      selected: [
        { code: "home", label: "Accueil" },
        { code: "contact", label: "Contact" },
      ],
      count: 2,
    });
    expect(out.seo.main_language).toEqual({ code: "fr", label: "Français" });
    expect(out.contact.address).toBe("Madagascar");
    expect(out.contact.opening_hours[0]).toEqual({
      day: "Lundi",
      open: true,
      from: "08:00",
      to: "17:00",
    });
    expect(out.contact.opening_hours[6]).toEqual({
      day: "Dimanche",
      open: false,
      from: null,
      to: null,
    });
  });

  it("met null aux sous-blocs de fonctionnalités non cochées", () => {
    expect(out.features).toEqual({
      selected: [],
      whatsapp_number: null,
      catalogue: null,
      booking: null,
      quote_request: null,
      gallery: null,
      downloadable_documents: null,
      client_area: null,
    });
  });

  it("remplit les métadonnées", () => {
    expect(out.project_status).toBe("DRAFT");
    expect(out.meta).toEqual({
      tool: "BriefSite",
      schema_version: 1,
      exported_at: NOW.toISOString(),
      file_urls_expire_at: null,
    });
  });
});

describe("buildExport — brief complet", () => {
  const out = exportOf(full());

  it("respecte l'ordre des clés de premier niveau", () => {
    expect(Object.keys(out)).toEqual([...EXPORT_KEYS]);
  });

  it("exporte l'entreprise", () => {
    expect(out.reference).toBe("BS-20261210-7K3Q");
    expect(out.company).toMatchObject({
      legal_name: "SARL Tanà Bois",
      sector: "Artisanat",
      founded_year: 2015,
      activity_zone: { code: "national", label: "Nationale" },
      existing_website: { has_website: false, url: null },
    });
    expect(out.company.logo).toEqual({
      available: true,
      files: [
        {
          id: "file_logo",
          name: "logo.svg",
          size_bytes: 18233,
          mime_type: "image/svg+xml",
          category: "logo",
          url: "https://signed.example/logo.svg",
        },
      ],
    });
  });

  it("ignore les éléments vides et résout la photo", () => {
    expect(out.business.pricing).toEqual({
      display_prices: true,
      mode: { code: "from", label: "Prix « à partir de »" },
    });
    expect(out.business.items).toEqual([
      {
        type: "product",
        name: "Table basse",
        description: null,
        price: "450 000 Ar",
        featured: true,
        photo: expect.objectContaining({ id: "file_photo", name: "table.jpg", url: null }),
      },
    ]);
  });

  it("transforme les options en { code, label }", () => {
    expect(out.target_audience.customer_type).toEqual({ code: "both", label: "Les deux" });
    expect(out.objectives.main_priority).toEqual({
      code: "quotes",
      label: "Obtenir des demandes de devis",
    });
    expect(out.features.selected).toEqual([
      { code: "contact_form", label: "Formulaire de contact", specific_development: false },
      { code: "whatsapp", label: "Bouton WhatsApp", specific_development: false },
      { code: "booking", label: "Prise de rendez-vous", specific_development: true },
    ]);
    expect(out.features.booking).toEqual({
      method: { code: "request_form", label: "Formulaire de demande, confirmation manuelle" },
      appointment_types: null,
      availability: "Du lundi au vendredi",
    });
    expect(out.features.whatsapp_number).toBe("+261 34 00 000 00");
    expect(out.budget.range).toEqual({ code: "mga_3_6", label: "3 000 000 – 6 000 000 Ar" });
    expect(out.contact.highlighted_contact).toEqual({ code: "whatsapp", label: "WhatsApp" });
  });

  it("exporte design, contenus et crédibilité", () => {
    expect(out.design).toMatchObject({
      has_logo: true,
      has_brand_guide: false,
      colors: {
        brand: [{ hex: "#3F6212", name: "vert olive" }],
        wanted: [],
        avoid: [],
        note: null,
      },
      styles: [{ code: "natural", label: "Naturel et écologique" }],
      main_style: { code: "natural", label: "Naturel et écologique" },
      inspirations: [{ url: "https://exemple.com", note: "Les photos" }],
    });
    expect(out.contents.files).toEqual([
      expect.objectContaining({ id: "file_doc", category_label: "Photos des produits" }),
    ]);
    expect(out.credibility).toEqual([
      { code: "experience", label: "Années d'expérience", details: "Depuis 2015", proof_files: [] },
    ]);
  });

  it("exporte contact, SEO, technique, calendrier et responsable", () => {
    expect(out.contact.address).toBe("Lot II A 12, Antananarivo, Madagascar");
    expect(out.contact.social.facebook).toBe("facebook.com/tanabois");
    expect(out.contact.social.instagram).toBeNull();
    expect(out.seo).toMatchObject({
      keywords: ["menuiserie Antananarivo"],
      google_business_profile: "Non",
      already_indexed: "Je ne sais pas",
    });
    expect(out.technical).toEqual({
      domain: { owned: "Non", name: null },
      hosting: { owned: "Non", provider: null },
      replace_existing_site: { value: false, url: null },
      professional_email: { wanted: "Oui", count: "3" },
      post_launch_management: {
        code: "provider",
        label: "Nous souhaitons confier les modifications au prestataire",
      },
    });
    expect(out.timeline).toEqual({
      desired_launch_date: "2027-02-01",
      has_deadline: false,
      deadline: null,
      deadline_reason: null,
      additional_info: null,
    });
    expect(out.project_contact.accuracy_confirmed).toBe(true);
    expect(out.created_at).toBe("2026-12-10T08:12:00.000Z");
    expect(out.updated_at).toBe("2026-12-10T08:41:00.000Z");
  });

  it("indique l'expiration des URLs signées si fournie", () => {
    const expires = new Date("2026-12-17T09:00:00.000Z");
    const withUrls = buildExport(brief(full()), fullBriefFiles, {
      now: NOW,
      fileUrlsExpireAt: expires,
    });
    expect(withUrls.meta.file_urls_expire_at).toBe(expires.toISOString());
  });

  it("produit un JSON sérialisable", () => {
    expect(JSON.parse(JSON.stringify(out))).toEqual(out);
  });
});

describe("buildExport — conditions (champs masqués → null)", () => {
  it("masque l'URL du site si le client n'a pas de site, même remplie", () => {
    const out = exportOf(full((d) => void (d.company.website_url = "https://old.mg")));
    expect(out.company.existing_website.url).toBeNull();
    const shown = exportOf(
      full((d) => {
        d.company.has_website = "yes";
        d.company.website_url = " https://old.mg ";
      }),
    );
    expect(shown.company.existing_website.url).toBe("https://old.mg");
  });

  it("ignore les fichiers de logo si le client n'a pas de logo", () => {
    expect(exportOf(full((d) => void (d.company.has_logo = "no"))).company.logo.files).toEqual([]);
  });

  it("ignore les fichiers inconnus", () => {
    const out = exportOf(full((d) => void (d.company.logo_files = ["file_logo", "missing"])));
    expect(out.company.logo.files.map((f) => f.id)).toEqual(["file_logo"]);
  });

  it("masque le mode et les prix si le client n'affiche pas ses tarifs", () => {
    const out = exportOf(full((d) => void (d.business.has_prices = "no")));
    expect(out.business.pricing).toEqual({ display_prices: false, mode: null });
    expect(out.business.items[0]?.price).toBeNull();
  });

  it("remplace « Autre » par la précision saisie", () => {
    const out = exportOf(
      full((d) => {
        d.company.sector = "Autre";
        d.company.sector_other = "Pêche";
        d.target_audience.segments = ["Autres"];
        d.target_audience.segments_other = "Écoles";
        d.objectives.goals = ["other"];
        d.objectives.goal_other = "Recruter";
        d.objectives.priority = "other";
        d.pages.selected = ["other"];
        d.pages.other = "Carrières";
        d.features.selected = ["other"];
        d.features.other = "Chat";
        d.seo.languages = ["other"];
        d.seo.language_other = "Chinois";
      }),
    );
    expect(out.company.sector).toBe("Pêche");
    expect(out.target_audience.segments).toEqual(["Autres : Écoles"]);
    expect(out.objectives.goals).toEqual([{ code: "other", label: "Recruter" }]);
    expect(out.objectives.main_priority).toEqual({ code: "other", label: "Recruter" });
    expect(out.pages.selected).toEqual([{ code: "other", label: "Carrières" }]);
    expect(out.features.selected).toEqual([
      { code: "other", label: "Chat", specific_development: false },
    ]);
    expect(out.seo.languages).toEqual([{ code: "other", label: "Chinois" }]);
  });

  it("garde « Autre » quand la précision est vide", () => {
    const out = exportOf(
      full((d) => {
        d.company.sector = "Autre";
        d.objectives.goals = ["other"];
        d.objectives.priority = "other";
        d.seo.languages = ["other"];
        d.target_audience.segments = ["Autres"];
      }),
    );
    expect(out.company.sector).toBe("Autre");
    expect(out.objectives.main_priority).toEqual({ code: "other", label: "Autre" });
    expect(out.seo.languages).toEqual([{ code: "other", label: "Autres" }]);
    expect(out.target_audience.segments).toEqual(["Autres"]);
  });

  it("exporte chaque sous-bloc de fonctionnalité coché", () => {
    const out = exportOf(
      full((d) => {
        d.features.selected = ["catalogue", "quote", "gallery", "downloads", "client_area"];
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
      }),
    );
    expect(out.features).toMatchObject({
      whatsapp_number: null,
      booking: null,
      catalogue: {
        approx_products: "50",
        categories: "Tables",
        show_prices: true,
        call_to_action: { code: "quote", label: "Bouton « Demander un devis »" },
      },
      quote_request: { information_needed: "Dimensions" },
      gallery: { approx_photos: "30" },
      downloadable_documents: "Catalogue",
      client_area: { needs: "Suivi" },
    });
  });

  it("exporte l'adresse saisie quand elle diffère du siège", () => {
    const out = exportOf(
      full((d) => {
        d.contact.address_same_as_hq = false;
        d.contact.address = "Boutique Analakely";
      }),
    );
    expect(out.contact.address).toBe("Boutique Analakely");
  });

  it("masque les champs techniques selon les réponses", () => {
    const out = exportOf(
      full((d) => {
        d.technical.has_domain = "yes";
        d.technical.domain = "tanabois.mg";
        d.technical.has_hosting = "yes";
        d.technical.hosting_provider = "OVH";
        d.technical.replace_site = "yes";
        d.company.website_url = "https://ancien.mg";
        d.technical.wants_email = "no";
      }),
    );
    expect(out.technical.domain).toEqual({ owned: "Oui", name: "tanabois.mg" });
    expect(out.technical.hosting).toEqual({ owned: "Oui", provider: "OVH" });
    expect(out.technical.replace_existing_site).toEqual({ value: true, url: "https://ancien.mg" });
    expect(out.technical.professional_email).toEqual({ wanted: "Non", count: null });
  });

  it("exporte la date limite seulement s'il y en a une", () => {
    const out = exportOf(
      full((d) => {
        d.timeline.has_deadline = "yes";
        d.timeline.deadline = "2027-01-15";
        d.timeline.deadline_reason = "Salon";
      }),
    );
    expect(out.timeline).toMatchObject({
      has_deadline: true,
      deadline: "2027-01-15",
      deadline_reason: "Salon",
    });
    const hidden = exportOf(full((d) => void (d.timeline.deadline = "2027-01-15")));
    expect(hidden.timeline.deadline).toBeNull();
  });

  it("exporte la charte graphique seulement si le client en a une", () => {
    const out = exportOf(
      full((d) => {
        d.design.has_brand_guide = "yes";
        d.design.brand_guide_files = ["file_doc"];
      }),
    );
    expect(out.design.brand_guide_files.map((f) => f.id)).toEqual(["file_doc"]);
    const hidden = exportOf(full((d) => void (d.design.brand_guide_files = ["file_doc"])));
    expect(hidden.design.brand_guide_files).toEqual([]);
  });

  it("garde une année de création non numérique telle quelle", () => {
    expect(
      exportOf(full((d) => void (d.company.founded_year = "vers 1990"))).company.founded_year,
    ).toBe("vers 1990");
  });

  it("gère un élément de crédibilité coché sans détail", () => {
    const out = exportOf(
      full((d) => {
        d.credibility.selected = ["awards"];
        d.credibility.details = {};
      }),
    );
    expect(out.credibility).toEqual([
      { code: "awards", label: "Récompenses", details: null, proof_files: [] },
    ]);
  });

  it("ignore un code de tranche d'une autre devise", () => {
    expect(exportOf(full((d) => void (d.budget.currency = "EUR"))).budget.range).toBeNull();
  });

  it("utilise la date du jour par défaut", () => {
    const before = Date.now();
    const out = buildExport(brief(empty()), []);
    expect(Date.parse(out.meta.exported_at)).toBeGreaterThanOrEqual(before);
  });
});

describe("exportFileName", () => {
  it("brief-<entreprise>-<référence>.json, sans accents ni espaces", () => {
    const data = empty((d) => {
      d.company.brand_name = "Tanà Bois & Fils !";
    });
    expect(exportFileName("BS-20261210-7K3Q", data)).toBe(
      "brief-tana-bois-fils-BS-20261210-7K3Q.json",
    );
  });

  it("nom officiel à défaut, référence seule sans nom", () => {
    const legal = empty((d) => {
      d.company.legal_name = "SARL Énergie";
    });
    expect(exportFileName("BS-1", legal)).toBe("brief-sarl-energie-BS-1.json");
    expect(exportFileName("BS-1", empty())).toBe("brief-BS-1.json");
  });
});
