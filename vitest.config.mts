import react from "@vitejs/plugin-react";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig } from "vitest/config";

// Les tests de src/server/ utilisent une base dédiée : DATABASE_URL y pointe vers
// DATABASE_URL_TEST (lue dans l'environnement, sinon dans .env).
const fileEnv = existsSync(".env") ? parseEnv(readFileSync(".env", "utf8")) : {};
const DATABASE_URL_TEST = process.env.DATABASE_URL_TEST ?? fileEnv.DATABASE_URL_TEST ?? "";
process.env.DATABASE_URL_TEST = DATABASE_URL_TEST;

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    // Logique métier : environnement Node (rapide). Les tests de composants ajoutent
    // `// @vitest-environment jsdom` en tête de fichier.
    environment: "node",
    setupFiles: ["./tests/setup.ts"],
    globalSetup: ["./tests/global-setup.ts"],
    env: DATABASE_URL_TEST ? { DATABASE_URL_TEST, DATABASE_URL: DATABASE_URL_TEST } : {},
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/lib/brief/**"],
      reporter: ["text", "html"],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
