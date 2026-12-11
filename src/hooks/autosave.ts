import type { ApiError, SaveRequest, SaveResponse } from "@/lib/api/brief";
import type { BriefData, StepKey } from "@/lib/brief/types";
import type { BriefStore } from "@/stores/briefStore";

/**
 * Sauvegarde automatique du questionnaire (ARCHITECTURE.md §4), sans React pour être
 * testée seule. `useAutosave` la branche sur le cycle de vie du composant.
 *
 * - debounce de 1,5 s après chaque modification ;
 * - une seule requête à la fois : la suivante part ensuite avec l'état le plus récent ;
 * - copie dans localStorage (`briefsite:{token}`) à chaque modification ;
 * - échec réseau : « hors ligne », nouvel essai après 2, 4, 8… 60 s, et dès l'événement
 *   `online` ;
 * - 409 : conflit de version ou brief envoyé, la sauvegarde s'arrête ;
 * - fermeture de la page : `navigator.sendBeacon` si des modifications restent à envoyer.
 */

export const DEBOUNCE_MS = 1500;
const FIRST_RETRY_MS = 2000;
const MAX_RETRY_MS = 60_000;
/** Limite des corps `keepalive` et `sendBeacon` dans les navigateurs. */
const KEEPALIVE_MAX_BYTES = 60_000;

export const draftKey = (token: string) => `briefsite:${token}`;

/** Copie locale des réponses. `pending` : modifications pas encore confirmées par le serveur. */
export interface LocalDraft {
  data: BriefData;
  completedSteps: StepKey[];
  currentStep: number;
  /** Version serveur sur laquelle reposent ces modifications. */
  baseVersion: number;
  /** Date (ISO) de la dernière modification. */
  changedAt: string;
  pending: boolean;
}

export function readLocalDraft(storage: Storage | undefined, token: string): LocalDraft | null {
  try {
    const raw = storage?.getItem(draftKey(token));
    if (!raw) return null;
    const draft = JSON.parse(raw) as Partial<LocalDraft>;
    if (!draft.data || !Array.isArray(draft.completedSteps) || !draft.changedAt) return null;
    return draft as LocalDraft;
  } catch {
    return null;
  }
}

function writeLocalDraft(storage: Storage | undefined, token: string, draft: LocalDraft) {
  try {
    storage?.setItem(draftKey(token), JSON.stringify(draft));
  } catch {
    // Stockage plein ou désactivé (navigation privée) : la sauvegarde serveur continue.
  }
}

/**
 * Faut-il proposer de restaurer la copie locale ? Oui si elle contient des modifications
 * non envoyées, plus récentes que la dernière sauvegarde serveur, et différentes de
 * l'état serveur.
 */
export function shouldOfferRestore(
  local: LocalDraft | null,
  server: { data: BriefData; completedSteps: readonly string[]; updatedAt: string },
): local is LocalDraft {
  if (!local?.pending) return false;
  if (Date.parse(local.changedAt) <= Date.parse(server.updatedAt)) return false;
  return (
    JSON.stringify(local.data) !== JSON.stringify(server.data) ||
    [...local.completedSteps].sort().join() !== [...server.completedSteps].sort().join()
  );
}

export interface AutosaveEnv {
  fetch: typeof fetch;
  storage?: Storage;
  isOnline: () => boolean;
  sendBeacon?: (url: string, body: Blob) => boolean;
  now: () => Date;
}

export interface AutosaveController {
  /** Envoie tout de suite les modifications en attente (« Enregistrer et continuer »). */
  flush: () => void;
  /** Le brief a-t-il des modifications non confirmées ? */
  hasPending: () => boolean;
  /** Prochaine sauvegarde marquée « synchronisation hors ligne » (brouillon restauré). */
  markOfflineSync: () => void;
  /** Fermeture de la page : dernier envoi par `sendBeacon`. */
  beacon: () => void;
  /** Retour du réseau : nouvel essai immédiat. */
  online: () => void;
  /**
   * Met la sauvegarde en pause (envoi du brief) : attend la requête en cours. Le store
   * porte alors la dernière version connue du serveur.
   */
  suspend: () => Promise<void>;
  /** Reprend après `suspend` (envoi refusé) ; renvoie les modifications en attente. */
  resume: () => void;
  stop: () => void;
}

export function createAutosave(
  api: BriefStore,
  token: string,
  env: AutosaveEnv,
): AutosaveController {
  const url = `/api/b/${encodeURIComponent(token)}`;
  let revision = 0;
  let savedRevision = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inFlight = false;
  let attempt = 0;
  let stopped = false;
  let suspended = false;
  let offlineSync = false;
  let current: Promise<void> | null = null;

  const setSaveState = api.getState().setSaveState;
  const isDirty = () => revision !== savedRevision;

  const body = (): SaveRequest => {
    const { data, version, currentStep, completedSteps } = api.getState();
    return { data, version, currentStep, completedSteps, ...(offlineSync && { offline: true }) };
  };

  const persistLocal = () => {
    const { data, version, currentStep, completedSteps } = api.getState();
    writeLocalDraft(env.storage, token, {
      data,
      completedSteps,
      currentStep,
      baseVersion: version,
      changedAt: env.now().toISOString(),
      pending: isDirty(),
    });
  };

  const markLocalSynced = () => {
    const local = readLocalDraft(env.storage, token);
    if (local) writeLocalDraft(env.storage, token, { ...local, pending: false });
  };

  const schedule = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void run(), ms);
  };

  /** Lance un envoi en gardant sa promesse (attendue par `suspend`). */
  const run = () => {
    const promise = send();
    current = promise;
    return promise;
  };

  const retryLater = () => {
    attempt += 1;
    schedule(Math.min(FIRST_RETRY_MS * 2 ** (attempt - 1), MAX_RETRY_MS));
  };

  async function send(): Promise<void> {
    clearTimeout(timer);
    if (stopped || suspended || inFlight || !isDirty()) return;
    if (!env.isOnline()) {
      offlineSync = true;
      setSaveState("offline");
      return; // nouvel essai sur l'événement `online`
    }

    inFlight = true;
    const sentRevision = revision;
    const payload = JSON.stringify(body());
    setSaveState("saving");
    try {
      const response = await env.fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: payload.length < KEEPALIVE_MAX_BYTES,
      });

      if (response.ok) {
        const result = (await response.json()) as SaveResponse;
        savedRevision = sentRevision;
        attempt = 0;
        offlineSync = false;
        api.getState().markSaved(result.version, result.savedAt);
        if (isDirty()) schedule(0);
        else {
          markLocalSynced();
          setSaveState("saved");
        }
        return;
      }

      if (response.status === 409) {
        const error = (await response.json().catch(() => null)) as ApiError | null;
        stopped = true;
        setSaveState(error?.error.code === "BRIEF_LOCKED" ? "locked" : "conflict");
        return;
      }
      if (response.status === 429 || response.status >= 500) {
        setSaveState("error");
        retryLater();
        return;
      }
      // 400, 404, 422 : renvoyer la même requête ne changerait rien.
      stopped = true;
      setSaveState("error");
    } catch {
      // Réseau coupé (ou serveur injoignable) : copie locale conservée, nouvel essai plus tard.
      offlineSync = true;
      setSaveState("offline");
      retryLater();
    } finally {
      inFlight = false;
    }
  }

  const initial = api.getInitialState();
  const unsubscribe = api.subscribe((state, previous) => {
    if (
      state.data === previous.data &&
      state.completedSteps === previous.completedSteps &&
      state.currentStep === previous.currentStep
    ) {
      return;
    }
    revision += 1;
    persistLocal();
    // Pendant une attente après échec, on ne relance pas plus tôt à chaque frappe.
    if (attempt === 0 && !inFlight) schedule(DEBOUNCE_MS);
  });
  // Modifications faites avant le branchement (effets des composants enfants).
  {
    const state = api.getState();
    if (
      state.data !== initial.data ||
      state.completedSteps !== initial.completedSteps ||
      state.currentStep !== initial.currentStep
    ) {
      revision += 1;
      persistLocal();
      schedule(DEBOUNCE_MS);
    }
  }

  return {
    flush: () => {
      if (attempt === 0) void run();
    },
    hasPending: isDirty,
    markOfflineSync: () => {
      offlineSync = true;
    },
    beacon: () => {
      if (stopped || suspended || !isDirty() || !env.sendBeacon) return;
      const payload = JSON.stringify(body());
      if (payload.length < KEEPALIVE_MAX_BYTES) {
        env.sendBeacon(url, new Blob([payload], { type: "application/json" }));
      }
    },
    online: () => {
      attempt = 0;
      void run();
    },
    suspend: async () => {
      suspended = true;
      clearTimeout(timer);
      await current;
    },
    resume: () => {
      suspended = false;
      attempt = 0;
      if (isDirty()) schedule(0);
    },
    stop: () => {
      stopped = true;
      clearTimeout(timer);
      unsubscribe();
    },
  };
}
