import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Les fixtures créent les briefs de test directement en base (DATABASE_URL de .env).
if (existsSync(".env")) process.loadEnvFile(".env");

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  // Poste de développement à 8 Go de RAM : un seul navigateur à la fois, sinon la machine
  // sature (serveur de dev + plusieurs Chromium). En CI, valeur par défaut de Playwright.
  workers: process.env.CI ? undefined : 1,
  // Serveur de développement : la première navigation vers une route compile à la demande
  // (plusieurs secondes sous Windows), d'où des délais plus larges que ceux par défaut.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    locale: "fr-FR",
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Le parcours mobile (iPhone 13) sera ajouté avec les étapes du questionnaire (M3/M9).
  ],
  webServer: {
    command: "pnpm dev",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
