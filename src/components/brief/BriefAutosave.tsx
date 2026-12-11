"use client";

import { RefreshCw } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  createAutosave,
  readLocalDraft,
  shouldOfferRestore,
  type AutosaveController,
  type LocalDraft,
} from "@/hooks/autosave";
import { fr } from "@/lib/i18n/fr";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBriefStore, useBriefStoreApi } from "./BriefStoreProvider";

interface AutosaveApi {
  /** Envoi immédiat des modifications (« Enregistrer et continuer »). */
  saveNow: () => void;
  /** Pause pendant l'envoi du brief (attend la sauvegarde en cours). */
  suspend: () => Promise<void>;
  resume: () => void;
}

const AutosaveContext = createContext<AutosaveApi>({
  saveNow: () => {},
  suspend: async () => {},
  resume: () => {},
});

/** Force l'envoi immédiat des modifications (« Enregistrer et continuer »). */
export const useSaveNow = () => useContext(AutosaveContext).saveNow;
export const useAutosaveControl = () => useContext(AutosaveContext);

const browserEnv = () => ({
  fetch: window.fetch.bind(window),
  storage: window.localStorage,
  isOnline: () => navigator.onLine,
  sendBeacon: (url: string, body: Blob) => navigator.sendBeacon(url, body),
  now: () => new Date(),
});

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });

/**
 * Branche la sauvegarde automatique sur le brief affiché (layout de /b/{token}) et
 * propose de restaurer un brouillon local plus récent que la version serveur.
 */
export function BriefAutosave({ updatedAt, children }: { updatedAt: string; children: ReactNode }) {
  const api = useBriefStoreApi();
  const token = useBriefStore((s) => s.token);
  const saveState = useBriefStore((s) => s.saveState);
  // Brief envoyé : lecture seule, aucune sauvegarde.
  const isDraft = useBriefStore((s) => s.status === "DRAFT");
  const controller = useRef<AutosaveController | null>(null);

  // Lu au premier rendu, avant que la sauvegarde n'écrase la copie locale.
  const [draft, setDraft] = useState<LocalDraft | null>(() => {
    if (typeof window === "undefined") return null;
    const { data, completedSteps } = api.getState();
    const local = readLocalDraft(window.localStorage, token);
    return shouldOfferRestore(local, { data, completedSteps, updatedAt }) ? local : null;
  });
  // Le brouillon proposé est conservé tant que l'utilisateur n'a pas choisi.
  const offered = useRef(draft);

  useEffect(() => {
    if (!isDraft) return;
    const autosave = createAutosave(api, token, browserEnv());
    controller.current = autosave;
    const onOnline = () => autosave.online();
    const onHide = () => autosave.beacon();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") autosave.flush();
    };
    // Page restaurée depuis le cache du navigateur : la version locale peut être dépassée.
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", onHide);
    window.addEventListener("pageshow", onShow);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("pageshow", onShow);
      document.removeEventListener("visibilitychange", onVisibility);
      autosave.stop();
      controller.current = null;
    };
  }, [api, token, isDraft]);

  const restore = () => {
    const local = offered.current;
    if (local) {
      controller.current?.markOfflineSync();
      api.getState().restoreDraft(local);
    }
    setDraft(null);
  };

  const [control] = useState<AutosaveApi>(() => ({
    saveNow: () => controller.current?.flush(),
    suspend: async () => {
      await controller.current?.suspend();
    },
    resume: () => controller.current?.resume(),
  }));

  const blocked = saveState === "conflict" || saveState === "locked";

  return (
    <AutosaveContext.Provider value={control}>
      {children}

      <Dialog
        open={!!draft && isDraft && !blocked}
        onOpenChange={(open) => !open && setDraft(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{fr.save.restoreTitle}</DialogTitle>
            <DialogDescription>
              {draft ? fr.save.restoreText(formatDate(draft.changedAt)) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              {fr.save.discard}
            </Button>
            <Button onClick={restore}>{fr.save.restore}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={blocked}>
        <DialogContent
          hideClose
          onEscapeKeyDown={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>
              {saveState === "locked" ? fr.save.lockedTitle : fr.save.conflictTitle}
            </DialogTitle>
            <DialogDescription>
              {saveState === "locked" ? fr.save.lockedText : fr.save.conflictText}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => window.location.reload()}>
              <RefreshCw aria-hidden /> {fr.save.reload}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AutosaveContext.Provider>
  );
}
