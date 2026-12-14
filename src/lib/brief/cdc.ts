import { formatBytes } from "./files";
import { DOC_TYPES, labelOf } from "./options";
import { STEPS } from "./steps";
import { summary, summaryCount, type SummaryRow } from "./summary";
import type { BriefData, BriefFileInfo, BriefStatus } from "./types";

/**
 * Cahier des charges (CDC) d'un brief : un seul modèle, rendu à l'écran (back-office),
 * en PDF et en Word. Les lignes viennent de `summary()`, comme le récapitulatif client :
 * une réponse vide s'affiche « Non renseigné ».
 */

export const NOT_ANSWERED = "Non renseigné";

export interface CdcSection {
  number: number;
  title: string;
  rows: SummaryRow[];
  answered: number;
  total: number;
}

export interface CdcFile {
  id: string;
  name: string;
  size: string;
  category: string;
  url?: string | null;
}

export interface CdcDocument {
  title: string;
  reference: string;
  company: string;
  statusLabel: string;
  /** Date d'envoi (ou de dernière modification d'un brouillon), en français. */
  dateLabel: string;
  progress: number;
  contact: { name: string; email: string; phone: string };
  sections: CdcSection[];
  files: CdcFile[];
}

export interface CdcInput {
  reference: string;
  status: BriefStatus;
  data: BriefData;
  progress: number;
  submittedAt: Date | null;
  updatedAt: Date;
}

const CATEGORY_LABELS: Record<string, string> = {
  logo: "Logo",
  brand_guide: "Charte graphique",
  product_photo: "Photo de produit",
  other: "Autre document",
};

const categoryLabel = (code: string) =>
  CATEGORY_LABELS[code] ?? (DOC_TYPES.some((t) => t.code === code) ? labelOf(DOC_TYPES, code) : code);

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short" }).format(date);

export function buildCdc(brief: CdcInput, files: readonly BriefFileInfo[]): CdcDocument {
  const d = brief.data;
  const company = d.company.brand_name || d.company.legal_name || "Entreprise non renseignée";
  const sections = STEPS.map((step) => {
    const rows = summary(step.key, d, files).map((row) => ({
      label: row.label,
      value: row.value.trim() || NOT_ANSWERED,
    }));
    const { answered, total } = summaryCount(summary(step.key, d, files));
    return { number: step.number, title: step.title, rows, answered, total };
  });
  const submitted = brief.status !== "DRAFT" && brief.submittedAt;
  return {
    title: `Cahier des charges — ${company}`,
    reference: brief.reference,
    company,
    statusLabel: submitted ? "Envoyé" : "En cours de rédaction",
    dateLabel: submitted
      ? `Envoyé le ${formatDate(brief.submittedAt!)}`
      : `Dernière modification le ${formatDate(brief.updatedAt)}`,
    progress: brief.progress,
    contact: {
      name: d.project_contact.full_name,
      email: d.project_contact.email,
      phone: d.project_contact.phone,
    },
    sections,
    files: files.map((f) => ({
      id: f.id,
      name: f.originalName,
      size: formatBytes(f.sizeBytes),
      category: categoryLabel(f.category),
      url: f.url,
    })),
  };
}

/** Nom des fichiers exportés : cdc-<entreprise>-<référence>.pdf|docx. */
export function cdcFileName(cdc: Pick<CdcDocument, "company" | "reference">, ext: "pdf" | "docx") {
  const slug = cdc.company
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return `cdc-${slug || "brief"}-${cdc.reference}.${ext}`;
}
