// Module serveur uniquement : envoi des emails (ARCHITECTURE.md §10, EMAIL_PROVIDER).

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

/**
 * Envoie un email avec le fournisseur configuré :
 * - `console` (dev) : affiche le message dans le terminal ;
 * - `resend` : API HTTP de Resend (sans dépendance) ;
 * - `smtp` : arrive avec les gabarits React Email (M7).
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const provider = process.env.EMAIL_PROVIDER || "console";
  const from = process.env.EMAIL_FROM || "BriefSite <brief@localhost>";

  if (provider === "console") {
    console.info(
      `\n--- Email (EMAIL_PROVIDER=console) ---\nDe : ${from}\nÀ : ${message.to}\nObjet : ${message.subject}\n\n${message.text}\n--------------------------------------\n`,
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
      body: JSON.stringify({ from, to: message.to, subject: message.subject, text: message.text }),
    });
    if (!response.ok) throw new Error(`Resend error ${response.status}`);
    return;
  }

  throw new Error(`EMAIL_PROVIDER "${provider}" is not supported yet`);
}

export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

/** Lien de reprise (« Quitter et reprendre plus tard »). */
export function sendResumeLink(to: string, token: string, reference: string): Promise<void> {
  const link = `${appUrl()}/b/${token}`;
  return sendEmail({
    to,
    subject: `Votre brief ${reference} : lien pour reprendre`,
    text: [
      "Bonjour,",
      "",
      "Vos réponses sont enregistrées. Pour reprendre votre brief là où vous vous êtes arrêté, ouvrez ce lien, depuis n'importe quel appareil :",
      "",
      link,
      "",
      "Gardez ce lien pour vous : il donne accès à vos réponses.",
      "",
      "L'équipe BriefSite",
    ].join("\n"),
  });
}
