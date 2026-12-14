import { fr } from "@/lib/i18n/fr";
import { listTeam } from "@/server/admin";
import { requireUser } from "@/server/auth";
import { AddMemberForm, RemoveMemberButton } from "./TeamForms";

export const metadata = { title: fr.admin.team.title };

const t = fr.admin.team;

/** Comptes de l'équipe : liste, ajout, suppression (sans rôles). */
export default async function TeamPage() {
  const [user, team] = await Promise.all([requireUser(), listTeam()]);
  return (
    <div className="grid max-w-3xl gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold tracking-tight">{t.title}</h1>
        <p className="text-ink-2">{t.lead}</p>
      </div>

      <ul className="divide-y rounded-xl border bg-card shadow-card">
        {team.map((member) => (
          <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <p className="font-medium">
                {member.name ?? member.email}
                {member.id === user.id ? <span className="text-ink-2"> ({t.you})</span> : null}
              </p>
              {member.name ? <p className="text-[13px] text-ink-2">{member.email}</p> : null}
            </div>
            {member.id === user.id ? null : (
              <RemoveMemberButton id={member.id} email={member.email} />
            )}
          </li>
        ))}
      </ul>

      <section className="grid gap-4 rounded-xl border bg-card p-5 shadow-card">
        <h2 className="text-lg font-bold tracking-tight">{t.addTitle}</h2>
        <AddMemberForm />
      </section>
    </div>
  );
}
