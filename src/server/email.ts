// Module serveur uniquement : envoi des emails (ARCHITECTURE.md §10, EMAIL_PROVIDER).
import type { ReactElement } from "react";
import { render } from "react-email";
import { AgencyNotificationEmail, type AgencyNotificationProps } from "@/emails/AgencyNotificationEmail";
import { ConfirmationEmail } from "@/emails/ConfirmationEmail";
import { InvitationEmail } from "@/emails/InvitationEmail";
import { ResumeLinkEmail } from "@/emails/ResumeLinkEmail";
import { fr } from "@/lib/i18n/fr";

export interface EmailAttachment {
  filename: string;
  content: string;
  contentType: string;
}

export interface EmailMessage {
  to: string;
  subject: string;
  /** Gabarit React Email : rendu en HTML et en texte brut. */
  react: ReactElement;
  attachments?: EmailAttachment[];
}

/** Message rendu, tel que transmis au fournisseur. */
export interface RenderedEmail {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments: EmailAttachment[];
}

export async function renderEmail(message: EmailMessage): Promise<RenderedEmail> {
  const [html, text] = await Promise.all([
    render(message.react),
    render(message.react, { plainText: true }),
  ]);
  return {
    from: process.env.EMAIL_FROM || "BriefSite <brief@localhost>",
    to: message.to,
    subject: message.subject,
    html,
    text,
    attachments: message.attachments ?? [],
  };
}

/**
 * Envoie un email avec le fournisseur configuré (EMAIL_PROVIDER) :
 * - `console` (dev, par défaut) : affiche la version texte dans le terminal ;
 * - `resend` : API HTTP de Resend (RESEND_API_KEY) ;
 * - `smtp` : Nodemailer (SMTP_URL, ex. smtps://user:pass@smtp.exemple.com:465).
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const provider = process.env.EMAIL_PROVIDER || "console";
  const email = await renderEmail(message);

  if (provider === "console") {
    const files = email.attachments.map((a) => `${a.filename} (${a.content.length} octets)`);
    console.info(
      [
        "",
        "--- Email (EMAIL_PROVIDER=console) ---",
        `De : ${email.from}`,
        `À : ${email.to}`,
        `Objet : ${email.subject}`,
        ...(files.length ? [`Pièces jointes : ${files.join(", ")}`] : []),
        "",
        email.text,
        "--------------------------------------",
        "",
      ].join("\n"),
    );
    return;
  }

  if (provider === "resend") {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY ?? ""}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: email.from,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text,
        attachments: email.attachments.map((a) => ({
          filename: a.filename,
          content: Buffer.from(a.content, "utf8").toString("base64"),
        })),
      }),
    });
    if (!response.ok) throw new Error(`Resend error ${response.status}`);
    return;
  }

  if (provider === "smtp") {
    const url = process.env.SMTP_URL;
    if (!url) throw new Error("SMTP_URL is missing");
    const { createTransport } = await import("nodemailer");
    await createTransport(url).sendMail({
      from: email.from,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      attachments: email.attachments,
    });
    return;
  }

  throw new Error(`Unknown EMAIL_PROVIDER "${provider}"`);
}

export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

/** Lien de reprise (« Quitter et reprendre plus tard »). */
export function sendResumeLink(to: string, token: string, reference: string): Promise<void> {
  return sendEmail({
    to,
    subject: fr.email.resume.subject(reference),
    react: ResumeLinkEmail({ link: `${appUrl()}/b/${token}` }),
  });
}

/** Invitation à remplir le brief (création depuis l'admin, M8). */
export function sendInvitation(to: string, token: string, name?: string | null): Promise<void> {
  return sendEmail({
    to,
    subject: fr.email.invitation.subject,
    react: InvitationEmail({ link: `${appUrl()}/b/${token}`, name }),
  });
}

/** Confirmation au client après l'envoi, avec sa référence. */
export function sendConfirmationToClient(
  to: string,
  { token, reference, name }: { token: string; reference: string; name?: string | null },
): Promise<void> {
  return sendEmail({
    to,
    subject: fr.email.confirmation.subject(reference),
    react: ConfirmationEmail({ name, reference, link: `${appUrl()}/b/${token}/recapitulatif` }),
  });
}

/** Notification à l'agence : résumé, lien vers la fiche admin, JSON en pièce jointe. */
export function sendSubmittedToAgency(
  to: string,
  props: Omit<AgencyNotificationProps, "adminLink"> & { briefId: string },
  attachment: { filename: string; json: string },
): Promise<void> {
  const { briefId, ...rest } = props;
  return sendEmail({
    to,
    subject: fr.email.agency.subject(props.reference, props.company),
    react: AgencyNotificationEmail({ ...rest, adminLink: `${appUrl()}/admin/briefs/${briefId}` }),
    attachments: [
      { filename: attachment.filename, content: attachment.json, contentType: "application/json" },
    ],
  });
}
