"use client";

import { Cloud, CloudCheck, CloudOff, LoaderCircle } from "lucide-react";
import { fr } from "@/lib/i18n/fr";
import { cn } from "@/lib/utils";
import { useBriefStore } from "./BriefStoreProvider";

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** Pastille d'état de la sauvegarde (la sauvegarde automatique arrive en M5). */
export function SaveIndicator({ className }: { className?: string }) {
  const state = useBriefStore((s) => s.saveState);
  const savedAt = useBriefStore((s) => s.savedAt);
  return (
    <span
      aria-live="polite"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full bg-soft px-3 text-[13px] font-medium text-ink-2",
        state === "offline" && "bg-warn-soft text-warn",
        className,
      )}
    >
      {state === "saving" ? (
        <>
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> {fr.save.saving}
        </>
      ) : state === "saved" && savedAt ? (
        <>
          <CloudCheck className="size-3.5" aria-hidden /> {fr.save.saved(time(savedAt))}
        </>
      ) : state === "offline" ? (
        <>
          <CloudOff className="size-3.5" aria-hidden /> {fr.save.offline}
        </>
      ) : (
        <>
          <Cloud className="size-3.5" aria-hidden /> {fr.save.idle}
        </>
      )}
    </span>
  );
}
