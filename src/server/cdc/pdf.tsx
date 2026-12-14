// Module serveur uniquement : cahier des charges au format PDF.
import { Document, Link, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import { NOT_ANSWERED, type CdcDocument } from "@/lib/brief/cdc";

/** Couleurs de DESIGN_SYSTEM.md (une seule couleur d'accent). */
const C = { ink: "#0F172A", ink2: "#64748B", line: "#E2E8F0", primary: "#7C3AED", soft: "#F3EEFF" };

const s = StyleSheet.create({
  page: { padding: 40, paddingBottom: 56, fontFamily: "Helvetica", fontSize: 10, color: C.ink },
  brand: { fontSize: 11, fontFamily: "Helvetica-Bold", color: C.primary, marginBottom: 14 },
  title: { fontSize: 20, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  subtitle: { fontSize: 10, color: C.ink2, marginBottom: 16 },
  meta: { backgroundColor: C.soft, borderRadius: 6, padding: 12, marginBottom: 20 },
  metaRow: { flexDirection: "row", marginBottom: 3 },
  metaLabel: { width: 110, color: C.ink2 },
  metaValue: { flex: 1, fontFamily: "Helvetica-Bold" },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: C.primary,
    marginTop: 14,
    marginBottom: 6,
  },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 5 },
  label: { width: "36%", color: C.ink2, paddingRight: 8 },
  value: { width: "64%" },
  empty: { width: "64%", color: C.ink2, fontFamily: "Helvetica-Oblique" },
  fileRow: { flexDirection: "row", paddingVertical: 3 },
  link: { color: C.primary, textDecoration: "none" },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: C.ink2,
  },
});

function CdcPdf({ cdc }: { cdc: CdcDocument }) {
  const meta: [string, string][] = [
    ["Référence", cdc.reference],
    ["Statut", `${cdc.statusLabel} · ${cdc.progress} % complété`],
    ["Date", cdc.dateLabel.replace(/^(Envoyé le|Dernière modification le) /, "")],
    ["Contact", [cdc.contact.name, cdc.contact.email, cdc.contact.phone].filter(Boolean).join(" · ") || NOT_ANSWERED],
  ];
  return (
    <Document title={cdc.title} author="BriefSite" language="fr">
      <Page size="A4" style={s.page}>
        <Text style={s.brand}>BriefSite</Text>
        <Text style={s.title}>Cahier des charges</Text>
        <Text style={s.subtitle}>{cdc.company}</Text>
        <View style={s.meta}>
          {meta.map(([label, value]) => (
            <View key={label} style={s.metaRow}>
              <Text style={s.metaLabel}>{label}</Text>
              <Text style={s.metaValue}>{value}</Text>
            </View>
          ))}
        </View>

        {cdc.sections.map((section) => (
          <View key={section.number}>
            <Text style={s.sectionTitle} minPresenceAhead={40}>
              {section.number}. {section.title}
            </Text>
            {section.rows.map((row) => (
              <View key={row.label} style={s.row} wrap={false}>
                <Text style={s.label}>{row.label}</Text>
                <Text style={row.value === NOT_ANSWERED ? s.empty : s.value}>{row.value}</Text>
              </View>
            ))}
          </View>
        ))}

        <Text style={s.sectionTitle} minPresenceAhead={40}>
          Fichiers joints
        </Text>
        {cdc.files.length === 0 ? (
          <Text style={{ color: C.ink2 }}>Aucun fichier.</Text>
        ) : (
          cdc.files.map((file) => (
            <View key={file.id} style={s.fileRow} wrap={false}>
              <Text style={s.label}>{file.category}</Text>
              {file.url ? (
                <Link src={file.url} style={[s.value, s.link]}>
                  {file.name} ({file.size})
                </Link>
              ) : (
                <Text style={s.value}>
                  {file.name} ({file.size})
                </Text>
              )}
            </View>
          ))
        )}

        <View style={s.footer} fixed>
          <Text>
            {cdc.company} · {cdc.reference}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export function renderCdcPdf(cdc: CdcDocument): Promise<Buffer> {
  return renderToBuffer(<CdcPdf cdc={cdc} />);
}
