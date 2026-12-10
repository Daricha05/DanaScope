import { createStore } from "zustand/vanilla";
import { normalize } from "@/lib/brief/normalize";
import { setIn } from "@/lib/brief/path";
import type { BriefData, FieldErrors } from "@/lib/brief/types";

/**
 * Store Zustand du questionnaire (un par brief).
 * M2 : version minimale (données, erreurs, fichiers) pour les composants de champ.
 * M3 ajoutera la navigation, les étapes terminées et l'état de sauvegarde.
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

export interface BriefState {
  data: BriefData;
  errors: FieldErrors;
  files: Record<string, UploadedFile>;
  /** Modifie un champ : écriture immuable → normalisation → effacement de l'erreur. */
  set: (path: string, value: unknown) => void;
  setErrors: (errors: FieldErrors) => void;
  addFile: (file: UploadedFile) => void;
  removeFile: (id: string) => void;
}

export interface BriefStoreInit {
  data: BriefData;
  errors?: FieldErrors;
  files?: Record<string, UploadedFile>;
}

/** Une erreur concerne-t-elle le champ modifié (même chemin, parent ou enfant) ? */
const related = (errorPath: string, path: string) =>
  errorPath === path || path.startsWith(`${errorPath}.`) || errorPath.startsWith(`${path}.`);

export function createBriefStore(init: BriefStoreInit) {
  return createStore<BriefState>()((setState) => ({
    data: init.data,
    errors: init.errors ?? {},
    files: init.files ?? {},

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
  }));
}

export type BriefStore = ReturnType<typeof createBriefStore>;
