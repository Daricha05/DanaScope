"use client";

import { Check, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { STEPS } from "@/lib/brief/steps";
import type { StepStatus } from "@/lib/brief/types";
import { fr } from "@/lib/i18n/fr";
import { cn } from "@/lib/utils";
import { useBriefStore, useBriefStoreApi } from "./BriefStoreProvider";
import { iconByName } from "./icons";
import { stepHref } from "./useBriefNav";

const STATUS_TEXT: Partial<Record<StepStatus, string>> = {
  done: fr.shell.statusDone,
  warning: fr.shell.statusWarning,
};

/**
 * Navigation libre entre les étapes (barre latérale et tiroir). Pastille de 28 px :
 * icône de l'étape, coche verte si terminée, triangle ambre si à compléter, violet si en cours.
 */
export function StepNav({
  statuses,
  onNavigate,
}: {
  statuses: StepStatus[];
  onNavigate?: () => void;
}) {
  const token = useBriefStore((s) => s.token);
  const api = useBriefStoreApi();

  return (
    <nav aria-label={fr.shell.stepsNav}>
      <ol className="grid gap-0.5">
        {STEPS.map((step, i) => {
          const status = statuses[i] ?? "todo";
          const Icon = iconByName(step.icon);
          const current = status === "current";
          return (
            <li key={step.key}>
              <Link
                href={stepHref(token, i)}
                aria-current={current ? "step" : undefined}
                onClick={() => {
                  api.getState().setErrors({});
                  api.getState().setGroup({ step: step.key, index: 0 });
                  onNavigate?.();
                }}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-md px-2.5 py-1.5 text-[15px] text-ink transition-colors hover:bg-soft",
                  current && "bg-card font-semibold shadow-card hover:bg-card",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-lg border border-line-strong bg-card text-ink-2",
                    status === "done" && "border-ok bg-ok text-white",
                    status === "warning" && "border-warn bg-warn-soft text-warn",
                    current && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {status === "done" ? (
                    <Check className="size-3.5" strokeWidth={3} />
                  ) : status === "warning" ? (
                    <TriangleAlert className="size-3.5" />
                  ) : (
                    <Icon className="size-[15px]" />
                  )}
                </span>
                <span className="grid leading-tight">
                  <small className="text-xs font-medium text-ink-2">
                    {fr.shell.stepLabel(step.number)}
                  </small>
                  {step.short}
                  {STATUS_TEXT[status] ? (
                    <span className="sr-only"> ({STATUS_TEXT[status]})</span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
