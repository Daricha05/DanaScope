"use client";

import { Cloud, CloudAlert, CloudCheck, CloudOff, LoaderCircle } from "lucide-react";
import { fr } from "@/lib/i18n/fr";
import { cn } from "@/lib/utils";
import { useBriefStore } from "./BriefStoreProvider";

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/**
 * Pastille d'état de la sauvegarde automatique (masquée sous 860 px, sauf hors ligne ou
 * en cas d'échec : elle reste alors visible, réduite à son icône sur petit écran).
 */
export function SaveIndicator({ className }: { className?: string }) {
  const state = useBriefStore((s) => s.saveState);
  const savedAt = useBriefStore((s) => s.savedAt);
  const alert = state === "offline" || state === "error";

  const [Icon, label] =
    state === "saving"
      ? [LoaderCircle, fr.save.saving]
      : state === "saved" && savedAt
        ? [CloudCheck, fr.save.saved(time(savedAt))]
        : state === "offline"
          ? [CloudOff, fr.save.offline]
          : state === "error" || state === "conflict" || state === "locked"
            ? [CloudAlert, fr.save.error]
            : [Cloud, fr.save.idle];

  return (
    <span
      role="status"
      data-state={state}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full bg-soft px-3 text-[13px] font-medium text-ink-2",
        className,
        alert &&
          "inline-flex bg-warn-soft text-warn max-[859px]:size-11 max-[859px]:justify-center max-[859px]:px-0",
      )}
    >
      <Icon className={cn("size-3.5", state === "saving" && "animate-spin")} aria-hidden />
      <span className={cn(alert && "max-[859px]:sr-only")}>{label}</span>
    </span>
  );
}
