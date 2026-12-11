import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createBrief } from "@/server/briefs";
import { db } from "@/server/db";
import {
  cleanupFiles,
  confirmUpload,
  createUpload,
  deleteFile,
  listClientFiles,
  PENDING_TTL_MS,
} from "@/server/files";
import { getStorage, writeLocalObject, type Storage } from "@/server/storage";

/** src/server/files.ts sur la base de test, avec le pilote de stockage local (dossier temporaire). */

const hasDb = !!process.env.DATABASE_URL_TEST;
const MB = 1024 * 1024;

/** En-tête PNG 2400 × 1600 complété jusqu'à `size` octets. */
function pngBytes(size: number) {
  const b = Buffer.alloc(size);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "ascii");
  b.writeUInt32BE(2400, 16);
  b.writeUInt32BE(1600, 20);
  return new Uint8Array(b);
}

describe.skipIf(!hasDb)("fichiers (base de test)", () => {
  let dir: string;
  let env: NodeJS.ProcessEnv;
  let storage: Storage;
  const tokens: string[] = [];

  const newBrief = async () => {
    const brief = await createBrief();
    tokens.push(brief.token);
    return brief;
  };

  const ask = (token: string, patch: Partial<Parameters<typeof createUpload>[1]> = {}) =>
    createUpload(
      token,
      { field: "company.logo_files", category: "logo", name: "Logo.png", mimeType: "image/png", size: 1000, ...patch },
      storage,
    );

  /** Simule le PUT du navigateur vers l'URL présignée. */
  const putObject = async (fileId: string, bytes: Uint8Array, type = "image/png") => {
    const { storageKey } = await db.briefFile.findUniqueOrThrow({ where: { id: fileId } });
    await writeLocalObject(storageKey, bytes, type, env);
  };

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "briefsite-files-"));
    env = { ...process.env, STORAGE_DRIVER: "local", STORAGE_LOCAL_DIR: dir, STORAGE_LOCAL_SECRET: "t" };
    storage = getStorage(env);
  });

  afterAll(async () => {
    await db.brief.deleteMany({ where: { token: { in: tokens } } });
    await rm(dir, { recursive: true, force: true });
  });

  it("demande, envoi, confirmation : UPLOADED avec dimensions, aperçu signé", async () => {
    const brief = await newBrief();
    const ticket = await ask(brief.token);
    expect(ticket).toMatchObject({ ok: true, headers: { "Content-Type": "image/png" } });
    if (!ticket.ok) return;
    expect(ticket.uploadUrl).toContain("/api/storage/briefs/");

    const pending = await db.briefFile.findUniqueOrThrow({ where: { id: ticket.fileId } });
    expect(pending).toMatchObject({ status: "PENDING", field: "company.logo_files", category: "logo" });
    expect(pending.storageKey).toMatch(new RegExp(`^briefs/.+/${ticket.fileId}-logo\\.png$`));

    await putObject(ticket.fileId, pngBytes(1000));
    const confirmed = await confirmUpload(brief.token, ticket.fileId, storage);
    expect(confirmed).toMatchObject({
      ok: true,
      file: { id: ticket.fileId, name: "Logo.png", size: 1000, mimeType: "image/png", category: "logo" },
    });
    if (confirmed.ok) expect(confirmed.file.previewUrl).toContain("op=get");
    expect(await db.briefFile.findUniqueOrThrow({ where: { id: ticket.fileId } })).toMatchObject({
      status: "UPLOADED",
      width: 2400,
      height: 1600,
    });

    const listed = await listClientFiles(brief.token, storage);
    expect(listed.map((f) => f.id)).toEqual([ticket.fileId]);
  });

  it("un PDF de 12 Mo est refusé dès la demande", async () => {
    const brief = await newBrief();
    const result = await ask(brief.token, {
      name: "plaquette.pdf",
      mimeType: "application/pdf",
      size: 12 * MB,
      field: "contents.files",
      category: "other",
    });
    expect(result).toEqual({
      ok: false,
      code: "FILE_REJECTED",
      problem: { code: "SIZE", name: "plaquette.pdf", max: 10 * MB, video: false },
    });
  });

  it("type refusé, champ invalide, limite totale", async () => {
    const brief = await newBrief();
    expect(await ask(brief.token, { name: "a.html", mimeType: "text/html" })).toMatchObject({
      code: "FILE_REJECTED",
      problem: { code: "TYPE" },
    });
    expect(await ask(brief.token, { field: "../../x" })).toEqual({ ok: false, code: "INVALID_REQUEST" });

    // 15 envois de 10 Mo en attente = 150 Mo : le suivant dépasse la limite totale.
    for (let i = 0; i < 15; i++) {
      expect((await ask(brief.token, { name: `p${i}.pdf`, mimeType: "application/pdf", size: 10 * MB })).ok).toBe(true);
    }
    expect(await ask(brief.token, { name: "x.pdf", mimeType: "application/pdf", size: 1 })).toMatchObject({
      code: "FILE_REJECTED",
      problem: { code: "TOTAL" },
    });
  });

  it("confirmation sans objet, ou objet différent de celui annoncé", async () => {
    const brief = await newBrief();
    const a = await ask(brief.token);
    if (!a.ok) throw new Error("ticket");
    expect(await confirmUpload(brief.token, a.fileId, storage)).toEqual({
      ok: false,
      code: "UPLOAD_INCOMPLETE",
    });

    await putObject(a.fileId, pngBytes(5000)); // plus gros qu'annoncé (1 000 octets)
    expect(await confirmUpload(brief.token, a.fileId, storage)).toMatchObject({
      ok: false,
      code: "FILE_REJECTED",
    });
    expect(await db.briefFile.findUniqueOrThrow({ where: { id: a.fileId } })).toMatchObject({ status: "FAILED" });

    const b = await ask(brief.token);
    if (!b.ok) throw new Error("ticket");
    await putObject(b.fileId, pngBytes(1000), "text/html");
    expect(await confirmUpload(brief.token, b.fileId, storage)).toMatchObject({ code: "FILE_REJECTED" });
  });

  it("suppression logique, jeton d'un autre brief, brief envoyé", async () => {
    const brief = await newBrief();
    const other = await newBrief();
    const t = await ask(brief.token);
    if (!t.ok) throw new Error("ticket");
    expect(await deleteFile(other.token, t.fileId)).toEqual({ ok: false, code: "NOT_FOUND" });
    expect(await deleteFile(brief.token, t.fileId)).toEqual({ ok: true });
    expect((await db.briefFile.findUniqueOrThrow({ where: { id: t.fileId } })).deletedAt).not.toBeNull();
    expect(await deleteFile(brief.token, t.fileId)).toEqual({ ok: false, code: "NOT_FOUND" });

    await db.brief.update({ where: { token: brief.token }, data: { status: "SUBMITTED" } });
    expect(await ask(brief.token)).toEqual({ ok: false, code: "BRIEF_LOCKED" });
  });

  it("nettoyage : supprimés et PENDING de plus de 24 h, pas les fichiers envoyés", async () => {
    const brief = await newBrief();
    const make = async () => {
      const t = await ask(brief.token);
      if (!t.ok) throw new Error("ticket");
      await putObject(t.fileId, pngBytes(1000));
      return t.fileId;
    };
    const kept = await make();
    await confirmUpload(brief.token, kept, storage);
    const deleted = await make();
    await deleteFile(brief.token, deleted);
    const stale = await make();
    await db.briefFile.update({
      where: { id: stale },
      data: { createdAt: new Date(Date.now() - PENDING_TTL_MS - 60_000) },
    });
    const fresh = await make(); // PENDING récent : gardé

    const deletedKey = (await db.briefFile.findUniqueOrThrow({ where: { id: deleted } })).storageKey;
    const result = await cleanupFiles(storage);
    expect(result.failed).toBe(0);
    expect(result.removed).toBeGreaterThanOrEqual(2);

    const remaining = await db.briefFile.findMany({ where: { briefId: { not: "" }, id: { in: [kept, deleted, stale, fresh] } } });
    expect(remaining.map((f) => f.id).sort()).toEqual([kept, fresh].sort());
    expect(await storage.head(deletedKey)).toBeNull();
  });
});
