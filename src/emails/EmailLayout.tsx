import { Body, Button, Container, Head, Hr, Html, Preview, Section, Text } from "react-email";
import type { ReactNode } from "react";
import { fr } from "@/lib/i18n/fr";

/**
 * Gabarit commun des emails (DESIGN_SYSTEM.md : fond clair, une seule couleur d'accent,
 * pas d'image). Styles en ligne : seuls compris par tous les clients mail.
 */
export const colors = {
  bg: "#F8FAFC",
  card: "#FFFFFF",
  ink: "#0F172A",
  ink2: "#64748B",
  line: "#E2E8F0",
  primary: "#7C3AED",
  primarySoft: "#F3EEFF",
} as const;

const font =
  "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export const textStyle = { fontSize: "15px", lineHeight: "24px", color: colors.ink, margin: "0 0 16px" };

export function EmailLayout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.bg, fontFamily: font, margin: 0, padding: "24px 0" }}>
        <Container
          style={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.line}`,
            borderRadius: "12px",
            maxWidth: "560px",
            padding: "32px",
          }}
        >
          <Text style={{ fontSize: "17px", fontWeight: 700, color: colors.primary, margin: "0 0 24px" }}>
            {fr.brand.name}
          </Text>
          {children}
          <Text style={{ ...textStyle, marginTop: "24px" }}>{fr.email.signature}</Text>
          <Hr style={{ borderColor: colors.line, margin: "24px 0 16px" }} />
          <Text style={{ fontSize: "12px", lineHeight: "18px", color: colors.ink2, margin: 0 }}>
            {fr.email.footer}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

/** Bouton principal + lien en clair dessous (certains clients bloquent les boutons). */
export function EmailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section style={{ margin: "8px 0 16px" }}>
      <Button
        href={href}
        style={{
          backgroundColor: colors.primary,
          borderRadius: "10px",
          color: "#FFFFFF",
          fontSize: "15px",
          fontWeight: 600,
          padding: "12px 20px",
        }}
      >
        {children}
      </Button>
      <Text style={{ fontSize: "13px", lineHeight: "20px", color: colors.ink2, margin: "12px 0 0", wordBreak: "break-all" }}>
        {href}
      </Text>
    </Section>
  );
}
