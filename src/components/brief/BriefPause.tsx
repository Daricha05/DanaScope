"use client";

import { ArrowRight, CloudCheck } from "lucide-react";
import Link from "next/link";
import { STEPS } from "@/lib/brief/steps";
import { fr } from "@/lib/i18n/fr";
import { Button } from "@/components/ui/button";
import { BriefHeader } from "./BriefHeader";
import { useBriefStore } from "./BriefStoreProvider";
import { ProgressTrack } from "./ProgressBar";
import { ResumeLinkForm } from "./ResumeLinkForm";
import { stepHref, useProgress } from "./useBriefNav";

/** « Votre progression est enregistrée » (après « Quitter et reprendre plus tard »). */
export function BriefPause() {
  const token = useBriefStore((s) => s.token);
  const currentStep = useBriefStore((s) => s.currentStep);
  const { percent } = useProgress();
  const step = STEPS[currentStep] ?? STEPS[0]!;

  return (
    <div className="min-h-dvh">
      <BriefHeader token={token} />
      <main className="mx-auto max-w-[560px] px-4 py-12 sm:py-20">
        <div className="grid animate-step-in justify-items-center gap-5 rounded-xl border bg-card p-6 text-center shadow-card sm:p-10">
          <span
            aria-hidden
            className="grid size-16 place-items-center rounded-full bg-ok-soft text-ok"
          >
            <CloudCheck className="size-7" />
          </span>
          <h1 className="text-[clamp(22px,2.4vw,28px)] font-bold tracking-tight text-balance">
            {fr.pause.title}
          </h1>
          <p className="text-ink-2">{fr.pause.text}</p>
          <div className="grid w-full gap-2 rounded-lg bg-soft p-4 text-left text-sm">
            <span className="font-medium">{fr.pause.status(step.number, step.title)}</span>
            <ProgressTrack percent={percent} className="bg-card" />
            <small className="text-ink-2">{fr.pause.percent(percent)}</small>
          </div>
          {/* La partie mobile en cours est conservée dans le store. */}
          <Button asChild className="max-sm:w-full">
            <Link href={stepHref(token, currentStep)}>
              {fr.pause.resume} <ArrowRight aria-hidden />
            </Link>
          </Button>
          <div className="w-full border-t border-line pt-5">
            <ResumeLinkForm />
          </div>
        </div>
      </main>
    </div>
  );
}
