import { emptyBriefData } from "@/lib/brief/defaults";
import { normalize } from "@/lib/brief/normalize";
import { validateAll } from "@/lib/brief/schema";
import type { BriefData, FieldErrors } from "@/lib/brief/types";
import type { UploadedFile } from "@/stores/briefStore";

/** Données de démonstration de /dev/fields (aucun lien avec un vrai brief). */

export type DemoState = "empty" | "filled" | "errors" | "disabled";

export const DEMO_STATES: { key: DemoState; label: string }[] = [
  { key: "empty", label: "Vide" },
  { key: "filled", label: "Rempli" },
  { key: "errors", label: "Erreurs" },
  { key: "disabled", label: "Désactivé" },
];

/** Chemins affichés dans la galerie (pour montrer un message d'erreur sous chacun). */
export const DEMO_PATHS = [
  "company.legal_name",
  "company.city",
  "contact.email",
  "company.short_description",
  "company.sector",
  "company.activity_zone",
  "contents.writer",
  "company.has_website",
  "technical.has_domain",
  "features.selected",
  "objectives.goals",
  "project_contact.confirmed",
  "design.brand_colors",
  "seo.keywords",
  "contact.hours",
  "design.inspirations",
  "company.logo_files",
  "contents.files",
] as const;

const LOGO_PREVIEW =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="8" fill="#3F6212"/><text x="20" y="26" font-size="16" text-anchor="middle" fill="#fff" font-family="sans-serif">TB</text></svg>',
  );

export const DEMO_FILES: Record<string, UploadedFile> = {
  demo_logo: {
    id: "demo_logo",
    name: "logo-tana-bois.svg",
    size: 18233,
    mimeType: "image/svg+xml",
    category: "logo",
    previewUrl: LOGO_PREVIEW,
  },
  demo_doc: {
    id: "demo_doc",
    name: "brochure-commerciale-2026-version-finale-avec-tarifs.pdf",
    size: 2_400_000,
    mimeType: "application/pdf",
    category: "brochure",
  },
};

export function filledData(): BriefData {
  const d = emptyBriefData();
  return normalize({
    ...d,
    company: {
      ...d.company,
      legal_name: "SARL Tanà Bois",
      city: "Antananarivo",
      short_description:
        "Menuiserie artisanale qui fabrique des meubles sur mesure en palissandre.",
      sector: "Autre",
      sector_other: "Ébénisterie",
      activity_zone: "national",
      has_website: "yes",
      website_url: "https://www.tanabois.mg",
      has_logo: "yes",
      logo_files: ["demo_logo"],
    },
    business: {
      ...d.business,
      has_prices: "yes",
      items: [
        {
          id: "item_demo",
          kind: "product",
          name: "Table basse",
          description: "Palissandre massif, 120 × 60 cm.",
          price: "450 000 Ar",
          featured: true,
          photo: null,
        },
      ],
    },
    contents: { ...d.contents, writer: "client_help", files: ["demo_doc"] },
    technical: { ...d.technical, has_domain: "yes", domain: "tanabois.mg" },
    features: { ...d.features, selected: ["whatsapp", "booking", "multilingual"] },
    objectives: { ...d.objectives, goals: ["quotes", "google"], priority: "quotes" },
    contact: {
      ...d.contact,
      email: "contact@tanabois.mg",
      address_same_as_hq: false,
      address: "Analakely",
    },
    design: {
      ...d.design,
      brand_colors: [
        { hex: "#3F6212", name: "Vert olive" },
        { hex: "#D9E7C5", name: "" },
      ],
      inspirations: [{ id: "insp_demo", url: "https://exemple.com", note: "Les grandes photos" }],
    },
    seo: { ...d.seo, keywords: ["menuiserie Antananarivo", "meubles sur mesure"] },
    project_contact: { ...d.project_contact, confirmed: true },
  });
}

/** Erreurs réelles des schémas + un message d'exemple sous chaque champ de la galerie. */
export function demoErrors(): { data: BriefData; errors: FieldErrors } {
  const data = normalize({
    ...emptyBriefData(),
    company: { ...emptyBriefData().company, has_website: "yes", website_url: "pas une adresse" },
    contact: { ...emptyBriefData().contact, email: "contact@" },
    technical: { ...emptyBriefData().technical, has_domain: "yes" },
  });
  const real = Object.assign({}, ...Object.values(validateAll(data))) as FieldErrors;
  const errors: FieldErrors = {};
  for (const path of DEMO_PATHS) {
    errors[path] = real[path] ?? "Exemple de message d'erreur : il indique quoi faire.";
  }
  return { data, errors: { ...real, ...errors } };
}
