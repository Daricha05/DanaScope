import { Text } from "react-email";
import { fr } from "@/lib/i18n/fr";
import { colors, EmailButton, EmailLayout, textStyle } from "./EmailLayout";

/** Confirmation au client après l'envoi : texte exact de QUESTIONNAIRE.md §Confirmation. */
export function ConfirmationEmail({
  name,
  reference,
  link,
}: {
  name?: string | null;
  reference: string;
  link: string;
}) {
  const t = fr.email.confirmation;
  return (
    <EmailLayout preview={t.preview}>
      <Text style={textStyle}>{name ? fr.email.helloName(name) : fr.email.hello}</Text>
      <Text style={{ ...textStyle, fontSize: "20px", lineHeight: "28px", fontWeight: 700 }}>
        {fr.done.title}
      </Text>
      <Text style={textStyle}>{fr.done.lead}</Text>
      {fr.done.text.map((line) => (
        <Text key={line} style={textStyle}>
          {line}
        </Text>
      ))}
      <Text
        style={{
          ...textStyle,
          backgroundColor: colors.primarySoft,
          borderRadius: "8px",
          padding: "12px 16px",
        }}
      >
        {t.reference} <b>{reference}</b>
      </Text>
      <EmailButton href={link}>{t.button}</EmailButton>
    </EmailLayout>
  );
}
