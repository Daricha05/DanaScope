import type { ComponentType } from "react";
import type { StepKey } from "@/lib/brief/types";
import { companyGroups } from "./Step01Company";
import { businessGroups } from "./Step02Business";
import { audienceGroups } from "./Step03Audience";
import { objectivesGroups } from "./Step04Objectives";

/**
 * Contenu de chaque étape : un composant par partie, dans l'ordre de `STEPS[i].groups`.
 * Les étapes 5 à 12 arrivent au jalon M4.
 */
export const STEP_GROUPS: Partial<Record<StepKey, ComponentType[]>> = {
  company: companyGroups,
  business: businessGroups,
  target_audience: audienceGroups,
  objectives: objectivesGroups,
};
