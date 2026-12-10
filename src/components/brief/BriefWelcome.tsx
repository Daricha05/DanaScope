"use client";

import { ArrowRight, Check, CloudCheck, ListChecks, Sparkles, Timer } from "lucide-react";
import Link from "next/link";
import { STEPS } from "@/lib/brief/steps";
import { fr } from "@/lib/i18n/fr";
import { Button } from "@/components/ui/button";
import { BriefHeader } from "./BriefHeader";
import { useBriefStore, useBriefStoreApi } from "./BriefStoreProvider";
import { stepHref } from "./useBriefNav";

const FACTS = [
  { icon: ListChecks, text: fr.welcome.factSteps },
  { icon: Timer, text: fr.welcome.factDuration },
  { icon: CloudCheck, text: fr.welcome.factSave },
] as const;

/** Page d'accueil du brief (/b/{token}). */
export function BriefWelcome() {
  const token = useBriefStore((s) => s.token);
  const currentStep = useBriefStore((s) => s.currentStep);
  const started = useBriefStore((s) => s.completedSteps.length > 0 || s.currentStep > 0);
  const api = useBriefStoreApi();
  /** Lien (fonctionne avant l'hydratation et sans JS), partie 1 de l'étape. */
  const startAt = (index: number) => ({
    href: stepHref(token, index),
    onClick: () => api.getState().setGroup({ step: STEPS[index]!.key, index: 0 }),
  });

  return (
    <div className="min-h-dvh">
      <BriefHeader token={token} />
      <main className="mx-auto grid max-w-[1080px] grid-cols-1 items-start gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
        <div className="grid animate-step-in gap-6">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-[13px] font-semibold text-primary">
            <Sparkles className="size-3.5" aria-hidden /> {fr.welcome.kicker}
          </span>
          <h1 className="text-[clamp(30px,4.4vw,46px)] leading-[1.1] font-bold tracking-tight text-balance">
            {fr.welcome.title}
          </h1>
          <p className="max-w-[60ch] text-lg text-ink-2">{fr.welcome.lead}</p>
          <ul className="grid gap-3">
            {FACTS.map(({ icon: Icon, text }) => (
              <li key={text[0]} className="flex items-center gap-3 text-[15px]">
                <span
                  aria-hidden
                  className="grid size-9 place-items-center rounded-lg bg-card text-primary shadow-card"
                >
                  <Icon className="size-[18px]" />
                </span>
                <span>
                  <b className="font-semibold">{text[0]}</b>
                  {text[1]}
                </span>
              </li>
            ))}
          </ul>
          <div className="grid gap-2">
            {started ? (
              <>
                <Button asChild size="lg" className="w-fit max-sm:w-full">
                  <Link {...startAt(currentStep)}>
                    {fr.welcome.resume} <ArrowRight aria-hidden />
                  </Link>
                </Button>
                <p className="text-sm text-ink-2">{fr.welcome.draftInfo(currentStep + 1)}</p>
              </>
            ) : (
              <Button asChild size="lg" className="w-fit max-sm:w-full">
                <Link {...startAt(0)}>
                  {fr.welcome.start} <ArrowRight aria-hidden />
                </Link>
              </Button>
            )}
          </div>
        </div>

        <aside className="grid gap-4 rounded-xl border bg-card p-6 shadow-card">
          <h2 className="text-lg font-bold tracking-tight">{fr.welcome.prepTitle}</h2>
          <ul className="grid gap-2.5">
            {fr.welcome.prep.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[15px]">
                <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden /> {item}
              </li>
            ))}
          </ul>
          <p className="text-sm text-ink-2">{fr.welcome.prepNote}</p>
        </aside>
      </main>
    </div>
  );
}
