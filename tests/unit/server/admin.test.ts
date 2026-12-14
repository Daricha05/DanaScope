import { afterAll, describe, expect, it } from "vitest";
import { emptyBriefData } from "@/lib/brief/defaults";
import {
  addTeamMember,
  getBriefCdc,
  listBriefs,
  removeTeamMember,
} from "@/server/admin";
import { checkCredentials, decodeSession, encodeSession } from "@/server/auth";
import { createBrief, saveBrief, submitBrief } from "@/server/briefs";
import { db } from "@/server/db";
import { fullBrief } from "../../fixtures/full-brief";

describe("session du back-office", () => {
  const future = new Date(Date.now() + 60_000);

  it("cookie signé : valide, puis expiré", () => {
    const value = encodeSession("user_1", future);
    expect(decodeSession(value)).toBe("user_1");
    expect(decodeSession(value, future.getTime() + 1)).toBeNull();
  });

  it("cookie falsifié ou mal formé : refusé", () => {
    const [payload, sig] = encodeSession("user_1", future).split(".");
    const forged = Buffer.from(JSON.stringify({ uid: "admin", exp: future.getTime() })).toString("base64url");
    expect(decodeSession(`${forged}.${sig}`)).toBeNull();
    expect(decodeSession(`${payload}.abc`)).toBeNull();
    expect(decodeSession("n'importe-quoi")).toBeNull();
    expect(decodeSession(undefined)).toBeNull();
  });
});

const hasDb = !!process.env.DATABASE_URL_TEST;

describe.skipIf(!hasDb)("back-office (base de test)", () => {
  const tokens: string[] = [];
  const emails: string[] = [];
  const unique = `${Date.now()}`;

  afterAll(async () => {
    await db.brief.deleteMany({ where: { token: { in: tokens } } });
    await db.user.deleteMany({ where: { email: { in: emails } } });
  });

  const newBrief = async () => {
    const brief = await createBrief();
    tokens.push(brief.token);
    return brief;
  };

  it("onglets : envoyés, en cours (commencés), recherche ; brouillon jamais ouvert absent", async () => {
    const data = fullBrief();
    data.company.brand_name = `Envoyé ${unique}`;
    const sent = await newBrief();
    expect((await submitBrief(sent.token, { data, version: 0, currentStep: 11, completedSteps: [] })).ok).toBe(true);

    const started = await newBrief();
    const draft = emptyBriefData();
    draft.company.brand_name = `En cours ${unique}`;
    await saveBrief(started.token, { data: draft, version: 0, currentStep: 0, completedSteps: [] });

    const untouched = await newBrief();

    const sentList = await listBriefs("envoyes", unique);
    expect(sentList.map((b) => b.reference)).toEqual([sent.reference]);
    expect(sentList[0]).toMatchObject({ companyName: `Envoyé ${unique}`, progress: 100 });

    const draftList = await listBriefs("en-cours", unique);
    expect(draftList.map((b) => b.reference)).toEqual([started.reference]);

    const all = await listBriefs("en-cours");
    expect(all.some((b) => b.reference === untouched.reference)).toBe(false);
    expect(await listBriefs("envoyes", sent.reference)).toHaveLength(1);
  });

  it("CDC d'un brief ; id inconnu : null", async () => {
    const brief = await newBrief();
    const row = await db.brief.findUniqueOrThrow({ where: { token: brief.token } });
    const found = await getBriefCdc(row.id);
    expect(found).toMatchObject({ id: row.id, token: brief.token, cdc: { reference: brief.reference } });
    expect(found!.cdc.sections).toHaveLength(12);
    expect(await getBriefCdc("inconnu-0000")).toBeNull();
  });

  it("équipe : ajout, connexion, refus (email pris, mot de passe court), suppression", async () => {
    const email = `membre-${unique}@agence.mg`;
    emails.push(email);
    expect(await addTeamMember({ email: ` ${email.toUpperCase()} `, name: "Hery", password: "motdepasse" })).toEqual({ ok: true });
    expect(await addTeamMember({ email, name: "", password: "motdepasse" })).toEqual({ ok: false, code: "EMAIL_TAKEN" });
    expect(await addTeamMember({ email: "x@y", name: "", password: "motdepasse" })).toEqual({ ok: false, code: "INVALID_EMAIL" });
    expect(await addTeamMember({ email: `b-${email}`, name: "", password: "court" })).toEqual({ ok: false, code: "PASSWORD_TOO_SHORT" });

    const user = await checkCredentials(email, "motdepasse");
    expect(user).toMatchObject({ email, name: "Hery" });
    expect(await checkCredentials(email, "mauvais")).toBeNull();
    expect(await checkCredentials("personne@agence.mg", "motdepasse")).toBeNull();

    expect(await removeTeamMember(user!.id, user!.id)).toEqual({ ok: false, code: "SELF" });
    const other = `autre-${unique}@agence.mg`;
    emails.push(other);
    await addTeamMember({ email: other, name: "", password: "motdepasse" });
    const otherUser = await checkCredentials(other, "motdepasse");
    expect(await removeTeamMember(user!.id, otherUser!.id)).toEqual({ ok: true });
    expect(await checkCredentials(email, "motdepasse")).toBeNull();
  });
});
