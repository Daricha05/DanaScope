import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/brief/BriefHeader";
import { Button } from "@/components/ui/button";
import { fr } from "@/lib/i18n/fr";
import { requireUser } from "@/server/auth";
import { logoutAction } from "../actions";

export const metadata: Metadata = {
  title: { template: "%s · Back-office BriefSite", default: "Back-office BriefSite" },
  robots: { index: false, follow: false },
};

/** Back-office : réservé aux comptes de l'équipe (redirection vers /admin/login sinon). */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <BrandMark href="/admin" />
            <nav aria-label={fr.admin.title} className="flex gap-1 text-[15px] font-medium">
              <Link href="/admin" className="rounded-md px-3 py-2.5 hover:bg-soft">
                {fr.admin.nav.briefs}
              </Link>
              <Link href="/admin/equipe" className="rounded-md px-3 py-2.5 hover:bg-soft">
                {fr.admin.nav.team}
              </Link>
            </nav>
          </div>
          <form action={logoutAction} className="flex items-center gap-3">
            <span className="hidden text-sm text-ink-2 sm:inline">{user.email}</span>
            <Button type="submit" variant="ghost" size="sm">
              {fr.admin.nav.logout}
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
