import Link from "next/link";
import { ArrowRight } from "lucide-react";

// Page vitrine minimale de l'outil (ARCHITECTURE.md §2) ; les textes passeront par
// src/lib/i18n/fr.ts quand le dictionnaire sera créé.
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-6 py-16">
      <div className="flex items-center gap-3">
        <span aria-hidden className="size-9 rounded-[10px] bg-primary" />
        <h1 className="text-[clamp(32px,5vw,52px)] leading-[1.05] font-bold tracking-tight">
          BriefSite
        </h1>
      </div>
      <p className="text-lg text-ink-2">
        Le questionnaire guidé qui permet à nos clients de préparer le brief de leur futur site web.
      </p>
      <p>
        <Link
          href="/admin"
          className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-5 font-semibold text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Espace agence
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </p>
    </main>
  );
}
