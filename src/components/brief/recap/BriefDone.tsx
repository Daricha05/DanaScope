"use client";

import { CircleCheck, Download, FileJson } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fr } from "@/lib/i18n/fr";
import { Button } from "@/components/ui/button";
import { BriefHeader } from "../BriefHeader";
import { useBriefStore } from "../BriefStoreProvider";
import { exportUrl, JsonDialog } from "./JsonDialog";

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }) : "";

/** Confirmation après l'envoi (texte exact de QUESTIONNAIRE.md §Confirmation). */
export function BriefDone() {
  const token = useBriefStore((s) => s.token);
  const reference = useBriefStore((s) => s.reference);
  const company = useBriefStore((s) => s.data.company.brand_name || s.data.company.legal_name);
  const submittedAt = useBriefStore((s) => s.submittedAt);
  const [jsonOpen, setJsonOpen] = useState(false);

  const facts = [
    [fr.done.reference, reference],
    [fr.done.company, company],
    [fr.done.date, formatDate(submittedAt)],
  ] as const;

  return (
    <div className="min-h-dvh">
      <BriefHeader token={token} />
      <main className="mx-auto max-w-[600px] px-4 py-12 sm:py-20">
        <div className="grid animate-step-in justify-items-center gap-5 rounded-xl border bg-card p-6 text-center shadow-card sm:p-10">
          <span
            aria-hidden
            className="grid size-[72px] place-items-center rounded-full bg-ok-soft text-ok"
          >
            <CircleCheck className="size-9" />
          </span>
          <h1 className="text-[clamp(24px,2.8vw,32px)] font-bold tracking-tight text-balance">
            {fr.done.title}
          </h1>
          <p className="text-lg font-medium">{fr.done.lead}</p>
          {fr.done.text.map((p) => (
            <p key={p} className="text-ink-2">
              {p}
            </p>
          ))}
          <dl className="grid w-full gap-2 rounded-lg bg-soft p-4 text-left text-[15px]">
            {facts.map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
                <dt className="text-ink-2">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex w-full flex-col justify-center gap-2 sm:flex-row">
            <Button asChild>
              <a href={exportUrl(token, true)} download>
                <Download aria-hidden /> {fr.done.download}
              </a>
            </Button>
            <Button variant="ghost" onClick={() => setJsonOpen(true)}>
              <FileJson aria-hidden /> {fr.done.view}
            </Button>
          </div>
          <Button asChild variant="link" size="sm">
            <Link href={`/b/${token}/recapitulatif`}>{fr.done.recap}</Link>
          </Button>
        </div>
      </main>
      <JsonDialog token={token} open={jsonOpen} onOpenChange={setJsonOpen} />
    </div>
  );
}
