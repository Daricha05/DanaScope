// Seed de la base (pnpm db:seed).
// M0 : aucun modèle n'existe encore. Au jalon M5, ce script créera l'admin par défaut
// (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD) et un brief de démonstration au jeton "demo".

async function main(): Promise<void> {
  console.log("Seed : rien à créer pour l'instant (modèles ajoutés au jalon M5).");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
