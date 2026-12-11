import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBrief, submitBrief } from "@/server/briefs";
import { db } from "@/server/db";
import {
  renderEmail,
  sendConfirmationToClient,
  sendInvitation,
  sendResumeLink,
  sendSubmittedToAgency,
} from "@/server/email";
import { notifySubmitted } from "@/server/notify";
import { ConfirmationEmail } from "@/emails/ConfirmationEmail";
import { fullBrief } from "../../fixtures/full-brief";

/** Gabarits React Email et fournisseurs (console, resend) ; notifySubmitted sur la base de test. */

const consoleOutput = () =>
  vi
    .mocked(console.info)
    .mock.calls.map((call) => String(call[0]))
    .join("\n");

beforeEach(() => {
  vi.stubEnv("EMAIL_PROVIDER", "console");
  vi.stubEnv("APP_URL", "https://brief.exemple.mg/");
  vi.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("gabarits", () => {
  it("confirmation client : texte exact, référence, lien, versions HTML et texte", async () => {
    const email = await renderEmail({
      to: "client@exemple.mg",
      subject: "s",
      react: ConfirmationEmail({
        name: "Rindra",
        reference: "BS-20261211-AB2C",
        link: "https://brief.exemple.mg/b/tok/recapitulatif",
      }),
    });
    expect(email.html).toContain('lang="fr"');
    for (const part of [
      "Bonjour Rindra,",
      "Merci pour votre confiance !",
      "Votre brief a bien été préparé.",
      "Nous disposons maintenant des informations nécessaires pour étudier votre projet de création de site web.",
      "BS-20261211-AB2C",
      "https://brief.exemple.mg/b/tok/recapitulatif",
    ]) {
      expect(email.text).toContain(part);
    }
  });

  it("lien de reprise et invitation : lien client sans double barre", async () => {
    await sendResumeLink("a@exemple.mg", "tok123", "BS-20261211-AB2C");
    await sendInvitation("b@exemple.mg", "tok456", "Hery");
    const out = consoleOutput();
    expect(out).toContain("Objet : Votre brief BS-20261211-AB2C : lien pour reprendre");
    expect(out).toContain("https://brief.exemple.mg/b/tok123");
    expect(out).toContain("Bonjour Hery,");
    expect(out).toContain("https://brief.exemple.mg/b/tok456");
    expect(out).not.toContain("mg//b");
  });
});

describe("fournisseur resend", () => {
  it("envoie HTML, texte et pièce jointe en base64", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "resend");
    vi.stubEnv("RESEND_API_KEY", "re_test");
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendSubmittedToAgency(
      "agence@exemple.mg",
      {
        briefId: "b1",
        reference: "BS-20261211-AB2C",
        company: "Tanà Bois",
        contact: "Rindra · client@exemple.mg",
        submittedAt: "11 décembre 2026 à 10:00",
      },
      { filename: "brief-tana-bois-BS-20261211-AB2C.json", json: '{"a":"é"}' },
    );

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test");
    const body = JSON.parse(String(init.body));
    expect(body.subject).toBe("Nouveau brief reçu : Tanà Bois (BS-20261211-AB2C)");
    expect(body.html).toContain("https://brief.exemple.mg/admin/briefs/b1");
    expect(body.text).toContain("Tanà Bois");
    expect(body.attachments).toEqual([
      {
        filename: "brief-tana-bois-BS-20261211-AB2C.json",
        content: Buffer.from('{"a":"é"}', "utf8").toString("base64"),
      },
    ]);
  });

  it("erreur du fournisseur : l'envoi échoue", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "resend");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 422 })));
    await expect(
      sendConfirmationToClient("c@exemple.mg", { token: "t", reference: "BS-20261211-AB2C" }),
    ).rejects.toThrow("Resend error 422");
  });
});

const hasDb = !!process.env.DATABASE_URL_TEST;
const created: string[] = [];

describe.skipIf(!hasDb)("notifySubmitted (base de test)", () => {
  afterAll(async () => {
    await db.brief.deleteMany({ where: { token: { in: created } } });
  });

  it("agence (JSON joint) et client (confirmation) après l'envoi", async () => {
    vi.stubEnv("AGENCY_NOTIFY_EMAIL", "agence@exemple.mg");
    const data = fullBrief();
    const brief = await createBrief({ data });
    created.push(brief.token);
    const submitted = await submitBrief(brief.token, {
      data,
      version: brief.version,
      currentStep: 11,
      completedSteps: [],
    });
    expect(submitted.ok).toBe(true);

    await notifySubmitted(brief.token);
    const out = consoleOutput();
    expect(out).toContain("À : agence@exemple.mg");
    expect(out).toContain(`Objet : Nouveau brief reçu :`);
    expect(out).toMatch(new RegExp(`Pièces jointes : brief-.+-${brief.reference}\\.json`));
    expect(out).toContain(`À : ${data.project_contact.email}`);
    expect(out).toContain(`Objet : Votre brief ${brief.reference} a bien été envoyé`);
  });

  it("brief non envoyé : aucun email", async () => {
    const brief = await createBrief();
    created.push(brief.token);
    await notifySubmitted(brief.token);
    expect(console.info).not.toHaveBeenCalled();
  });
});
