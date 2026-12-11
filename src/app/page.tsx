import { ArrowRight } from "lucide-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WelcomeView } from "@/components/brief/WelcomeView";
import { Button } from "@/components/ui/button";
import { fr } from "@/lib/i18n/fr";
import { LAST_BRIEF_COOKIE, resumableToken } from "@/server/publicStart";
import { startBrief } from "./actions";

/**
 * Accueil public : l'écran d'accueil du questionnaire (comme le prototype). « Commencer »
 * crée un brief ; un navigateur qui a déjà un brief en cours est renvoyé vers celui-ci.
 */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ limite?: string }>;
}) {
  const token = await resumableToken((await cookies()).get(LAST_BRIEF_COOKIE)?.value);
  if (token) redirect(`/b/${token}`);
  const limited = (await searchParams).limite !== undefined;

  return (
    <WelcomeView
      homeHref="/"
      cta={
        <form action={startBrief} className="grid gap-2">
          <Button type="submit" size="lg" className="w-fit max-sm:w-full">
            {fr.welcome.start} <ArrowRight aria-hidden />
          </Button>
          {limited ? (
            <p role="alert" className="text-sm text-err">
              {fr.welcome.rateLimited}
            </p>
          ) : null}
        </form>
      }
    />
  );
}
