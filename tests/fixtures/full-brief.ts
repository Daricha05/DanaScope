import { emptyBriefData } from "@/lib/brief/defaults";
import type { BriefData, BriefFileInfo } from "@/lib/brief/types";

/** Brief complet et valide sur les 12 étapes (inspiré de l'exemple de DATA_MODEL.md §4). */
export function fullBrief(): BriefData {
  const d = emptyBriefData();
  return {
    ...d,
    company: {
      ...d.company,
      legal_name: "SARL Tanà Bois",
      brand_name: "Tanà Bois",
      sector: "Artisanat",
      short_description: "Menuiserie artisanale sur mesure.",
      founded_year: "2015",
      address: "Lot II A 12",
      city: "Antananarivo",
      activity_zone: "national",
      has_website: "no",
      has_logo: "yes",
      logo_files: ["file_logo"],
    },
    business: {
      ...d.business,
      main_activity: "Fabrication de meubles sur mesure en palissandre.",
      services: "Conception, fabrication, livraison.",
      differentiators: "Bois local, garantie 5 ans.",
      has_prices: "yes",
      price_display: "from",
      items: [
        {
          id: "item_1",
          kind: "product",
          name: "Table basse",
          description: "",
          price: "450 000 Ar",
          featured: true,
          photo: "file_photo",
        },
        {
          id: "item_2",
          kind: "service",
          name: "",
          description: "",
          price: "",
          featured: false,
          photo: null,
        },
      ],
    },
    target_audience: {
      ...d.target_audience,
      customer_kind: "both",
      segments: ["Particuliers", "Entreprises"],
    },
    objectives: { goals: ["quotes", "google"], goal_other: "", priority: "quotes" },
    pages: { selected: ["home", "about", "products", "contact"], other: "" },
    features: {
      ...d.features,
      selected: ["contact_form", "whatsapp", "booking"],
      booking: { method: "request_form", services: "", availability: "Du lundi au vendredi" },
    },
    design: {
      ...d.design,
      has_brand_guide: "no",
      brand_colors: [{ hex: "#3F6212", name: "vert olive" }],
      styles: ["natural"],
      main_style: "natural",
      inspirations: [{ id: "insp_1", url: "https://exemple.com", note: "Les photos" }],
    },
    contents: {
      ...d.contents,
      has_texts: "partial",
      writer: "client_help",
      available_docs: ["photos_products"],
      files: ["file_doc"],
    },
    credibility: {
      selected: ["experience"],
      other: "",
      details: { experience: { text: "Depuis 2015", files: [] } },
    },
    contact: {
      ...d.contact,
      phone_main: "+261 20 22 000 00",
      whatsapp: "+261 34 00 000 00",
      email: "contact@tanabois.mg",
      socials: { ...d.contact.socials, facebook: "facebook.com/tanabois" },
      highlight: "whatsapp",
    },
    seo: { ...d.seo, keywords: ["menuiserie Antananarivo"], has_gbp: "no", indexed: "unknown" },
    technical: {
      ...d.technical,
      has_domain: "no",
      has_hosting: "no",
      replace_site: "no",
      wants_email: "yes",
      email_count: "3",
      management: "provider",
    },
    budget: { currency: "MGA", range: "mga_3_6", note: "" },
    timeline: { ...d.timeline, launch_date: "2027-02-01", has_deadline: "no" },
    project_contact: {
      full_name: "Jean Rakoto",
      role: "Gérant",
      email: "jean@tanabois.mg",
      phone: "+261 34 11 222 33",
      confirmed: true,
    },
  };
}

export const fullBriefFiles: BriefFileInfo[] = [
  {
    id: "file_logo",
    originalName: "logo.svg",
    mimeType: "image/svg+xml",
    sizeBytes: 18233,
    category: "logo",
    url: "https://signed.example/logo.svg",
  },
  {
    id: "file_photo",
    originalName: "table.jpg",
    mimeType: "image/jpeg",
    sizeBytes: 420000,
    category: "product_photo",
  },
  {
    id: "file_doc",
    originalName: "atelier.jpg",
    mimeType: "image/jpeg",
    sizeBytes: 800000,
    category: "photos_products",
  },
];
