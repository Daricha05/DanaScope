import { validateStep } from "./schema";
import { STEPS, TOTAL_STEPS } from "./steps";
import type { BriefData, StepKey, StepStatus } from "./types";

/**
 * État des étapes et progression (docs/QUESTIONNAIRE.md §Navigation et état des étapes).
 * Une étape est « terminée » si elle a été enregistrée (dans `completedSteps`) ET qu'elle
 * est toujours valide.
 */

export interface ProgressInput {
  data: BriefData;
  completedSteps: readonly string[];
}

/** Étapes terminées : enregistrées et toujours valides. */
export function doneSteps({ data, completedSteps }: ProgressInput): StepKey[] {
  return STEPS.filter(
    (s) => completedSteps.includes(s.key) && Object.keys(validateStep(s.key, data)).length === 0,
  ).map((s) => s.key);
}

/**
 * État d'une étape. `currentStep` (index 0-11) est l'étape affichée : elle est
 * « current » quel que soit son état.
 */
export function stepStatus(
  key: StepKey,
  input: ProgressInput & { currentStep?: number },
): StepStatus {
  const index = STEPS.findIndex((s) => s.key === key);
  if (index === input.currentStep) return "current";
  if (!input.completedSteps.includes(key)) return "todo";
  return Object.keys(validateStep(key, input.data)).length === 0 ? "done" : "warning";
}

/** Progression en pourcentage (0-100) : étapes terminées / 12. */
export function progress(input: ProgressInput): number {
  return Math.round((doneSteps(input).length / TOTAL_STEPS) * 100);
}

/** Minutes restantes estimées : somme des durées des étapes non terminées. */
export function remainingMinutes(input: ProgressInput): number {
  const done = new Set(doneSteps(input));
  return STEPS.filter((s) => !done.has(s.key)).reduce((sum, s) => sum + s.minutes, 0);
}

export interface ProgressSummary {
  /** État de chaque étape, dans l'ordre de STEPS. */
  statuses: StepStatus[];
  percent: number;
  minutes: number;
}

/**
 * Tout l'état de progression en une passe (une seule validation par étape enregistrée) :
 * utilisé par l'interface à chaque modification. Mêmes règles que les fonctions ci-dessus.
 */
export function progressSummary(input: ProgressInput & { currentStep?: number }): ProgressSummary {
  const done = new Set(doneSteps(input));
  return {
    statuses: STEPS.map((s, i) => {
      if (i === input.currentStep) return "current";
      if (!input.completedSteps.includes(s.key)) return "todo";
      return done.has(s.key) ? "done" : "warning";
    }),
    percent: Math.round((done.size / TOTAL_STEPS) * 100),
    minutes: STEPS.filter((s) => !done.has(s.key)).reduce((sum, s) => sum + s.minutes, 0),
  };
}
