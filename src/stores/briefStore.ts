import { createStore } from "zustand/vanilla";
import { normalize } from "@/lib/brief/normalize";
import { setIn } from "@/lib/brief/path";
import type { BriefData, BriefStatus, FieldErrors, StepKey } from "@/lib/brief/types";

/**
 * Store Zustand du questionnaire (un par brief, créé par BriefStoreProvider à partir
 * des données serveur). Les valeurs dérivées (état des étapes, progression, minutes
 * restantes) sont calculées par src/lib/brief/progress.ts, pas stockées.
 */

/** Fichier ajouté au brief, tel que l'interface l'affiche. */
export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  category: string;
  /** URL d'aperçu (objet local ou URL signée), pour les images. */
  previewUrl?: string;
}

/** Partie affichée sur mobile, liée à son étape (une autre étape repart de la partie 1). */
export interface GroupPosition {
  step: StepKey;
  index: number;
}

/**
 * État de la sauvegarde automatique. `conflict` (modifié ailleurs) et `locked` (brief
 * envoyé) arrêtent la sauvegarde jusqu'au rechargement de la page.
 */
export type SaveState = "idle" | "saving" | "saved" | "offline" | "error" | "conflict" | "locked";

/** Réponses que l'on peut restaurer (brouillon local fait hors ligne). */
export interface DraftSnapshot {
  data: BriefData;
  completedSteps: StepKey[];
  currentStep: number;
}

export interface BriefState {
  token: string;
  reference: string;
  status: BriefStatus;
  data: BriefData;
  errors: FieldErrors;
  files: Record<string, UploadedFile>;
  completedSteps: StepKey[];
  /** Index (0-11) de la dernière étape ouverte (reprise). */
  currentStep: number;
  group: GroupPosition | null;
  /** Version du brief en base (verrou optimiste de la sauvegarde). */
  version: number;
  /** Date d'envoi (ISO), `null` pour un brouillon. */
  submittedAt: string | null;
  saveState: SaveState;
  savedAt: string | null;

  /** Modifie un champ : écriture immuable → normalisation → effacement de l'erreur. */
  set: (path: string, value: unknown) => void;
  setErrors: (errors: FieldErrors) => void;
  addFile: (file: UploadedFile) => void;
  removeFile: (id: string) => void;
  /** Ajoute l'étape à `completedSteps` (après une validation réussie). */
  completeStep: (key: StepKey) => void;
  setCurrentStep: (index: number) => void;
  setGroup: (group: GroupPosition | null) => void;
  setSaveState: (saveState: SaveState) => void;
  /** Sauvegarde réussie : nouvelle version et heure d'enregistrement. */
  markSaved: (version: number, savedAt: string) => void;
  /** Brief envoyé : lecture seule. */
  markSubmitted: (submittedAt: string) => void;
  /** Reprend un brouillon local (la sauvegarde automatique l'enverra ensuite). */
  restoreDraft: (draft: DraftSnapshot) => void;
}

export interface BriefStoreInit {
  data: BriefData;
  token?: string;
  reference?: string;
  status?: BriefStatus;
  errors?: FieldErrors;
  files?: Record<string, UploadedFile>;
  completedSteps?: StepKey[];
  currentStep?: number;
  version?: number;
  savedAt?: string | null;
  submittedAt?: string | null;
}

/** Une erreur concerne-t-elle le champ modifié (même chemin, parent ou enfant) ? */
const related = (errorPath: string, path: string) =>
  errorPath === path || path.startsWith(`${errorPath}.`) || errorPath.startsWith(`${path}.`);

export function createBriefStore(init: BriefStoreInit) {
  return createStore<BriefState>()((setState) => ({
    token: init.token ?? "",
    reference: init.reference ?? "",
    status: init.status ?? "DRAFT",
    data: init.data,
    errors: init.errors ?? {},
    files: init.files ?? {},
    completedSteps: init.completedSteps ?? [],
    currentStep: init.currentStep ?? 0,
    group: null,
    version: init.version ?? 0,
    submittedAt: init.submittedAt ?? null,
    saveState: "idle",
    savedAt: init.savedAt ?? null,

    set: (path, value) =>
      setState((state) => {
        const data = normalize(setIn(state.data, path, value));
        const stale = Object.keys(state.errors).filter((key) => related(key, path));
        if (stale.length === 0) return { data };
        const errors = { ...state.errors };
        for (const key of stale) delete errors[key];
        return { data, errors };
      }),

    setErrors: (errors) => setState({ errors }),

    addFile: (file) => setState((state) => ({ files: { ...state.files, [file.id]: file } })),

    removeFile: (id) =>
      setState((state) => {
        const files = { ...state.files };
        delete files[id];
        return { files };
      }),

    completeStep: (key) =>
      setState((state) =>
        state.completedSteps.includes(key)
          ? state
          : { completedSteps: [...state.completedSteps, key] },
      ),

    setCurrentStep: (currentStep) => setState({ currentStep }),

    setGroup: (group) => setState({ group }),

    setSaveState: (saveState) => setState({ saveState }),

    markSaved: (version, savedAt) => setState({ version, savedAt }),

    markSubmitted: (submittedAt) => setState({ status: "SUBMITTED", submittedAt }),

    restoreDraft: ({ data, completedSteps, currentStep }) =>
      setState({ data: normalize(data), completedSteps, currentStep, errors: {} }),
  }));
}

export type BriefStore = ReturnType<typeof createBriefStore>;
