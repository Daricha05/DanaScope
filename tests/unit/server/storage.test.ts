import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  getStorage,
  isSafeKey,
  signLocalGrant,
  verifyLocalGrant,
  writeLocalObject,
  type LocalGrant,
} from "@/server/storage";

describe("signature des URL du pilote local", () => {
  const secret = "s3cr3t";
  const grant: LocalGrant = {
    op: "put",
    key: "briefs/b1/f1-logo.png",
    exp: Math.floor(Date.now() / 1000) + 600,
    type: "image/png",
    size: 1000,
  };

  it("valide tant qu'elle n'a pas expiré", () => {
    expect(verifyLocalGrant(grant, signLocalGrant(grant, secret), secret)).toBe(true);
    expect(
      verifyLocalGrant(grant, signLocalGrant(grant, secret), secret, (grant.exp + 1) * 1000),
    ).toBe(false);
  });

  it("toute modification invalide la signature", () => {
    const sig = signLocalGrant(grant, secret);
    expect(verifyLocalGrant({ ...grant, size: 10_000_000 }, sig, secret)).toBe(false);
    expect(verifyLocalGrant({ ...grant, type: "text/html" }, sig, secret)).toBe(false);
    expect(verifyLocalGrant({ ...grant, key: "briefs/b2/x.png" }, sig, secret)).toBe(false);
    expect(verifyLocalGrant({ ...grant, op: "get" }, sig, secret)).toBe(false);
    expect(verifyLocalGrant(grant, sig, "autre-secret")).toBe(false);
    expect(verifyLocalGrant(grant, "", secret)).toBe(false);
  });

  it("clés sûres uniquement", () => {
    expect(isSafeKey("briefs/b1/f1-logo.png")).toBe(true);
    expect(isSafeKey("briefs/../../.env")).toBe(false);
    expect(isSafeKey("/etc/passwd")).toBe(false);
    expect(isSafeKey("briefs//x")).toBe(false);
    expect(isSafeKey("briefs/b1/a b.png")).toBe(false);
  });
});

describe("pilote local", () => {
  let dir: string;
  let env: NodeJS.ProcessEnv;

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "briefsite-storage-"));
    env = {
      STORAGE_DRIVER: "local",
      STORAGE_LOCAL_DIR: dir,
      STORAGE_LOCAL_SECRET: "test",
      APP_URL: "http://localhost:3000/",
      NODE_ENV: "test",
    };
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));

  it("URL d'envoi signée, puis head, lecture du début et suppression", async () => {
    const storage = getStorage(env);
    const { url, headers } = await storage.presignPut("briefs/b1/f1-a.png", "image/png", 4);
    expect(url).toMatch(/^http:\/\/localhost:3000\/api\/storage\/briefs\/b1\/f1-a\.png\?op=put&exp=\d+&type=image%2Fpng&size=4&sig=/);
    expect(headers).toEqual({ "Content-Type": "image/png" });

    expect(await storage.head("briefs/b1/f1-a.png")).toBeNull();
    await writeLocalObject("briefs/b1/f1-a.png", new Uint8Array([1, 2, 3, 4]), "image/png", env);
    expect(await storage.head("briefs/b1/f1-a.png")).toEqual({ size: 4, contentType: "image/png" });
    expect(Array.from(await storage.readStart("briefs/b1/f1-a.png", 2))).toEqual([1, 2]);
    expect(await storage.presignGet("briefs/b1/f1-a.png", { fileName: "a.png" })).toMatch(
      /op=get&exp=\d+&name=a\.png&sig=/,
    );

    await storage.remove("briefs/b1/f1-a.png");
    expect(await storage.head("briefs/b1/f1-a.png")).toBeNull();
  });
});
