"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { progressSummary } from "@/lib/brief/progress";
import { STEPS } from "@/lib/brief/steps";
import { useBriefStore, useBriefStoreApi } from "./BriefStoreProvider";

/** Mobile (< 640 px) : une partie à la fois. Lu au moment de l'action, jamais au rendu. */
export const isMobileViewport = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 639.98px)").matches;

export const stepHref = (token: string, index: number) => `/b/${token}/${STEPS[index]?.slug ?? ""}`;

/** État des étapes, progression et minutes restantes (recalculés quand les réponses changent). */
export function useProgress(currentStep?: number) {
  const data = useBriefStore((s) => s.data);
  const completedSteps = useBriefStore((s) => s.completedSteps);
  return useMemo(
    () => progressSummary({ data, completedSteps, currentStep }),
    [data, completedSteps, currentStep],
  );
}

/**
 * Navigation entre étapes : chaque étape a sa propre URL (le bouton Retour du navigateur
 * fonctionne). `group` choisit la partie affichée sur mobile (ex. dernière partie de
 * l'étape précédente quand on recule).
 */
export function useGoToStep() {
  const router = useRouter();
  const api = useBriefStoreApi();
  return useCallback(
    (index: number, group = 0) => {
      const step = STEPS[index];
      if (!step) return;
      const { token, setGroup, setErrors } = api.getState();
      setErrors({});
      setGroup({ step: step.key, index: group });
      router.push(stepHref(token, index));
    },
    [api, router],
  );
}
