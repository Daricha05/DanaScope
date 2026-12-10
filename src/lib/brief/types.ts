import type { z } from "zod";
import type { briefDataDraftSchema } from "./schema";
import type { STEP_KEYS } from "./steps";

/** Réponses d'un brief. Dérivé du schéma Zod : ne pas le maintenir à la main. */
export type BriefData = z.infer<typeof briefDataDraftSchema>;

export type StepKey = (typeof STEP_KEYS)[number];

/** Erreurs de validation : chemin du champ → message. */
export type FieldErrors = Record<string, string>;

export type YesNo = BriefData["company"]["has_website"];
export type Color = BriefData["design"]["brand_colors"][number];
export type BusinessItem = BriefData["business"]["items"][number];
export type Inspiration = BriefData["design"]["inspirations"][number];
export type OpeningHours = BriefData["contact"]["hours"][number];
export type Currency = BriefData["budget"]["currency"];

/** État d'une étape dans la navigation (QUESTIONNAIRE.md §Navigation). */
export type StepStatus = "todo" | "current" | "done" | "warning";

/** Statut d'un brief (Prisma `BriefStatus`). */
export type BriefStatus = "DRAFT" | "SUBMITTED" | "IN_REVIEW" | "ACCEPTED" | "ARCHIVED";

/** Métadonnées d'un fichier envoyé, telles que lues en base (`BriefFile`). */
export interface BriefFileInfo {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  category: string;
  /** URL de téléchargement signée, si l'appelant en a généré une. */
  url?: string | null;
}

/**
 * Chemins « a.b.c » d'un objet, nœuds intermédiaires compris. S'arrête aux tableaux
 * (les éléments de liste sont adressés par index, hors typage).
 */
export type PathOf<T> = T extends readonly unknown[]
  ? never
  : T extends object
    ? {
        [K in keyof T & string]: T[K] extends readonly unknown[]
          ? K
          : T[K] extends object
            ? K | `${K}.${PathOf<T[K]>}`
            : K;
      }[keyof T & string]
    : never;

/** Tout chemin de champ de `BriefData` (ex. "company.city", "features.catalogue"). */
export type BriefPath = PathOf<BriefData>;
