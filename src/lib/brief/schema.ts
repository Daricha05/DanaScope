import { z } from "zod";
import { visible } from "./conditions";
import {
  BOOKING_METHODS,
  BUDGETS,
  CATALOGUE_CTA,
  codesOf,
  CREDIBILITY,
  CURRENCIES,
  CUSTOMER_KIND,
  DAYS,
  DOC_TYPES,
  FEATURES,
  GOALS,
  HAS_TEXTS,
  HIGHLIGHT,
  LANGUAGES,
  MANAGEMENT,
  PAGES,
  PRICE_DISPLAY,
  SECTORS,
  SEGMENTS,
  STYLES,
  WRITERS,
  ZONES,
} from "./options";
import { getStep, isPathInField } from "./steps";
import type { BriefData, FieldErrors, StepKey } from "./types";

// Messages Zod génériques (types, formats) en français.
z.config(z.locales.fr());

// ---------------------------------------------------------------------------
// Limites (docs/DATA_MODEL.md §2)
// ---------------------------------------------------------------------------

export const LIMITS = {
  text: 200,
  textarea: 4000,
  items: 100,
  inspirations: 6,
  colors: 6,
  keywords: 30,
  /** Taille maximale du document JSON complet, en octets. */
  documentBytes: 256 * 1024,
} as const;

const MSG = {
  tooLong: (max: number) => `Ce texte est trop long (${max} caractères maximum).`,
  tooMany: (max: number) => `${max} éléments maximum.`,
  invalid: "Cette valeur n'est pas valide.",
  documentTooLarge: "Le brief est trop volumineux pour être enregistré.",
} as const;

// ---------------------------------------------------------------------------
// Briques
// ---------------------------------------------------------------------------

const text = z.string().max(LIMITS.text, MSG.tooLong(LIMITS.text));
const textarea = z.string().max(LIMITS.textarea, MSG.tooLong(LIMITS.textarea));
const id = z.string().min(1).max(64);
const fileIds = z.array(id).max(LIMITS.items, MSG.tooMany(LIMITS.items));

/** Code d'une liste, ou "" (pas de réponse). */
const choice = <const C extends string>(codes: readonly [C, ...C[]]) =>
  z.union([z.enum(codes), z.literal("")]);
/** Liste de codes sans doublon. */
const multi = <const C extends string>(codes: readonly [C, ...C[]]) =>
  z
    .array(z.enum(codes))
    .max(codes.length)
    .refine((list) => new Set(list).size === list.length, MSG.invalid);

const yn = choice(["yes", "no"]);
const ynu = choice(["yes", "no", "unknown"]);
const date = z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, MSG.invalid), z.literal("")]);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, MSG.invalid);

const color = z.object({
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, MSG.invalid),
  name: text,
});
const colors = z.array(color).max(LIMITS.colors, MSG.tooMany(LIMITS.colors));

const budgetCodes = [...new Set([...codesOf(BUDGETS.MGA), ...codesOf(BUDGETS.EUR)])] as [
  string,
  ...string[],
];

// ---------------------------------------------------------------------------
// Schéma brouillon (sauvegarde auto) : types, formats et tailles, aucun obligatoire.
// ---------------------------------------------------------------------------

const briefDataShape = z.object({
  schema_version: z.literal(1),
  company: z.object({
    legal_name: text,
    brand_name: text,
    sector: choice(codesOf(SECTORS)),
    sector_other: text,
    short_description: textarea,
    founded_year: text,
    address: text,
    city: text,
    country: text,
    activity_zone: choice(codesOf(ZONES)),
    has_website: yn,
    website_url: text,
    has_logo: yn,
    logo_files: fileIds,
  }),
  business: z.object({
    main_activity: textarea,
    products: textarea,
    services: textarea,
    key_offers: textarea,
    differentiators: textarea,
    has_prices: yn,
    price_display: choice(codesOf(PRICE_DISPLAY)),
    items: z
      .array(
        z.object({
          id,
          kind: z.enum(["product", "service"]),
          name: text,
          description: textarea,
          price: text,
          featured: z.boolean(),
          photo: id.nullable(),
        }),
      )
      .max(LIMITS.items, MSG.tooMany(LIMITS.items)),
  }),
  target_audience: z.object({
    who: textarea,
    target: textarea,
    customer_kind: choice(codesOf(CUSTOMER_KIND)),
    segments: multi(codesOf(SEGMENTS)),
    segments_other: text,
    ideal_profile: textarea,
    regions: text,
    needs: textarea,
  }),
  objectives: z.object({
    goals: multi(codesOf(GOALS)),
    goal_other: text,
    priority: choice(codesOf(GOALS)),
  }),
  pages: z.object({
    selected: multi(codesOf(PAGES)),
    other: text,
  }),
  features: z.object({
    selected: multi(codesOf(FEATURES)),
    other: text,
    catalogue: z.object({
      product_count: text,
      categories: textarea,
      show_prices: yn,
      cta: choice(codesOf(CATALOGUE_CTA)),
    }),
    booking: z.object({
      method: choice(codesOf(BOOKING_METHODS)),
      services: textarea,
      availability: textarea,
    }),
    quote: z.object({ info_needed: textarea }),
    gallery: z.object({ photo_count: text }),
    documents: z.object({ list: textarea }),
    client_area: z.object({ needs: textarea }),
  }),
  design: z.object({
    has_brand_guide: yn,
    brand_guide_files: fileIds,
    brand_colors: colors,
    wanted_colors: colors,
    avoided_colors: colors,
    colors_note: textarea,
    styles: multi(codesOf(STYLES)),
    main_style: choice(codesOf(STYLES)),
    inspirations: z
      .array(z.object({ id, url: text, note: text }))
      .max(LIMITS.inspirations, MSG.tooMany(LIMITS.inspirations)),
    inspiration_likes: textarea,
  }),
  contents: z.object({
    has_texts: choice(codesOf(HAS_TEXTS)),
    writer: choice(codesOf(WRITERS)),
    available_docs: multi(codesOf(DOC_TYPES)),
    files: fileIds,
    notes: textarea,
  }),
  credibility: z.object({
    selected: multi(codesOf(CREDIBILITY)),
    other: text,
    details: z.partialRecord(
      z.enum(codesOf(CREDIBILITY)),
      z.object({ text: textarea, files: fileIds }),
    ),
  }),
  contact: z.object({
    phone_main: text,
    phone_secondary: text,
    whatsapp: text,
    email: text,
    address_same_as_hq: z.boolean(),
    address: text,
    hours: z
      .array(z.object({ day: z.enum(DAYS), open: z.boolean(), from: time, to: time }))
      .length(DAYS.length)
      .refine((rows) => rows.every((row, i) => row.day === DAYS[i]), MSG.invalid),
    hours_note: text,
    socials: z.object({
      facebook: text,
      instagram: text,
      linkedin: text,
      tiktok: text,
      youtube: text,
      other: text,
    }),
    highlight: choice(codesOf(HIGHLIGHT)),
  }),
  seo: z.object({
    languages: multi(codesOf(LANGUAGES)),
    language_other: text,
    main_language: choice(codesOf(LANGUAGES)),
    keywords: z.array(text.min(1)).max(LIMITS.keywords, MSG.tooMany(LIMITS.keywords)),
    regions: text,
    has_gbp: ynu,
    indexed: ynu,
  }),
  technical: z.object({
    has_domain: ynu,
    domain: text,
    has_hosting: ynu,
    hosting_provider: text,
    replace_site: yn,
    replace_url: text,
    wants_email: ynu,
    email_count: text,
    management: choice(codesOf(MANAGEMENT)),
  }),
  budget: z.object({
    currency: z.enum(codesOf(CURRENCIES)),
    range: choice(budgetCodes),
    note: textarea,
  }),
  timeline: z.object({
    launch_date: date,
    has_deadline: yn,
    deadline: date,
    deadline_reason: text,
    additional_info: textarea,
  }),
  project_contact: z.object({
    full_name: text,
    role: text,
    email: text,
    phone: text,
    confirmed: z.boolean(),
  }),
});

const utf8 = new TextEncoder();

/**
 * Schéma permissif de la sauvegarde auto : garantit qu'aucun document corrompu n'est
 * enregistré (types, codes connus, tailles), sans aucun champ obligatoire.
 */
export const briefDataDraftSchema = briefDataShape.refine(
  (data) => utf8.encode(JSON.stringify(data)).length <= LIMITS.documentBytes,
  MSG.documentTooLarge,
);

// ---------------------------------------------------------------------------
// Validation métier par étape (docs/QUESTIONNAIRE.md + textes du prototype)
// ---------------------------------------------------------------------------

const REQUIRED = "Ce champ est requis.";
const INCOMPLETE_PHONE = "Ce numéro semble incomplet.";
const INVALID_EMAIL = "Cette adresse email ne semble pas valide.";

export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
export const isValidUrl = (value: string) =>
  /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(value.trim());
export const isValidPhone = (value: string) => value.replace(/\D/g, "").length >= 8;

/** Collecte des erreurs : comme dans le prototype, la dernière règle écrite l'emporte. */
class Errors {
  readonly map: FieldErrors = {};
  constructor(
    private readonly data: BriefData,
    private readonly step: StepKey,
  ) {}

  set(path: string, message: string): void {
    this.map[path] = message;
  }

  /** Champ obligatoire s'il est visible : chaîne non vide (après trim) ou liste non vide. */
  required(path: string, value: string | readonly unknown[], message = REQUIRED): void {
    if (!visible(path, this.data, this.step)) return;
    const empty = typeof value === "string" ? !value.trim() : value.length === 0;
    if (empty) this.set(path, message);
  }

  /** Vérifie le format d'un champ rempli et visible. */
  format(path: string, value: string, ok: (v: string) => boolean, message: string): void {
    if (!visible(path, this.data, this.step)) return;
    if (value.trim() && !ok(value)) this.set(path, message);
  }
}

type StepValidator = (data: BriefData, e: Errors) => void;

const VALIDATORS: Record<StepKey, StepValidator> = {
  company: (d, e) => {
    const c = d.company;
    if (!c.legal_name.trim() && !c.brand_name.trim()) {
      e.set("company.brand_name", "Indiquez au moins le nom officiel ou le nom commercial.");
    }
    e.required("company.sector", c.sector, "Choisissez votre secteur d'activité.");
    e.required("company.sector_other", c.sector_other);
    e.required(
      "company.short_description",
      c.short_description,
      "Décrivez votre entreprise en une phrase.",
    );
    e.required("company.city", c.city);
    e.required("company.country", c.country);
    e.format(
      "company.founded_year",
      c.founded_year,
      (v) => {
        const year = v.trim();
        return /^\d{4}$/.test(year) && +year >= 1800 && +year <= new Date().getFullYear();
      },
      "Indiquez une année sur 4 chiffres (ex. 2015).",
    );
    e.format(
      "company.website_url",
      c.website_url,
      isValidUrl,
      "Cette adresse ne semble pas valide.",
    );
  },

  business: (d, e) => {
    e.required(
      "business.main_activity",
      d.business.main_activity,
      "Décrivez votre activité principale.",
    );
  },

  target_audience: (d, e) => {
    const t = d.target_audience;
    e.required("target_audience.customer_kind", t.customer_kind, "Choisissez une réponse.");
    e.required("target_audience.segments", t.segments, "Sélectionnez au moins un type de client.");
    e.required("target_audience.segments_other", t.segments_other);
  },

  objectives: (d, e) => {
    const o = d.objectives;
    e.required("objectives.goals", o.goals, "Sélectionnez au moins un objectif.");
    e.required("objectives.goal_other", o.goal_other);
    e.required("objectives.priority", o.priority, "Choisissez votre priorité principale.");
  },

  pages: (d, e) => {
    e.required("pages.selected", d.pages.selected, "Sélectionnez au moins une page.");
    e.required("pages.other", d.pages.other);
    e.required("features.other", d.features.other);
    e.required(
      "contact.whatsapp",
      d.contact.whatsapp,
      "Indiquez le numéro WhatsApp à relier au bouton.",
    );
    e.format("contact.whatsapp", d.contact.whatsapp, isValidPhone, INCOMPLETE_PHONE);
    e.required(
      "features.booking.method",
      d.features.booking.method,
      "Indiquez comment gérer les rendez-vous.",
    );
  },

  design: (d, e) => {
    const bad = d.design.inspirations.find((i) => i.url.trim() && !isValidUrl(i.url));
    if (bad) e.set("design.inspirations", `Le lien « ${bad.url} » ne semble pas valide.`);
  },

  contents: (d, e) => {
    e.required("contents.writer", d.contents.writer, "Indiquez qui rédigera les textes.");
  },

  credibility: () => {},

  contact: (d, e) => {
    const c = d.contact;
    if (!c.phone_main.trim() && !c.email.trim() && !c.whatsapp.trim()) {
      e.set("contact.phone_main", "Indiquez au moins un téléphone, un WhatsApp ou un email.");
    }
    e.format("contact.email", c.email, isValidEmail, INVALID_EMAIL);
    e.format("contact.phone_main", c.phone_main, isValidPhone, INCOMPLETE_PHONE);
    e.format("contact.phone_secondary", c.phone_secondary, isValidPhone, INCOMPLETE_PHONE);
    e.format("contact.whatsapp", c.whatsapp, isValidPhone, INCOMPLETE_PHONE);
    if (d.features.selected.includes("whatsapp")) {
      e.required("contact.whatsapp", c.whatsapp, "Le bouton WhatsApp a besoin d'un numéro.");
    }
    e.required(
      "contact.highlight",
      c.highlight,
      "Choisissez le moyen de contact à mettre en avant.",
    );
    if (c.highlight === "whatsapp") {
      e.required("contact.whatsapp", c.whatsapp, "Indiquez le numéro WhatsApp à mettre en avant.");
    }
    if (c.highlight === "email") {
      e.required("contact.email", c.email, "Indiquez l'email à mettre en avant.");
    }
    if (c.highlight === "phone") {
      e.required("contact.phone_main", c.phone_main, "Indiquez le téléphone à mettre en avant.");
    }
  },

  seo: (d, e) => {
    e.required("seo.languages", d.seo.languages, "Choisissez au moins une langue.");
    e.required("seo.language_other", d.seo.language_other);
    e.required("seo.main_language", d.seo.main_language, "Choisissez la langue principale.");
  },

  technical: (d, e) => {
    e.required("technical.domain", d.technical.domain, "Indiquez votre nom de domaine.");
  },

  budget: (d, e) => {
    const p = d.project_contact;
    e.required("project_contact.full_name", p.full_name);
    e.required("project_contact.email", p.email);
    e.format("project_contact.email", p.email, isValidEmail, INVALID_EMAIL);
    e.required("project_contact.phone", p.phone);
    e.format("project_contact.phone", p.phone, isValidPhone, INCOMPLETE_PHONE);
    e.required("timeline.deadline", d.timeline.deadline, "Indiquez la date limite.");
    if (!p.confirmed) {
      e.set("project_contact.confirmed", "Merci de cocher cette case pour valider votre brief.");
    }
  },
};

function makeStepSchema(step: StepKey) {
  return briefDataDraftSchema.superRefine((data, ctx) => {
    const errors = new Errors(data, step);
    VALIDATORS[step](data, errors);
    for (const [path, message] of Object.entries(errors.map)) {
      ctx.addIssue({ code: "custom", message, path: path.split(".") });
    }
  });
}

/** Un schéma Zod par étape : schéma brouillon + règles métier de l'étape. */
export const stepSchemas = {
  company: makeStepSchema("company"),
  business: makeStepSchema("business"),
  target_audience: makeStepSchema("target_audience"),
  objectives: makeStepSchema("objectives"),
  pages: makeStepSchema("pages"),
  design: makeStepSchema("design"),
  contents: makeStepSchema("contents"),
  credibility: makeStepSchema("credibility"),
  contact: makeStepSchema("contact"),
  seo: makeStepSchema("seo"),
  technical: makeStepSchema("technical"),
  budget: makeStepSchema("budget"),
} satisfies Record<StepKey, z.ZodType<BriefData>>;

/** Convertit une erreur Zod en `{ "chemin.du.champ": message }` (premier message par champ). */
export function zodToFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    errors[path] ??= issue.message;
  }
  return errors;
}

/** Erreurs d'une étape (objet vide si l'étape est valide). */
export function validateStep(step: StepKey, data: BriefData): FieldErrors {
  const result = stepSchemas[step].safeParse(data);
  return result.success ? {} : zodToFieldErrors(result.error);
}

/**
 * Erreurs limitées à une partie d'une étape (mobile : « Continuer » ne valide que la
 * partie affichée).
 */
export function validateGroup(step: StepKey, groupIndex: number, data: BriefData): FieldErrors {
  const group = getStep(step).groups[groupIndex];
  if (!group) return {};
  return Object.fromEntries(
    Object.entries(validateStep(step, data)).filter(([path]) =>
      group.fields.some((field) => isPathInField(path, field)),
    ),
  );
}

/** Erreurs de toutes les étapes, indexées par étape (seulement les étapes invalides). */
export function validateAll(data: BriefData): Partial<Record<StepKey, FieldErrors>> {
  const result: Partial<Record<StepKey, FieldErrors>> = {};
  for (const step of Object.keys(stepSchemas) as StepKey[]) {
    const errors = validateStep(step, data);
    if (Object.keys(errors).length > 0) result[step] = errors;
  }
  return result;
}
