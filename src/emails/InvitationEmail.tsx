import { Text } from "react-email";
import { fr } from "@/lib/i18n/fr";
import { EmailButton, EmailLayout, textStyle } from "./EmailLayout";

/** Invitation envoyée par l'agence à la création d'un brief (admin, M8). */
export function InvitationEmail({ link, name }: { link: string; name?: string | null }) {
  const t = fr.email.invitation;
  return (
    <EmailLayout preview={t.preview}>
      <Text style={textStyle}>{name ? fr.email.helloName(name) : fr.email.hello}</Text>
      <Text style={textStyle}>{t.text}</Text>
      <EmailButton href={link}>{t.button}</EmailButton>
      <Text style={textStyle}>{fr.email.keepLink}</Text>
    </EmailLayout>
  );
}
