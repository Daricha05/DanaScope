import { progress } from "./progress";
import type { BriefData } from "./types";

/** Colonnes de `Brief` recalculées à chaque sauvegarde (docs/DATA_MODEL.md §5). */
export interface DenormalizedColumns {
  companyName: string | null;
  contactName: string | null;
  contactEmail: string | null;
  progress: number;
}

const orNull = (value: string) => value.trim() || null;

export function denormalize(
  data: BriefData,
  completedSteps: readonly string[],
): DenormalizedColumns {
  return {
    companyName: orNull(data.company.brand_name) ?? orNull(data.company.legal_name),
    contactName: orNull(data.project_contact.full_name),
    contactEmail: orNull(data.project_contact.email),
    progress: progress({ data, completedSteps }),
  };
}
