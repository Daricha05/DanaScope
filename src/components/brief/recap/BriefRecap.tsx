"use client";

import {
  ArrowRight,
  Check,
  ChevronDown,
  ClipboardCheck,
  Download,
  FileJson,
  LoaderCircle,
  Pencil,
  Send,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { ApiError, IncompleteError, SubmitResponse } from "@/lib/api/brief";
import { validateAll } from "@/lib/brief/schema";
import { STEPS } from "@/lib/brief/steps";
import { summary, summaryCount } from "@/lib/brief/summary";
import type { BriefFileInfo, StepKey } from "@/lib/brief/types";
import { fr } from "@/lib/i18n/fr";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAutosaveControl } from "../BriefAutosave";
import { useBriefStore, useBriefStoreApi } from "../BriefStoreProvider";
import { stepHref } from "../useBriefNav";
import { exportUrl, JsonDialog } from "./JsonDialog";

type Missing = { key: StepKey; count: number }[];

/** Lien vers une étape qui affiche ses erreurs dès l'arrivée. */
export const checkHref = (token: string, index: number) => `${stepHref(token, index)}?verifier=1`;

/**
 * Récapitulatif (QUESTIONNAIRE.md §Récapitulatif) : 12 sections repliables, encadré JSON,
 * envoi du brief. `readOnly` : brief déjà envoyé (ni « Modifier » ni envoi).
 */
export function BriefRecap({ readOnly = false }: { readOnly?: boolean }) {
  const api = useBriefStoreApi();
  const router = useRouter();
  const autosave = useAutosaveControl();
  const token = useBriefStore((s) => s.token);
  const reference = useBriefStore((s) => s.reference);
  const data = useBriefStore((s) => s.data);
  const filesById = useBriefStore((s) => s.files);
  const [open, setOpen] = useState<Partial<Record<StepKey, boolean>>>({});
  const [missing, setMissing] = useState<Missing | null>(null);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const sections = useMemo(() => {
    const files: BriefFileInfo[] = Object.values(filesById).map((f) => ({
      id: f.id,
      originalName: f.name,
      mimeType: f.mimeType,
      sizeBytes: f.size,
      category: f.category,
    }));
    const invalid = validateAll(data);
    return STEPS.map((step, index) => {
      const rows = summary(step.key, data, files);
      return {
        step,
        index,
        rows,
        ...summaryCount(rows),
        errors: Object.keys(invalid[step.key] ?? {}).length,
      };
    });
  }, [data, filesById]);

  const toggle = (key: StepKey) => setOpen((o) => ({ ...o, [key]: !o[key] }));

  const submit = async () => {
    // Vérification locale d'abord (mêmes schémas que le serveur) : pas d'aller-retour inutile.
    const local = sections
      .filter((s) => s.errors > 0)
      .map((s) => ({ key: s.step.key, count: s.errors }));
    if (local.length > 0) {
      setMissing(local);
      return;
    }
    setSubmitting(true);
    await autosave.suspend();
    const { data: current, version, currentStep, completedSteps } = api.getState();
    try {
      const response = await fetch(`/api/b/${encodeURIComponent(token)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: current, version, currentStep, completedSteps }),
      });
      if (response.ok) {
        const { submittedAt } = (await response.json()) as SubmitResponse;
        api.getState().markSubmitted(submittedAt);
        router.replace(`/b/${token}/merci`);
        return;
      }
      const body = (await response.json().catch(() => null)) as ApiError | IncompleteError | null;
      if (body?.error.code === "INCOMPLETE") {
        setMissing((body as IncompleteError).error.steps);
      } else if (body?.error.code === "VERSION_CONFLICT" || body?.error.code === "BRIEF_LOCKED") {
        // Fenêtre bloquante « modifié ailleurs » / « déjà envoyé » (BriefAutosave).
        api.getState().setSaveState(body.error.code === "BRIEF_LOCKED" ? "locked" : "conflict");
        return;
      } else {
        toast.error(body?.error.message ?? fr.recap.submitError);
      }
    } catch {
      toast.error(fr.recap.submitError);
    }
    autosave.resume();
    setSubmitting(false);
  };

  const goToStep = (index: number) =>
    api.getState().setGroup({ step: STEPS[index]!.key, index: 0 });

  return (
    <div className="rounded-xl border bg-card shadow-card">
      <div className="flex gap-4 border-b border-line px-5 pt-6 pb-5 sm:px-8 sm:pt-8 sm:pb-6">
        <span
          aria-hidden
          className="hidden size-12 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary sm:grid"
        >
          <ClipboardCheck className="size-[22px]" />
        </span>
        <div className="grid min-w-0 gap-1.5">
          <p className="text-[13px] font-semibold text-primary">{fr.recap.eyebrow}</p>
          <h1 className="text-[clamp(22px,2.4vw,28px)] leading-tight font-bold tracking-tight text-balance">
            {fr.recap.title}
          </h1>
          <p className="text-ink-2">{readOnly ? fr.done.readOnly : fr.recap.intro}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 pt-4 sm:px-8">
        <Button
          variant="link"
          size="sm"
          onClick={() => setOpen(Object.fromEntries(STEPS.map((s) => [s.key, true])))}
        >
          {fr.recap.expandAll}
        </Button>
        <Button variant="link" size="sm" onClick={() => setOpen({})}>
          {fr.recap.collapseAll}
        </Button>
        <span className="ml-auto text-sm text-ink-2">{fr.recap.reference(reference)}</span>
      </div>

      <div className="grid gap-2.5 px-5 py-4 sm:px-8">
        {sections.map(({ step, index, rows, answered, total, errors }) => {
          const isOpen = !!open[step.key];
          const bodyId = `recap-${step.key}`;
          return (
            <section
              key={step.key}
              aria-labelledby={`${bodyId}-title`}
              className={cn(
                "rounded-lg border border-line transition-colors",
                isOpen && "border-line-strong",
              )}
            >
              <div className="flex items-center gap-2 p-2 sm:p-2.5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={bodyId}
                  onClick={() => toggle(step.key)}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md px-1.5 text-left hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full",
                      errors ? "bg-warn-soft text-warn" : "bg-ok-soft text-ok",
                    )}
                  >
                    {errors ? (
                      <TriangleAlert className="size-3.5" />
                    ) : (
                      <Check className="size-3.5" strokeWidth={3} />
                    )}
                  </span>
                  <span className="grid min-w-0 flex-1">
                    <b id={`${bodyId}-title`} className="truncate font-semibold">
                      {step.number}. {step.title}
                    </b>
                    <small className={cn("text-[13px]", errors ? "text-warn" : "text-ink-2")}>
                      {errors ? fr.recap.missing(errors) : fr.recap.answered(answered, total)}
                    </small>
                  </span>
                  <ChevronDown
                    aria-hidden
                    className={cn(
                      "size-[18px] shrink-0 text-ink-2 transition-transform motion-reduce:transition-none",
                      isOpen && "rotate-180",
                    )}
                  />
                </button>
                {readOnly ? null : (
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="shrink-0 max-sm:size-11 max-sm:px-0"
                  >
                    <Link
                      href={errors ? checkHref(token, index) : stepHref(token, index)}
                      onClick={() => goToStep(index)}
                      aria-label={fr.recap.editLabel(step.title)}
                    >
                      <Pencil aria-hidden />
                      <span className="max-sm:hidden">{fr.recap.edit}</span>
                    </Link>
                  </Button>
                )}
              </div>
              {isOpen ? (
                <dl id={bodyId} className="grid border-t border-line px-4 py-3 sm:px-5">
                  {rows.map((row) => (
                    <div
                      key={row.label}
                      className="grid gap-0.5 border-b border-dashed border-line py-2.5 last:border-b-0 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4"
                    >
                      <dt className="text-sm text-ink-2">{row.label}</dt>
                      <dd
                        className={cn(
                          "text-[15px] break-words whitespace-pre-line",
                          !row.value && "text-ink-2/80 italic",
                        )}
                      >
                        {row.value || fr.recap.empty}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div id={bodyId} hidden />
              )}
            </section>
          );
        })}
      </div>

      <div className="mx-5 mb-5 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-soft p-4 sm:mx-8">
        <div className="grid gap-0.5">
          <b className="flex items-center gap-2 font-semibold">
            <FileJson className="size-4 text-primary" aria-hidden /> {fr.recap.jsonTitle}
          </b>
          <p className="text-sm text-ink-2">{fr.recap.jsonText}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="ghost" size="sm">
            <a href={exportUrl(token, true)} download>
              <Download aria-hidden /> {fr.recap.download}
            </a>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setJsonOpen(true)}>
            <FileJson aria-hidden /> {fr.recap.view}
          </Button>
        </div>
      </div>

      {readOnly ? null : (
        <div className="flex flex-col-reverse gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-5">
          <Button asChild variant="ghost">
            <Link href={stepHref(token, 0)} onClick={() => goToStep(0)}>
              <Pencil aria-hidden /> {fr.recap.editAnswers}
            </Link>
          </Button>
          <Button onClick={submit} disabled={submitting}>
            {submitting ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden /> {fr.recap.submitting}
              </>
            ) : (
              <>
                <Send aria-hidden /> {fr.recap.submit}
              </>
            )}
          </Button>
        </div>
      )}

      <Dialog open={!!missing} onOpenChange={(o) => !o && setMissing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TriangleAlert className="size-[18px] text-warn" aria-hidden />{" "}
              {fr.recap.missingTitle}
            </DialogTitle>
            <DialogDescription>{fr.recap.missingText}</DialogDescription>
          </DialogHeader>
          <ul className="grid gap-1">
            {missing?.map(({ key, count }) => {
              const index = STEPS.findIndex((s) => s.key === key);
              const step = STEPS[index];
              if (!step) return null;
              return (
                <li key={key}>
                  <Link
                    href={checkHref(token, index)}
                    onClick={() => goToStep(index)}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-md px-3 py-2 hover:bg-soft focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="font-medium text-primary">
                      {fr.recap.missingStep(step.number, step.title)}
                    </span>
                    <span className="flex items-center gap-1.5 text-sm text-warn">
                      {fr.recap.missingCount(count)} <ArrowRight className="size-4" aria-hidden />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>

      <JsonDialog token={token} open={jsonOpen} onOpenChange={setJsonOpen} />
    </div>
  );
}
