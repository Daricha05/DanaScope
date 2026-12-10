"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { getIn } from "@/lib/brief/path";
import type { BriefData } from "@/lib/brief/types";
import {
  createBriefStore,
  type BriefState,
  type BriefStore,
  type BriefStoreInit,
} from "@/stores/briefStore";

const BriefStoreContext = createContext<BriefStore | null>(null);

/** Crée le store d'un brief à partir de son état initial et le rend disponible aux champs. */
export function BriefStoreProvider({
  children,
  ...init
}: BriefStoreInit & { children: ReactNode }) {
  const [store] = useState(() => createBriefStore(init));
  return <BriefStoreContext.Provider value={store}>{children}</BriefStoreContext.Provider>;
}

export function useBriefStoreApi(): BriefStore {
  const store = useContext(BriefStoreContext);
  if (!store) throw new Error("useBriefStore must be used inside <BriefStoreProvider>");
  return store;
}

/** Sélecteur générique sur l'état du brief. */
export function useBriefStore<T>(selector: (state: BriefState) => T): T {
  return useStore(useBriefStoreApi(), selector);
}

/**
 * Valeur d'un champ. Le sélecteur par chemin évite de re-rendre tout le formulaire à
 * chaque frappe : seules les données sont copiées le long du chemin modifié.
 */
export function useBriefValue<T>(path: string): T {
  return useBriefStore((s) => getIn(s.data, path) as T);
}

/** Valeur dérivée de l'ensemble des réponses (conditions d'affichage, options dynamiques). */
export function useBriefData<T>(selector: (data: BriefData) => T): T {
  return useBriefStore((s) => selector(s.data));
}

export function useBriefError(path: string): string | undefined {
  return useBriefStore((s) => s.errors[path]);
}

export function useBriefSet(): BriefState["set"] {
  return useBriefStore((s) => s.set);
}
