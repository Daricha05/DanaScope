import { Text } from "react-email";
import { fr } from "@/lib/i18n/fr";
import { EmailButton, EmailLayout, textStyle } from "./EmailLayout";

/** « Quitter et reprendre plus tard » : lien de reprise. */
export function ResumeLinkEmail({ link }: { link: string }) {
  const t = fr.email.resume;
  return (
    <EmailLayout preview={t.preview}>
      <Text style={textStyle}>{fr.email.hello}</Text>
      <Text style={textStyle}>{t.text}</Text>
      <EmailButton href={link}>{t.button}</EmailButton>
      <Text style={textStyle}>{fr.email.keepLink}</Text>
    </EmailLayout>
  );
}
