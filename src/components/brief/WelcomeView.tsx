import { Check, CloudCheck, ListChecks, Sparkles, Timer } from "lucide-react";
import type { ReactNode } from "react";
import { fr } from "@/lib/i18n/fr";
import { BrandMark } from "./BriefHeader";

const FACTS = [
  { icon: ListChecks, text: fr.welcome.factSteps },
  { icon: Timer, text: fr.welcome.factDuration },
  { icon: CloudCheck, text: fr.welcome.factSave },
] as const;

/**
 * Écran d'accueil du questionnaire (prototype : écran « welcome »), commun à `/` et à
 * `/b/{token}`. Seul le bouton d'action change : créer un brief ou reprendre le sien.
 */
export function WelcomeView({ homeHref, cta }: { homeHref: string; cta: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6">
          <BrandMark href={homeHref} />
        </div>
      </header>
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
          <div className="grid gap-2">{cta}</div>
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
