// Seed de la base (pnpm db:seed) : admin par défaut + brief de démonstration au jeton "demo".
// Idempotent : relancer le script ne crée pas de doublon (le brief démo n'est pas réinitialisé).
import { hash } from "@node-rs/argon2";
import { PrismaClient } from "@prisma/client";
import { emptyBriefData } from "../src/lib/brief/defaults";

const db = new PrismaClient();

/** argon2id (algorithme par défaut de @node-rs/argon2), comme l'authentification admin (M8). */
const hashPassword = (password: string) => hash(password);

async function main(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("SEED_ADMIN_EMAIL et SEED_ADMIN_PASSWORD sont requis.");

  const admin = await db.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Administrateur", passwordHash: await hashPassword(password) },
  });
  console.log(`Admin : ${admin.email}`);

  const existing = await db.brief.findUnique({ where: { token: "demo" } });
  if (existing) {
    console.log(`Brief de démo déjà présent : /b/demo (${existing.reference})`);
    return;
  }
  const brief = await db.brief.create({
    data: {
      token: "demo",
      reference: "BS-20261210-DEMO",
      data: emptyBriefData(),
      completedSteps: [],
      createdById: admin.id,
      internalNote: "Brief de démonstration créé par le seed.",
      events: { create: { type: "CREATED" } },
    },
  });
  console.log(`Brief de démo : /b/demo (${brief.reference})`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
