import { Section, Text } from "react-email";
import { fr } from "@/lib/i18n/fr";
import { colors, EmailButton, EmailLayout, textStyle } from "./EmailLayout";

export interface AgencyNotificationProps {
  reference: string;
  company: string;
  contact: string | null;
  submittedAt: string;
  adminLink: string;
}

/** Notification à l'agence quand un brief est envoyé (le JSON est en pièce jointe). */
export function AgencyNotificationEmail(props: AgencyNotificationProps) {
  const t = fr.email.agency;
  const rows: [string, string][] = [
    [t.reference, props.reference],
    [t.company, props.company],
    ...(props.contact ? ([[t.contact, props.contact]] as [string, string][]) : []),
    [t.submittedAt, props.submittedAt],
  ];
  return (
    <EmailLayout preview={t.preview(props.company)}>
      <Text style={{ ...textStyle, fontSize: "20px", lineHeight: "28px", fontWeight: 700 }}>
        {t.title}
      </Text>
      <Section
        style={{
          border: `1px solid ${colors.line}`,
          borderRadius: "8px",
          padding: "12px 16px",
          margin: "0 0 16px",
        }}
      >
        {rows.map(([label, value]) => (
          <Text key={label} style={{ ...textStyle, margin: "4px 0" }}>
            <span style={{ color: colors.ink2 }}>{label} : </span>
            <b>{value}</b>
          </Text>
        ))}
      </Section>
      <Text style={textStyle}>{t.attachment}</Text>
      <EmailButton href={props.adminLink}>{t.button}</EmailButton>
    </EmailLayout>
  );
}
