import { Clock } from "lucide-react";
import { fr } from "@/lib/i18n/fr";
import { cn } from "@/lib/utils";

/** Barre de 6 px animée (transition de largeur de 500 ms). */
export function ProgressTrack({ percent, className }: { percent: number; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-label={fr.shell.progress}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1.5 overflow-hidden rounded-full bg-soft", className)}
    >
      <span
        className="block h-full rounded-full bg-primary transition-[width] duration-500 ease-(--ease-out-soft)"
        style={{ width: `${Math.max(percent, 3)}%` }}
      />
    </div>
  );
}

/** Bande sous l'en-tête : « Étape 3 sur 12 · Titre » et « ≈ 14 min restantes · 25 % ». */
export function ProgressBand({
  stepNumber,
  total,
  title,
  minutes,
  percent,
}: {
  stepNumber: number;
  total: number;
  title: string;
  minutes: number;
  percent: number;
}) {
  return (
    <div className="border-t border-line">
      <div className="mx-auto grid max-w-[1360px] gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate">
            <b className="font-semibold">{fr.shell.stepLabel(stepNumber)}</b> sur {total}
            <span className="hidden text-ink-2 sm:inline"> · {title}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-ink-2">
            <Clock className="size-3.5" aria-hidden />
            {fr.shell.remaining(minutes)} · {percent} %
          </span>
        </div>
        <ProgressTrack percent={percent} />
      </div>
    </div>
  );
}
