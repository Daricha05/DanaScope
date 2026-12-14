// Module serveur uniquement : données du back-office (appelé après requireUser()).
import { Prisma } from "@prisma/client";
import { buildCdc, type CdcDocument } from "@/lib/brief/cdc";
import { migrateBriefData } from "@/lib/brief/migrate";
import type { BriefFileInfo } from "@/lib/brief/types";
import { hashPassword, normalizeEmail } from "./auth";
import { db } from "./db";
import { getStorage, type Storage } from "./storage";

export type BriefTab = "envoyes" | "en-cours";

export interface BriefListItem {
  id: string;
  reference: string;
  companyName: string | null;
  contactName: string | null;
  contactEmail: string | null;
  progress: number;
  /** Date d'envoi (onglet « Envoyés ») ou de dernière activité (« En cours »). */
  date: Date;
}

export const PAGE_SIZE = 50;

/**
 * Briefs d'un onglet : envoyés (du plus récent au plus ancien) ou en cours (brouillons
 * commencés, c'est-à-dire avec au moins une sauvegarde). Recherche sur l'entreprise, le
 * contact, l'email et la référence.
 */
export async function listBriefs(tab: BriefTab, query = ""): Promise<BriefListItem[]> {
  const q = query.trim().slice(0, 100);
  const search: Prisma.BriefWhereInput = q
    ? {
        OR: [
          { companyName: { contains: q } },
          { contactName: { contains: q } },
          { contactEmail: { contains: q } },
          { reference: { contains: q } },
        ],
      }
    : {};
  const submitted = tab === "envoyes";
  const rows = await db.brief.findMany({
    where: submitted
      ? { status: { not: "DRAFT" }, ...search }
      : { status: "DRAFT", version: { gt: 0 }, ...search },
    orderBy: submitted ? { submittedAt: "desc" } : { updatedAt: "desc" },
    take: PAGE_SIZE,
    select: {
      id: true,
      reference: true,
      companyName: true,
      contactName: true,
      contactEmail: true,
      progress: true,
      submittedAt: true,
      updatedAt: true,
    },
  });
  return rows.map(({ submittedAt, updatedAt, ...row }) => ({
    ...row,
    date: (submitted ? submittedAt : null) ?? updatedAt,
  }));
}

export async function countBriefs(): Promise<Record<BriefTab, number>> {
  const [envoyes, enCours] = await Promise.all([
    db.brief.count({ where: { status: { not: "DRAFT" } } }),
    db.brief.count({ where: { status: "DRAFT", version: { gt: 0 } } }),
  ]);
  return { envoyes, "en-cours": enCours };
}

const ID_PATTERN = /^[\w-]{8,40}$/;

/** Validité des liens de téléchargement des fichiers dans le CDC (ARCHITECTURE.md §5). */
const FILE_URL_SECONDS = 7 * 24 * 60 * 60;

/** Brief complet pour le back-office : CDC prêt à afficher ou exporter. */
export async function getBriefCdc(
  id: string,
  storage: Storage = getStorage(),
): Promise<{ id: string; token: string; cdc: CdcDocument } | null> {
  if (!ID_PATTERN.test(id)) return null;
  const row = await db.brief.findUnique({
    where: { id },
    select: {
      id: true,
      token: true,
      reference: true,
      status: true,
      data: true,
      progress: true,
      submittedAt: true,
      updatedAt: true,
      files: {
        where: { status: "UPLOADED", deletedAt: null },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          sizeBytes: true,
          category: true,
          storageKey: true,
        },
      },
    },
  });
  if (!row) return null;
  const files: BriefFileInfo[] = await Promise.all(
    row.files.map(async ({ storageKey, ...f }) => ({
      ...f,
      url: await storage.presignGet(storageKey, {
        fileName: f.originalName,
        expiresIn: FILE_URL_SECONDS,
      }),
    })),
  );
  const cdc = buildCdc({ ...row, data: migrateBriefData(row.data) }, files);
  return { id: row.id, token: row.token, cdc };
}

// ---------------------------------------------------------------------------
// Équipe
// ---------------------------------------------------------------------------

export interface TeamMember {
  id: string;
  email: string;
  name: string | null;
  createdAt: Date;
}

export const listTeam = (): Promise<TeamMember[]> =>
  db.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true, name: true, createdAt: true },
  });

export const MIN_PASSWORD_LENGTH = 8;

export type TeamResult =
  | { ok: true }
  | { ok: false; code: "INVALID_EMAIL" | "PASSWORD_TOO_SHORT" | "EMAIL_TAKEN" | "SELF" | "LAST" };

export async function addTeamMember(input: {
  email: string;
  name: string;
  password: string;
}): Promise<TeamResult> {
  const email = normalizeEmail(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) {
    return { ok: false, code: "INVALID_EMAIL" };
  }
  if (input.password.length < MIN_PASSWORD_LENGTH) return { ok: false, code: "PASSWORD_TOO_SHORT" };
  try {
    await db.user.create({
      data: {
        email,
        name: input.name.trim().slice(0, 100) || null,
        passwordHash: await hashPassword(input.password),
      },
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, code: "EMAIL_TAKEN" };
    }
    throw error;
  }
}

/** Suppression d'un compte : jamais le sien, jamais le dernier. */
export async function removeTeamMember(id: string, currentUserId: string): Promise<TeamResult> {
  if (id === currentUserId) return { ok: false, code: "SELF" };
  if ((await db.user.count()) <= 1) return { ok: false, code: "LAST" };
  // Les notes d'un compte supprimé disparaissent avec lui ; les briefs restent.
  await db.$transaction([
    db.briefNote.deleteMany({ where: { authorId: id } }),
    db.brief.updateMany({ where: { createdById: id }, data: { createdById: null } }),
    db.user.deleteMany({ where: { id } }),
  ]);
  return { ok: true };
}
