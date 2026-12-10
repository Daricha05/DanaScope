"use client";

import { LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { STEPS, TOTAL_STEPS } from "@/lib/brief/steps";
import { fr } from "@/lib/i18n/fr";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { BriefHeader } from "./BriefHeader";
import { useBriefStore } from "./BriefStoreProvider";
import { HelpPanel } from "./HelpPanel";
import { ProgressBand } from "./ProgressBar";
import { SaveIndicator } from "./SaveIndicator";
import { StepNav } from "./StepNav";
import { useProgress } from "./useBriefNav";

/**
 * Coquille du questionnaire (DESIGN_SYSTEM.md §5) :
 * ≥ 1280 px : étapes 248 · carte · aide 272 ; 1024-1279 : étapes 232 · carte ;
 * < 1024 : une colonne, étapes dans un tiroir ; < 640 : pied de carte fixé (géré par StepScreen).
 */
export function BriefShell({ stepIndex, children }: { stepIndex: number; children: ReactNode }) {
  const token = useBriefStore((s) => s.token);
  const { statuses, percent, minutes } = useProgress(stepIndex);
  const [drawer, setDrawer] = useState(false);
  const step = STEPS[stepIndex]!;
  const pauseHref = `/b/${token}/pause`;

  return (
    <div className="min-h-dvh">
      <BriefHeader
        token={token}
        actions={
          <>
            <SaveIndicator className="hidden min-[860px]:inline-flex" />
            <Button asChild variant="ghost" size="sm" className="max-lg:size-11 max-lg:px-0">
              <Link href={pauseHref} aria-label={fr.shell.quit}>
                <LogOut aria-hidden />
                <span className="hidden lg:inline">{fr.shell.quit}</span>
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label={fr.shell.menu}
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
            >
              <Menu aria-hidden />
            </Button>
          </>
        }
        below={
          <ProgressBand
            stepNumber={step.number}
            total={TOTAL_STEPS}
            title={step.title}
            minutes={minutes}
            percent={percent}
          />
        }
      />

      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-6 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[232px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)_272px]">
        <aside className="hidden lg:block">
          <div className="sticky top-[140px]">
            <StepNav statuses={statuses} />
          </div>
        </aside>
        <main className="min-w-0">{children}</main>
        <aside className="hidden xl:block">
          <div className="sticky top-[140px]">
            <HelpPanel help={step.help} />
          </div>
        </aside>
      </div>

      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left">
          <SheetTitle className="pr-12 text-lg font-bold">{fr.shell.drawerTitle}</SheetTitle>
          <SheetDescription className="sr-only">{fr.shell.drawerDescription}</SheetDescription>
          <StepNav statuses={statuses} onNavigate={() => setDrawer(false)} />
          <Button asChild variant="ghost" size="sm" className="w-full">
            <Link href={pauseHref} onClick={() => setDrawer(false)}>
              <LogOut aria-hidden /> {fr.shell.quit}
            </Link>
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}
