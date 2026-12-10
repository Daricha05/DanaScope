import type { ComponentType } from "react";
import type { StepKey } from "@/lib/brief/types";
import { companyGroups } from "./Step01Company";
import { businessGroups } from "./Step02Business";
import { audienceGroups } from "./Step03Audience";
import { objectivesGroups } from "./Step04Objectives";
import { pagesGroups } from "./Step05Pages";
import { designGroups } from "./Step06Design";
import { contentsGroups } from "./Step07Contents";
import { credibilityGroups } from "./Step08Credibility";
import { contactGroups } from "./Step09Contact";
import { seoGroups } from "./Step10Seo";
import { technicalGroups } from "./Step11Technical";
import { budgetGroups } from "./Step12Budget";

/** Contenu de chaque étape : un composant par partie, dans l'ordre de `STEPS[i].groups`. */
export const STEP_GROUPS: Record<StepKey, ComponentType[]> = {
  company: companyGroups,
  business: businessGroups,
  target_audience: audienceGroups,
  objectives: objectivesGroups,
  pages: pagesGroups,
  design: designGroups,
  contents: contentsGroups,
  credibility: credibilityGroups,
  contact: contactGroups,
  seo: seoGroups,
  technical: technicalGroups,
  budget: budgetGroups,
};
