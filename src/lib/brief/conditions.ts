import type { BriefData, StepKey } from "./types";

/**
 * Conditions d'affichage des champs (docs/QUESTIONNAIRE.md, colonnes « Condition »).
 *
 * Source unique : l'interface s'en sert pour afficher ou masquer un champ, les schémas
 * d'étape pour ne jamais exiger un champ masqué, et l'export pour mettre à null les
 * champs masqués. Un champ sans règle est toujours visible.
 */

type Rule = (data: BriefData) => boolean;

const has = (list: readonly string[], code: string) => list.includes(code);
const feature =
  (code: string): Rule =>
  (d) =>
    has(d.features.selected, code);

/** Règles par chemin exact. */
const EXACT_RULES: Record<string, Rule> = {
  "company.sector_other": (d) => d.company.sector === "Autre",
  "company.website_url": (d) => d.company.has_website === "yes",
  "company.logo_files": (d) => d.company.has_logo === "yes",
  "business.price_display": (d) => d.business.has_prices === "yes",
  "target_audience.segments_other": (d) => has(d.target_audience.segments, "Autres"),
  "objectives.goal_other": (d) => has(d.objectives.goals, "other"),
  "objectives.priority": (d) => d.objectives.goals.length > 0,
  "pages.other": (d) => has(d.pages.selected, "other"),
  "features.other": feature("other"),
  "design.brand_guide_files": (d) => d.design.has_brand_guide === "yes",
  "design.main_style": (d) => d.design.styles.length >= 2,
  "contact.address": (d) => !d.contact.address_same_as_hq,
  "seo.language_other": (d) => has(d.seo.languages, "other"),
  "seo.main_language": (d) => d.seo.languages.length >= 2,
  "technical.domain": (d) => d.technical.has_domain === "yes",
  "technical.hosting_provider": (d) => d.technical.has_hosting === "yes",
  "technical.replace_url": (d) => d.technical.replace_site === "yes",
  "technical.email_count": (d) => d.technical.wants_email === "yes",
  "timeline.deadline": (d) => d.timeline.has_deadline === "yes",
  "timeline.deadline_reason": (d) => d.timeline.has_deadline === "yes",
};

/** Règles par préfixe (sous-blocs entiers). */
const PREFIX_RULES: [prefix: string, rule: Rule][] = [
  ["features.catalogue", feature("catalogue")],
  ["features.booking", feature("booking")],
  ["features.quote", feature("quote")],
  ["features.gallery", feature("gallery")],
  ["features.documents", feature("downloads")],
  ["features.client_area", feature("client_area")],
];

/**
 * Règles qui dépendent de l'étape où le champ est affiché (champs partagés entre
 * deux étapes). Ex. : `contact.whatsapp` est toujours visible à l'étape 9, mais à
 * l'étape 5 seulement si le bouton WhatsApp est coché.
 */
const STEP_RULES: Partial<Record<StepKey, Record<string, Rule>>> = {
  pages: { "contact.whatsapp": feature("whatsapp") },
};

const ITEM_PRICE = /^business\.items\.[^.]+\.price$/;
const CREDIBILITY_DETAIL = /^credibility\.details\.([^.]+)(\.|$)/;

/**
 * Le champ `path` est-il affiché (et donc validé et exporté) ?
 * `step` précise l'étape d'affichage pour les champs partagés.
 */
export function visible(path: string, data: BriefData, step?: StepKey): boolean {
  const stepRule = step ? STEP_RULES[step]?.[path] : undefined;
  if (stepRule) return stepRule(data);

  const exact = EXACT_RULES[path];
  if (exact) return exact(data);

  for (const [prefix, rule] of PREFIX_RULES) {
    if (path === prefix || path.startsWith(`${prefix}.`)) return rule(data);
  }

  if (ITEM_PRICE.test(path)) return data.business.has_prices === "yes";

  const credibility = CREDIBILITY_DETAIL.exec(path);
  if (credibility?.[1]) return has(data.credibility.selected, credibility[1]);

  return true;
}
