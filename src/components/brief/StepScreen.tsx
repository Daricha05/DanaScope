"use client";

import { ArrowLeft, ArrowRight, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { validateGroup, validateStep } from "@/lib/brief/schema";
import { isPathInField, STEPS, TOTAL_STEPS } from "@/lib/brief/steps";
import type { FieldErrors } from "@/lib/brief/types";
import { fr } from "@/lib/i18n/fr";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useSaveNow } from "./BriefAutosave";
import { useBriefStore, useBriefStoreApi } from "./BriefStoreProvider";
import { fieldIds } from "./fields";
import { iconByName } from "./icons";
import { STEP_GROUPS } from "./steps";
import { isMobileViewport, useGoToStep } from "./useBriefNav";

const FOCUSABLE =
  "input:not([type=hidden]):not(:disabled), select, textarea, button:not(:disabled)";
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** En-tête fixe + bande de progression. */
const HEADER_OFFSET = 132;

const isShown = (el: Element) => el.getClientRects().length > 0;

/** Fait défiler jusqu'au premier champ en erreur (ordre du document) et lui donne le focus. */
function focusFirstError(form: HTMLElement | null, errors: FieldErrors) {
  if (!form) return;
  const containers = Object.keys(errors)
    .map((path) => ({ path, el: form.querySelector(`[data-path="${CSS.escape(path)}"]`) }))
    .filter((x): x is { path: string; el: Element } => !!x.el && isShown(x.el))
    .sort((a, b) =>
      a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
  const first = containers[0];
  if (!first) return;
  const byId = document.getElementById(fieldIds(first.path).id);
  const target =
    byId && byId.matches(FOCUSABLE)
      ? byId
      : (byId ?? first.el).querySelector<HTMLElement>(FOCUSABLE);
  first.el.scrollIntoView({
    block: "center",
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
  target?.focus({ preventScroll: true });
}

/** Une étape : en-tête de carte, parties, encadré d'erreurs, pied (fixé en bas sur mobile). */
export function StepScreen({ stepIndex }: { stepIndex: number }) {
  const step = STEPS[stepIndex]!;
  const groups = STEP_GROUPS[step.key];
  const api = useBriefStoreApi();
  const goTo = useGoToStep();
  const saveNow = useSaveNow();
  const router = useRouter();
  const position = useBriefStore((s) => s.group);
  const hasErrors = useBriefStore((s) => Object.keys(s.errors).length > 0);
  const cardRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const total = step.groups.length;
  const active = position?.step === step.key ? Math.min(position.index, total - 1) : 0;
  const isLastStep = stepIndex === TOTAL_STEPS - 1;
  const Icon = iconByName(step.icon);

  // Arrivée sur l'étape (lien, tiroir, bouton Retour du navigateur) : reprise + erreurs
  // effacées, sauf depuis le récapitulatif (`?verifier=1`) : les erreurs s'affichent aussitôt.
  const check = useSearchParams().has("verifier");
  useEffect(() => {
    const { setCurrentStep, setErrors, setGroup, data } = api.getState();
    setCurrentStep(stepIndex);
    if (!check) {
      setErrors({});
      return;
    }
    const errors = validateStep(step.key, data);
    if (Object.keys(errors).length === 0) return;
    if (isMobileViewport()) {
      const first = step.groups.findIndex((g) =>
        Object.keys(errors).some((path) => g.fields.some((f) => isPathInField(path, f))),
      );
      if (first >= 0) setGroup({ step: step.key, index: first });
    }
    setErrors(errors);
    setTimeout(() => focusFirstError(formRef.current, errors), 120);
  }, [api, stepIndex, check, step]);

  const scrollToCard = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;
    const top = card.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
    window.scrollTo({
      top: Math.max(top, 0),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  const showGroup = (index: number) => {
    api.getState().setErrors({});
    api.getState().setGroup({ step: step.key, index });
    scrollToCard();
  };

  const showErrors = (errors: FieldErrors) => {
    api.getState().setErrors(errors);
    // Laisser React afficher les messages (et la bonne partie sur mobile) avant le focus.
    setTimeout(() => focusFirstError(formRef.current, errors), 60);
  };

  const onContinue = () => {
    const { data, completeStep, setErrors, setGroup } = api.getState();
    const mobile = isMobileViewport();

    // Mobile : « Continuer » valide seulement la partie affichée.
    if (mobile && active < total - 1) {
      const errors = validateGroup(step.key, active, data);
      if (Object.keys(errors).length > 0) showErrors(errors);
      else showGroup(active + 1);
      return;
    }

    const errors = validateStep(step.key, data);
    const count = Object.keys(errors).length;
    if (count > 0) {
      toast.error(fr.step.errorsToast(count));
      if (mobile) {
        const first = step.groups.findIndex((g) =>
          Object.keys(errors).some((path) => g.fields.some((f) => isPathInField(path, f))),
        );
        if (first >= 0 && first !== active) setGroup({ step: step.key, index: first });
      }
      showErrors(errors);
      return;
    }

    setErrors({});
    completeStep(step.key);
    saveNow(); // « Enregistrer et continuer » : sauvegarde immédiate, sans attendre le délai.
    toast.success(fr.step.saved(step.number));
    if (isLastStep) router.push(`/b/${api.getState().token}/recapitulatif`);
    else goTo(stepIndex + 1);
  };

  const onPrevious = () => {
    if (isMobileViewport() && active > 0) {
      showGroup(active - 1);
      return;
    }
    const previous = STEPS[stepIndex - 1];
    if (previous) goTo(stepIndex - 1, isMobileViewport() ? previous.groups.length - 1 : 0);
  };

  const continueLabel = isLastStep ? fr.step.saveAndRecap : fr.step.saveAndContinue;
  const activeGroup = step.groups[active];

  return (
    <div ref={cardRef} className="rounded-xl border bg-card shadow-card max-sm:mb-24">
      <div className="flex gap-4 px-5 pt-6 sm:border-b sm:border-line sm:px-8 sm:pt-8 sm:pb-6">
        <span
          aria-hidden
          className="hidden size-12 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary sm:grid"
        >
          <Icon className="size-[22px]" />
        </span>
        <div className="grid min-w-0 gap-1.5">
          <p className="text-[13px] font-semibold text-primary">
            {fr.shell.stepOf(step.number, TOTAL_STEPS)}
          </p>
          <h1 className="text-[clamp(22px,2.4vw,28px)] leading-tight font-bold tracking-tight text-balance">
            {step.title}
          </h1>
          <p className="text-ink-2 max-sm:line-clamp-2 max-sm:text-[15px]">{step.intro}</p>
        </div>
      </div>

      {total > 1 && activeGroup ? (
        <div
          className="mt-4 grid gap-2 px-5 sm:hidden"
          aria-label={fr.step.partsLabel}
          role="group"
        >
          <div className="flex gap-1.5" aria-hidden>
            {step.groups.map((g, i) => (
              <span
                key={g.title}
                className={cn(
                  "h-1.5 flex-1 rounded-full bg-soft",
                  i < active && "bg-primary-line",
                  i === active && "bg-primary",
                )}
              />
            ))}
          </div>
          <small className="text-[13px] font-medium text-ink-2">
            {fr.step.part(active + 1, total, activeGroup.title)}
          </small>
        </div>
      ) : null}

      {hasErrors ? (
        <div
          role="alert"
          className="mx-5 mt-5 flex items-center gap-2 rounded-lg border border-err/30 bg-err-soft px-4 py-3 text-[15px] font-medium text-err sm:mx-8"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden /> {fr.step.errorSummary}
        </div>
      ) : null}

      <form
        ref={formRef}
        key={`${step.key}-${active}`}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onContinue();
        }}
        className="animate-step-in px-5 pt-2 sm:px-8 sm:pt-4"
      >
        {step.groups.map((group, i) => {
          const Group = groups[i];
          if (!Group) return null;
          return (
            <section
              key={group.title}
              aria-labelledby={`group-${step.key}-${i}`}
              className={cn(
                "grid grid-cols-1 gap-[18px] border-t border-dashed border-line py-[22px] first:border-t-0",
                i !== active && "max-sm:hidden",
                "max-sm:border-t-0",
              )}
            >
              <div className="grid gap-1">
                <h2
                  id={`group-${step.key}-${i}`}
                  className={cn("text-lg font-bold tracking-tight", total > 1 && "max-sm:sr-only")}
                >
                  {group.title}
                </h2>
                {group.description ? (
                  <p className="text-sm text-ink-2">{group.description}</p>
                ) : null}
              </div>
              <Group />
            </section>
          );
        })}
        <button type="submit" hidden tabIndex={-1} />
      </form>

      <div
        className={cn(
          "flex items-center justify-between gap-3 border-t border-line px-5 py-4 sm:px-8 sm:py-5",
          "max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-30 max-sm:bg-card max-sm:pb-[calc(12px+env(safe-area-inset-bottom))] max-sm:shadow-[0_-4px_16px_rgb(15_23_42/0.06)]",
        )}
      >
        <Button
          variant="ghost"
          onClick={onPrevious}
          disabled={stepIndex === 0 && active === 0}
          className="max-[399px]:size-11 max-[399px]:px-0"
        >
          <ArrowLeft aria-hidden /> <span className="max-[399px]:sr-only">{fr.step.previous}</span>
        </Button>
        <Button onClick={onContinue} className="max-sm:flex-1">
          {active < total - 1 ? (
            <>
              <span className="sm:hidden">{fr.step.continue}</span>
              <span className="max-sm:hidden">{continueLabel}</span>
            </>
          ) : (
            continueLabel
          )}
          <ArrowRight aria-hidden />
        </Button>
      </div>
    </div>
  );
}
