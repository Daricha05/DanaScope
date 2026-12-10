import { CloudCheck, Lightbulb } from "lucide-react";
import { fr } from "@/lib/i18n/fr";

/** Panneau d'aide (colonne de droite, ≥ 1280 px). */
export function HelpPanel({ help }: { help: readonly string[] }) {
  return (
    <div className="grid gap-4">
      {help.length > 0 ? (
        <section className="rounded-xl border bg-card p-5 shadow-card">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
            <Lightbulb className="size-4 text-primary" aria-hidden /> {fr.help.title}
          </h2>
          <ul className="grid list-disc gap-2 pl-5 text-sm text-ink-2 marker:text-primary">
            {help.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="rounded-xl bg-soft p-5">
        <h2 className="mb-2 flex items-center gap-2 text-[15px] font-semibold">
          <CloudCheck className="size-4 text-primary" aria-hidden /> {fr.help.keptTitle}
        </h2>
        <p className="text-sm text-ink-2">{fr.help.kept}</p>
      </section>
    </div>
  );
}
