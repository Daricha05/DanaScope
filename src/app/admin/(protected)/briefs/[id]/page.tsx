import { ArrowLeft, Download, ExternalLink, FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Button } from "@/components/ui/button";
import { NOT_ANSWERED } from "@/lib/brief/cdc";
import { fr } from "@/lib/i18n/fr";
import { getBriefCdc } from "@/server/admin";

const t = fr.admin.cdc;
/** Une seule lecture (et une seule série d'URL signées) par requête. */
const load = cache(getBriefCdc);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const found = await load((await params).id);
  return { title: found?.cdc.company ?? "Brief" };
}

/** Cahier des charges d'un client, avec export PDF et Word. */
export default async function BriefCdcPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await load(id);
  if (!found) notFound();
  const { cdc, token } = found;
  const exportHref = (format: "pdf" | "docx") => `/api/admin/briefs/${id}/cdc?format=${format}`;
  const meta: [string, string][] = [
    [t.reference, cdc.reference],
    [t.status, `${cdc.statusLabel} · ${t.progress(cdc.progress)}`],
    [t.contact, [cdc.contact.name, cdc.contact.email, cdc.contact.phone].filter(Boolean).join(" · ") || NOT_ANSWERED],
  ];

  return (
    <div className="grid gap-6">
      <Link href="/admin" className="flex w-fit items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {t.back}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1">
          <p className="text-sm font-semibold text-primary">Cahier des charges</p>
          <h1 className="text-2xl font-bold tracking-tight">{cdc.company}</h1>
          <p className="text-sm text-ink-2">{cdc.dateLabel}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <a href={exportHref("pdf")} download>
              <Download aria-hidden /> {t.pdf}
            </a>
          </Button>
          <Button asChild variant="ghost">
            <a href={exportHref("docx")} download>
              <FileText aria-hidden /> {t.docx}
            </a>
          </Button>
          <Button asChild variant="ghost">
            <a href={`/b/${token}/recapitulatif`} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden /> {t.clientView}
            </a>
          </Button>
        </div>
      </div>

      <dl className="grid gap-2 rounded-xl bg-primary-soft p-4 text-[15px] sm:grid-cols-3">
        {meta.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-ink-2">{label}</dt>
            <dd className="font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>

      {cdc.sections.map((section) => (
        <section key={section.number} className="rounded-xl border bg-card shadow-card">
          <h2 className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-3 text-lg font-bold tracking-tight">
            <span>
              {section.number}. {section.title}
            </span>
            <span className="text-[13px] font-normal text-ink-2">
              {t.answered(section.answered, section.total)}
            </span>
          </h2>
          <dl className="divide-y">
            {section.rows.map((row) => (
              <div key={row.label} className="grid gap-1 px-5 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-4">
                <dt className="text-[14px] text-ink-2">{row.label}</dt>
                <dd
                  className={
                    row.value === NOT_ANSWERED
                      ? "text-[15px] text-ink-2 italic"
                      : "text-[15px] break-words whitespace-pre-line"
                  }
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <section className="rounded-xl border bg-card shadow-card">
        <h2 className="border-b px-5 py-3 text-lg font-bold tracking-tight">{t.files}</h2>
        {cdc.files.length === 0 ? (
          <p className="px-5 py-4 text-ink-2">{t.noFiles}</p>
        ) : (
          <ul className="divide-y">
            {cdc.files.map((file) => (
              <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{file.name}</p>
                  <p className="text-[13px] text-ink-2">
                    {file.category} · {file.size}
                  </p>
                </div>
                {file.url ? (
                  <Button asChild variant="ghost" size="sm">
                    <a href={file.url} aria-label={`${t.download} ${file.name}`}>
                      <Download aria-hidden /> {t.download}
                    </a>
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
