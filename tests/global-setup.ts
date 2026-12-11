import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

/** Base désignée par une URL (hôte + nom), sans identifiants ni paramètres. */
const target = (url: string) => {
  const { host, pathname } = new URL(url);
  return `${host}${pathname}`;
};

/**
 * Vitest : prépare la base de test (DATABASE_URL_TEST) en appliquant les migrations.
 * Sans DATABASE_URL_TEST, les tests de src/server/ sont ignorés. Les tests vident leurs
 * données : on refuse une base de test identique à la base de développement.
 */
export default function setup() {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) {
    console.warn("DATABASE_URL_TEST absente : tests de src/server/ ignorés.");
    return;
  }
  const fileEnv = existsSync(".env") ? parseEnv(readFileSync(".env", "utf8")) : {};
  const devUrl = fileEnv.DATABASE_URL;
  if (devUrl && target(devUrl) === target(url)) {
    throw new Error(
      "DATABASE_URL_TEST doit désigner une base dédiée aux tests (autre base ou branche Neon « test »), différente de DATABASE_URL.",
    );
  }
  try {
    execSync("pnpm prisma migrate deploy", {
      env: { ...process.env, DATABASE_URL: url },
      stdio: "pipe",
    });
  } catch (error) {
    const output = String((error as { stdout?: Buffer }).stdout ?? "");
    throw new Error(
      `Base de test injoignable (${new URL(url).host}). Vérifiez DATABASE_URL_TEST et la connexion, ` +
        `ou videz DATABASE_URL_TEST pour ignorer les tests de src/server/.\n${output.slice(-400)}`,
    );
  }
}
