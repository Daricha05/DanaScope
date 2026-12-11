import { visible } from "./conditions";
import {
  BOOKING_METHODS,
  BUDGETS,
  CATALOGUE_CTA,
  CREDIBILITY,
  CUSTOMER_KIND,
  DOC_TYPES,
  FEATURES,
  GOALS,
  HAS_TEXTS,
  HIGHLIGHT,
  isSpecificDevelopment,
  labelOf,
  LANGUAGES,
  MANAGEMENT,
  type Option,
  PAGES,
  PRICE_DISPLAY,
  STYLES,
  WRITERS,
  YES_NO_UNKNOWN,
  ZONES,
} from "./options";
import type { BriefData, BriefFileInfo, BriefStatus } from "./types";

/**
 * Export JSON auto-descriptif d'un brief (docs/DATA_MODEL.md §4).
 * - chaque code d'option devient `{ code, label }` ;
 * - les champs masqués par une condition (conditions.ts) et les chaînes vides valent `null` ;
 * - les fichiers sont résolus en métadonnées (avec l'URL signée fournie par l'appelant).
 */

export interface ExportBriefInput {
  reference: string;
  status: BriefStatus;
  data: BriefData;
  createdAt: Date | string;
  updatedAt: Date | string;
  submittedAt: Date | string | null;
}

export interface ExportOptions {
  /** Date de l'export (par défaut : maintenant). */
  now?: Date;
  /** Expiration des URLs signées des fichiers, si l'appelant en a généré. */
  fileUrlsExpireAt?: Date | null;
}

export interface CodeLabel {
  code: string;
  label: string;
}

export interface ExportedFile {
  id: string;
  name: string;
  size_bytes: number;
  mime_type: string;
  category: string;
  url: string | null;
}

/** Chaîne nettoyée, ou null si vide. */
const str = (value: string): string | null => value.trim() || null;
const bool = (code: string): boolean | null =>
  code === "yes" ? true : code === "no" ? false : null;
const yesNoLabel = (code: string): string | null => labelOf(YES_NO_UNKNOWN, code) || null;
const iso = (value: Date | string | null): string | null =>
  value === null ? null : new Date(value).toISOString();

function option(options: readonly Option[], code: string): CodeLabel | null {
  const label = labelOf(options, code);
  return code && label ? { code, label } : null;
}

function options(list: readonly Option[], codes: readonly string[]): CodeLabel[] {
  return codes.flatMap((code) => option(list, code) ?? []);
}

/** Remplace le libellé de l'option « other » par la précision saisie. */
function withOther(items: CodeLabel[], other: string, fallback: string): CodeLabel[] {
  return items.map((i) => (i.code === "other" ? { ...i, label: other.trim() || fallback } : i));
}

export function buildExport(
  brief: ExportBriefInput,
  files: readonly BriefFileInfo[],
  { now = new Date(), fileUrlsExpireAt = null }: ExportOptions = {},
) {
  const d = brief.data;
  const show = (path: string) => visible(path, d);
  const ifShown = <T>(path: string, value: () => T): T | null => (show(path) ? value() : null);

  const byId = new Map(files.map((f) => [f.id, f]));
  const file = (id: string): ExportedFile | null => {
    const f = byId.get(id);
    return f
      ? {
          id: f.id,
          name: f.originalName,
          size_bytes: f.sizeBytes,
          mime_type: f.mimeType,
          category: f.category,
          url: f.url ?? null,
        }
      : null;
  };
  const fileList = (ids: readonly string[]) => ids.flatMap((id) => file(id) ?? []);
  const hasFeature = (code: string) => (d.features.selected as readonly string[]).includes(code);

  const { company: c, business: b, target_audience: t, features: f, design: g } = d;
  const { contents: ct, contact: co, seo: s, technical: tc, timeline: tl } = d;

  const goalOther = (list: CodeLabel[]) => withOther(list, d.objectives.goal_other, "Autre");
  const foundedYear = c.founded_year.trim();

  return {
    reference: brief.reference,
    company: {
      legal_name: str(c.legal_name),
      brand_name: str(c.brand_name),
      sector: c.sector === "Autre" ? (str(c.sector_other) ?? "Autre") : str(c.sector),
      short_description: str(c.short_description),
      founded_year: foundedYear
        ? /^\d+$/.test(foundedYear)
          ? Number(foundedYear)
          : foundedYear
        : null,
      address: str(c.address),
      city: str(c.city),
      country: str(c.country),
      activity_zone: option(ZONES, c.activity_zone),
      existing_website: {
        has_website: bool(c.has_website),
        url: ifShown("company.website_url", () => str(c.website_url)),
      },
      logo: {
        available: bool(c.has_logo),
        files: show("company.logo_files") ? fileList(c.logo_files) : [],
      },
    },
    business: {
      main_activity: str(b.main_activity),
      products: str(b.products),
      services: str(b.services),
      key_offers: str(b.key_offers),
      differentiators: str(b.differentiators),
      pricing: {
        display_prices: bool(b.has_prices),
        mode: ifShown("business.price_display", () => option(PRICE_DISPLAY, b.price_display)),
      },
      items: b.items
        .filter((i) => i.name.trim() || i.description.trim() || i.photo)
        .map((i) => ({
          type: i.kind,
          name: str(i.name),
          description: str(i.description),
          price: ifShown(`business.items.${i.id}.price`, () => str(i.price)),
          featured: i.featured,
          photo: i.photo ? file(i.photo) : null,
        })),
    },
    target_audience: {
      customer_type: option(CUSTOMER_KIND, t.customer_kind),
      segments: t.segments.map((seg) =>
        seg === "Autres" && t.segments_other.trim() ? `Autres : ${t.segments_other.trim()}` : seg,
      ),
      current_customers: str(t.who),
      desired_audience: str(t.target),
      ideal_customer: str(t.ideal_profile),
      regions: str(t.regions),
      needs: str(t.needs),
    },
    objectives: {
      goals: goalOther(options(GOALS, d.objectives.goals)),
      main_priority: goalOther(options(GOALS, [d.objectives.priority]))[0] ?? null,
    },
    pages: {
      selected: withOther(options(PAGES, d.pages.selected), d.pages.other, "Autre"),
      count: d.pages.selected.length,
    },
    features: {
      selected: withOther(options(FEATURES, f.selected), f.other, "Autre").map((o) => ({
        ...o,
        specific_development: isSpecificDevelopment(o.code),
      })),
      whatsapp_number: hasFeature("whatsapp") ? str(co.whatsapp) : null,
      catalogue: ifShown("features.catalogue", () => ({
        approx_products: str(f.catalogue.product_count),
        categories: str(f.catalogue.categories),
        show_prices: bool(f.catalogue.show_prices),
        call_to_action: option(CATALOGUE_CTA, f.catalogue.cta),
      })),
      booking: ifShown("features.booking", () => ({
        method: option(BOOKING_METHODS, f.booking.method),
        appointment_types: str(f.booking.services),
        availability: str(f.booking.availability),
      })),
      quote_request: ifShown("features.quote", () => ({
        information_needed: str(f.quote.info_needed),
      })),
      gallery: ifShown("features.gallery", () => ({ approx_photos: str(f.gallery.photo_count) })),
      downloadable_documents: ifShown("features.documents", () => str(f.documents.list)),
      client_area: ifShown("features.client_area", () => ({ needs: str(f.client_area.needs) })),
    },
    design: {
      has_logo: bool(c.has_logo),
      has_brand_guide: bool(g.has_brand_guide),
      brand_guide_files: show("design.brand_guide_files") ? fileList(g.brand_guide_files) : [],
      colors: {
        brand: g.brand_colors,
        wanted: g.wanted_colors,
        avoid: g.avoided_colors,
        note: str(g.colors_note),
      },
      styles: options(STYLES, g.styles),
      main_style: option(STYLES, g.main_style),
      inspirations: g.inspirations
        .filter((i) => i.url.trim() || i.note.trim())
        .map((i) => ({ url: str(i.url), note: str(i.note) })),
      inspiration_likes: str(g.inspiration_likes),
    },
    contents: {
      texts_available: option(HAS_TEXTS, ct.has_texts),
      copywriting: option(WRITERS, ct.writer),
      documents_available: options(DOC_TYPES, ct.available_docs),
      files: fileList(ct.files).map((x) => ({
        ...x,
        category_label: labelOf(DOC_TYPES, x.category) || null,
      })),
      notes: str(ct.notes),
    },
    credibility: d.credibility.selected.map((code) => ({
      code,
      label: labelOf(CREDIBILITY, code),
      details: str(d.credibility.details[code]?.text ?? ""),
      proof_files: fileList(d.credibility.details[code]?.files ?? []),
    })),
    contact: {
      phone_main: str(co.phone_main),
      phone_secondary: str(co.phone_secondary),
      whatsapp: str(co.whatsapp),
      email: str(co.email),
      address: show("contact.address")
        ? str(co.address)
        : str(
            [c.address, c.city, c.country]
              .map((x) => x.trim())
              .filter(Boolean)
              .join(", "),
          ),
      opening_hours: co.hours.map((h) => ({
        day: h.day,
        open: h.open,
        from: h.open ? h.from : null,
        to: h.open ? h.to : null,
      })),
      opening_hours_note: str(co.hours_note),
      social: {
        facebook: str(co.socials.facebook),
        instagram: str(co.socials.instagram),
        linkedin: str(co.socials.linkedin),
        tiktok: str(co.socials.tiktok),
        youtube: str(co.socials.youtube),
        other: str(co.socials.other),
      },
      highlighted_contact: option(HIGHLIGHT, co.highlight),
    },
    seo: {
      languages: withOther(options(LANGUAGES, s.languages), s.language_other, "Autres"),
      main_language: option(LANGUAGES, s.main_language),
      keywords: [...s.keywords],
      target_locations: str(s.regions),
      google_business_profile: yesNoLabel(s.has_gbp),
      already_indexed: yesNoLabel(s.indexed),
    },
    technical: {
      domain: {
        owned: yesNoLabel(tc.has_domain),
        name: ifShown("technical.domain", () => str(tc.domain)),
      },
      hosting: {
        owned: yesNoLabel(tc.has_hosting),
        provider: ifShown("technical.hosting_provider", () => str(tc.hosting_provider)),
      },
      replace_existing_site: {
        value: bool(tc.replace_site),
        url: ifShown("technical.replace_url", () => str(tc.replace_url) ?? str(c.website_url)),
      },
      professional_email: {
        wanted: yesNoLabel(tc.wants_email),
        count: ifShown("technical.email_count", () => str(tc.email_count)),
      },
      post_launch_management: option(MANAGEMENT, tc.management),
    },
    budget: {
      currency: d.budget.currency,
      range: option(BUDGETS[d.budget.currency], d.budget.range),
      note: str(d.budget.note),
    },
    timeline: {
      desired_launch_date: str(tl.launch_date),
      has_deadline: bool(tl.has_deadline),
      deadline: ifShown("timeline.deadline", () => str(tl.deadline)),
      deadline_reason: ifShown("timeline.deadline_reason", () => str(tl.deadline_reason)),
      additional_info: str(tl.additional_info),
    },
    project_contact: {
      full_name: str(d.project_contact.full_name),
      role: str(d.project_contact.role),
      email: str(d.project_contact.email),
      phone: str(d.project_contact.phone),
      accuracy_confirmed: d.project_contact.confirmed,
    },
    project_status: brief.status,
    created_at: iso(brief.createdAt),
    updated_at: iso(brief.updatedAt),
    submitted_at: iso(brief.submittedAt),
    meta: {
      tool: "BriefSite",
      schema_version: d.schema_version,
      exported_at: now.toISOString(),
      file_urls_expire_at: fileUrlsExpireAt ? fileUrlsExpireAt.toISOString() : null,
    },
  };
}

export type BriefExport = ReturnType<typeof buildExport>;

/** Ordre des clés de premier niveau (DATA_MODEL.md §4). */
export const EXPORT_KEYS = [
  "reference",
  "company",
  "business",
  "target_audience",
  "objectives",
  "pages",
  "features",
  "design",
  "contents",
  "credibility",
  "contact",
  "seo",
  "technical",
  "budget",
  "timeline",
  "project_contact",
  "project_status",
  "created_at",
  "updated_at",
  "submitted_at",
  "meta",
] as const satisfies readonly (keyof BriefExport)[];

/** Nom du fichier exporté : `brief-<entreprise>-<référence>.json` (sans accents ni espaces). */
export function exportFileName(reference: string, data: BriefData): string {
  const company = (data.company.brand_name || data.company.legal_name)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
  return `brief-${company ? `${company}-` : ""}${reference}.json`;
}
