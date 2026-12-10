import Link from "next/link";
import type { ReactNode } from "react";
import { fr } from "@/lib/i18n/fr";

/** Logo BriefSite : carré violet + nom (+ accroche masquée sous 640 px). */
export function BrandMark({ href }: { href: string }) {
  return (
    <Link href={href} className="flex min-h-11 items-center gap-2.5 rounded-md">
      <span aria-hidden className="grid size-8 place-items-center rounded-[9px] bg-primary">
        <span className="size-3 rounded-[4px] bg-primary-foreground" />
      </span>
      <span className="grid leading-tight">
        <b className="text-[17px] font-bold tracking-tight">{fr.brand.name}</b>
        <small className="hidden text-[13px] text-ink-2 sm:block">{fr.brand.tagline}</small>
      </span>
    </Link>
  );
}

/** En-tête fixé en haut (64 px), commun aux pages du brief. */
export function BriefHeader({
  token,
  actions,
  below,
}: {
  token: string;
  actions?: ReactNode;
  /** Contenu collé sous l'en-tête (bande de progression). */
  below?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6">
        <BrandMark href={`/b/${token}`} />
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
      {below}
    </header>
  );
}
