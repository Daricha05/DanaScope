import { execSync } from "node:child_process";

/**
 * Vitest : prépare la base de test (DATABASE_URL_TEST) en appliquant les migrations.
 * Sans DATABASE_URL_TEST, les tests de src/server/ sont ignorés.
 */
export default function setup() {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) {
    console.warn("DATABASE_URL_TEST absente : tests de src/server/ ignorés.");
    return;
  }
  if (!/test/i.test(new URL(url).pathname)) {
    throw new Error(
      "DATABASE_URL_TEST doit désigner une base dédiée aux tests (nom contenant « test »).",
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
      `Base de test injoignable (${new URL(url).host}). Démarrez Docker Desktop puis \`pnpm db:up\`, ` +
        `ou videz DATABASE_URL_TEST pour ignorer les tests de src/server/.
${output.slice(-400)}`,
    );
  }
}
