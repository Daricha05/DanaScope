import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/brief/BriefHeader";
import { fr } from "@/lib/i18n/fr";
import { getCurrentUser } from "@/server/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: `${fr.admin.login.title} · BriefSite`,
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/admin");
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-6 px-4 py-10">
      <BrandMark href="/admin/login" />
      <div className="grid gap-5 rounded-xl border bg-card p-6 shadow-card">
        <div className="grid gap-1">
          <h1 className="text-xl font-bold tracking-tight">{fr.admin.login.title}</h1>
          <p className="text-sm text-ink-2">{fr.admin.login.lead}</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
