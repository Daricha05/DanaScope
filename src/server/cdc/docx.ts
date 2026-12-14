// Module serveur uniquement : cahier des charges au format Word (.docx).
import {
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { NOT_ANSWERED, type CdcDocument } from "@/lib/brief/cdc";

const PRIMARY = "7C3AED";
const GREY = "64748B";
const LINE = "E2E8F0";

const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const rowBorders = { top: noBorder, left: noBorder, right: noBorder, bottom: border };

function cell(children: Paragraph[], widthPct: number) {
  return new TableCell({
    children,
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    borders: rowBorders,
    margins: { top: 60, bottom: 60, right: 120 },
  });
}

const labelValueTable = (rows: { label: string; value: string }[]) =>
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: rows.map(
      (row) =>
        new TableRow({
          cantSplit: true,
          children: [
            cell([new Paragraph({ children: [new TextRun({ text: row.label, color: GREY })] })], 36),
            cell(
              row.value.split("\n").map(
                (line) =>
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: line,
                        italics: row.value === NOT_ANSWERED,
                        color: row.value === NOT_ANSWERED ? GREY : undefined,
                      }),
                    ],
                  }),
              ),
              64,
            ),
          ],
        }),
    ),
  });

export function renderCdcDocx(cdc: CdcDocument): Promise<Buffer> {
  const meta: [string, string][] = [
    ["Référence", cdc.reference],
    ["Statut", `${cdc.statusLabel} · ${cdc.progress} % complété`],
    ["Date", cdc.dateLabel],
    ["Contact", [cdc.contact.name, cdc.contact.email, cdc.contact.phone].filter(Boolean).join(" · ") || NOT_ANSWERED],
  ];

  const children: (Paragraph | Table)[] = [
    new Paragraph({ children: [new TextRun({ text: "BriefSite", bold: true, color: PRIMARY })] }),
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Cahier des charges")] }),
    new Paragraph({
      spacing: { after: 200 },
      children: [new TextRun({ text: cdc.company, size: 28, color: GREY })],
    }),
    ...meta.map(
      ([label, value]) =>
        new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: "F3EEFF", color: "auto" },
          children: [
            new TextRun({ text: `${label} : `, color: GREY }),
            new TextRun({ text: value, bold: true }),
          ],
        }),
    ),
  ];

  for (const section of cdc.sections) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 320, after: 120 },
        children: [new TextRun({ text: `${section.number}. ${section.title}`, color: PRIMARY })],
      }),
      labelValueTable(section.rows),
    );
  }

  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 320, after: 120 },
      children: [new TextRun({ text: "Fichiers joints", color: PRIMARY })],
    }),
  );
  if (cdc.files.length === 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: "Aucun fichier.", color: GREY })] }));
  }
  for (const file of cdc.files) {
    const label = `${file.name} (${file.size})`;
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${file.category} : `, color: GREY }),
          file.url
            ? new ExternalHyperlink({
                link: file.url,
                children: [new TextRun({ text: label, style: "Hyperlink" })],
              })
            : new TextRun(label),
        ],
      }),
    );
  }

  const doc = new Document({
    creator: "BriefSite",
    title: cdc.title,
    styles: { default: { document: { run: { font: "Calibri", size: 21 } } } },
    sections: [{ children }],
  });
  return Packer.toBuffer(doc);
}
