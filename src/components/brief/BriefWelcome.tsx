"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { STEPS } from "@/lib/brief/steps";
import { fr } from "@/lib/i18n/fr";
import { Button } from "@/components/ui/button";
import { useBriefStore, useBriefStoreApi } from "./BriefStoreProvider";
import { stepHref } from "./useBriefNav";
import { WelcomeView } from "./WelcomeView";

/** Page d'accueil du brief (/b/{token}) : Commencer ou Reprendre. */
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
    <WelcomeView
      homeHref={`/b/${token}`}
      cta={
        started ? (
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
        )
      }
    />
  );
}
