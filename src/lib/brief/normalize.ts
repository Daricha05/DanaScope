import { BUDGETS } from "./options";
import { setIn } from "./path";
import type { BriefData } from "./types";

/**
 * Règles de normalisation (docs/QUESTIONNAIRE.md §Normalisation), appliquées après
 * chaque modification par le store, et par l'API avant d'enregistrer.
 * Fonction pure et idempotente : renvoie le même objet si rien ne change.
 */
export function normalize(data: BriefData): BriefData {
  let d = data;

  // 1. Priorité : doit faire partie des objectifs ; un seul objectif → il devient la priorité.
  const goals = d.objectives.goals;
  if (goals.length === 1 && d.objectives.priority !== goals[0]) {
    d = setIn(d, "objectives.priority", goals[0]);
  } else if (d.objectives.priority && !goals.includes(d.objectives.priority)) {
    d = setIn(d, "objectives.priority", "");
  }

  // 2. Langue principale : une seule langue → elle est principale ; sinon elle doit être cochée.
  const languages = d.seo.languages;
  if (languages.length === 1 && d.seo.main_language !== languages[0]) {
    d = setIn(d, "seo.main_language", languages[0]);
  } else if (
    languages.length > 1 &&
    d.seo.main_language &&
    !languages.includes(d.seo.main_language)
  ) {
    d = setIn(d, "seo.main_language", "");
  }

  // 3. Plusieurs langues → la fonctionnalité « Multilingue » est ajoutée.
  if (languages.length > 1 && !d.features.selected.includes("multilingual")) {
    d = setIn(d, "features.selected", [...d.features.selected, "multilingual"]);
  }

  // 4. Tranche de budget : doit appartenir à la devise choisie.
  const ranges: readonly { code: string }[] = BUDGETS[d.budget.currency];
  if (d.budget.range && !ranges.some((r) => r.code === d.budget.range)) {
    d = setIn(d, "budget.range", "");
  }

  // 5. Détails de crédibilité : seulement pour les éléments cochés. Chaque détail est
  // complet ({ text, files }) même si l'interface n'en a écrit qu'un champ.
  const selected = new Set<string>(d.credibility.selected);
  const details = d.credibility.details;
  const entries = Object.entries(details) as [string, Partial<{ text: string; files: string[] }>][];
  if (entries.some(([code, v]) => !selected.has(code) || v.text === undefined || !v.files)) {
    const kept = Object.fromEntries(
      entries
        .filter(([code]) => selected.has(code))
        .map(([code, v]) => [code, { text: v.text ?? "", files: v.files ?? [] }]),
    );
    d = setIn(d, "credibility.details", kept);
  }

  // 6. Style principal : un seul style → il est principal ; sinon il doit être coché.
  const styles = d.design.styles;
  if (styles.length === 1 && d.design.main_style !== styles[0]) {
    d = setIn(d, "design.main_style", styles[0]);
  } else if (d.design.main_style && !styles.includes(d.design.main_style)) {
    d = setIn(d, "design.main_style", "");
  }

  return d;
}
