import { Search } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fr } from "@/lib/i18n/fr";
import { cn } from "@/lib/utils";
import { countBriefs, listBriefs, type BriefTab } from "@/server/admin";
import { appUrl } from "@/server/email";

export const metadata = { title: fr.admin.list.title };

const t = fr.admin.list;
const TABS: BriefTab[] = ["envoyes", "en-cours"];

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(date);

/** Liste des briefs : onglets « Envoyés » / « En cours », recherche. */
export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ onglet?: string; q?: string }>;
}) {
  const params = await searchParams;
  const tab: BriefTab = params.onglet === "en-cours" ? "en-cours" : "envoyes";
  const q = params.q?.trim() ?? "";
  const [briefs, counts] = await Promise.all([listBriefs(tab, q), countBriefs()]);
  const tabHref = (key: BriefTab) => `/admin?onglet=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">{t.title}</h1>
        <div className="grid gap-0.5 text-sm">
          <span className="font-semibold">{t.shareTitle}</span>
          <code className="w-fit rounded bg-soft px-2 py-1 text-[13px]">{appUrl()}/</code>
          <span className="text-ink-2">{t.shareText}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={t.title} className="flex gap-1 rounded-lg bg-soft p-1">
          {TABS.map((key) => (
            <Link
              key={key}
              href={tabHref(key)}
              aria-current={key === tab ? "page" : undefined}
              className={cn(
                "rounded-md px-4 py-2.5 text-[15px] font-medium",
                key === tab ? "bg-card text-ink shadow-card" : "text-ink-2 hover:text-ink",
              )}
            >
              {t.tabs[key]} <span className="text-ink-2">({counts[key]})</span>
            </Link>
          ))}
        </nav>
        <form role="search" className="flex w-full gap-2 sm:w-auto">
          <input type="hidden" name="onglet" value={tab} />
          <Input
            name="q"
            type="search"
            defaultValue={q}
            aria-label={t.search}
            placeholder={t.search}
            className="sm:w-80"
          />
          <Button type="submit" variant="ghost" size="icon" aria-label={t.searchButton}>
            <Search />
          </Button>
        </form>
      </div>

      {briefs.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-ink-2">
          {q ? t.noResult : t.empty[tab]}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b bg-soft/60 text-[13px] text-ink-2">
              <tr>
                <th className="px-4 py-3 font-semibold">{t.company}</th>
                <th className="px-4 py-3 font-semibold">{t.contact}</th>
                <th className="px-4 py-3 font-semibold">{t.reference}</th>
                <th className="px-4 py-3 font-semibold">{t.progress}</th>
                <th className="px-4 py-3 font-semibold">
                  {tab === "envoyes" ? t.dateSent : t.dateActivity}
                </th>
              </tr>
            </thead>
            <tbody>
              {briefs.map((b) => (
                <tr key={b.id} className="border-b last:border-0 hover:bg-soft/50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/briefs/${b.id}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {b.companyName ?? t.noCompany}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <div>{b.contactName ?? "—"}</div>
                    {b.contactEmail ? (
                      <div className="text-[13px] text-ink-2">{b.contactEmail}</div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 font-mono text-[13px]">{b.reference}</td>
                  <td className="px-4 py-3">{b.progress} %</td>
                  <td className="px-4 py-3 whitespace-nowrap text-ink-2">{formatDate(b.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
