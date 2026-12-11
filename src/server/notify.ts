import { buildExport, exportFileName } from "@/lib/brief/export";
import { fr } from "@/lib/i18n/fr";
import { getBriefForExport } from "./briefs";
import { sendConfirmationToClient, sendSubmittedToAgency } from "./email";

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short" }).format(date);

/**
 * Emails après l'envoi d'un brief (ARCHITECTURE.md §6, lancé par `after()`) :
 * notification à l'agence (AGENCY_NOTIFY_EMAIL, JSON en pièce jointe) et confirmation
 * au client (email du contact projet). Un échec est journalisé sans bloquer l'autre envoi.
 */
export async function notifySubmitted(token: string): Promise<void> {
  const found = await getBriefForExport(token);
  const submittedAt = found?.brief.submittedAt;
  if (!found || !submittedAt) return;
  const { id, brief, files } = found;
  const d = brief.data;
  const company = d.company.brand_name || d.company.legal_name || fr.email.agency.unknownCompany;
  const contactName = d.project_contact.full_name || null;
  const contactEmail = d.project_contact.email || null;

  const tasks: Promise<void>[] = [];
  const agency = process.env.AGENCY_NOTIFY_EMAIL;
  if (agency) {
    tasks.push(
      sendSubmittedToAgency(
        agency,
        {
          briefId: id,
          reference: brief.reference,
          company,
          contact: [contactName, contactEmail].filter(Boolean).join(" · ") || null,
          submittedAt: formatDate(new Date(submittedAt)),
        },
        {
          filename: exportFileName(brief.reference, d),
          json: JSON.stringify(buildExport(brief, files), null, 2),
        },
      ),
    );
  } else {
    console.warn("AGENCY_NOTIFY_EMAIL absente : l'agence n'est pas prévenue de l'envoi.");
  }
  if (contactEmail) {
    tasks.push(
      sendConfirmationToClient(contactEmail, {
        token,
        reference: brief.reference,
        name: contactName,
      }),
    );
  }

  const results = await Promise.allSettled(tasks);
  for (const result of results) {
    if (result.status === "rejected") {
      console.error(`Email après l'envoi du brief ${brief.reference} :`, result.reason);
    }
  }
}
