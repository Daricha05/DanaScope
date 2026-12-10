import { emptyBriefData } from "@/lib/brief/defaults";
import { validateStep } from "@/lib/brief/schema";
import type { BriefData, FieldErrors, StepKey } from "@/lib/brief/types";
import { fullBrief } from "../../fixtures/full-brief";

type Recipe = (d: BriefData) => void;

/** Copie modifiée d'un brief (la recette mute la copie). */
export function edit(base: BriefData, recipe: Recipe): BriefData {
  const copy = structuredClone(base);
  recipe(copy);
  return copy;
}

/** Brief complet et valide, modifié par la recette. */
export const full = (recipe: Recipe = () => {}) => edit(fullBrief(), recipe);
/** Brief vide, modifié par la recette. */
export const empty = (recipe: Recipe = () => {}) => edit(emptyBriefData(), recipe);

/** Erreurs d'une étape pour un brief complet modifié par la recette. */
export const errorsOf = (step: StepKey, recipe: Recipe): FieldErrors =>
  validateStep(step, full(recipe));
