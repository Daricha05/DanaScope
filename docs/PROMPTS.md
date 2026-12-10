# PROMPTS — à coller dans Claude Code, un jalon à la fois

Mode d'emploi :
1. Ouvre Claude Code à la racine du projet (là où se trouvent `CLAUDE.md` et `docs/`).
2. Pour les jalons importants (M1, M3, M5, M8), active d'abord le **mode plan** (Shift+Tab) : Claude propose un plan, tu le valides, puis il l'exécute.
3. Colle le prompt du jalon. Ne passe au suivant qu'après avoir validé le résumé de fin de jalon.
4. En cas d'écart, corrige dans la même session (« Corrige X selon QUESTIONNAIRE.md §… ») avant de passer à la suite.

---

## Prompt de démarrage (une seule fois)

```
Lis CLAUDE.md puis tous les fichiers de docs/ (PRD, QUESTIONNAIRE, DATA_MODEL, ARCHITECTURE, DESIGN_SYSTEM, ROADMAP).
Ouvre aussi docs/prototype/briefsite-prototype.html pour comprendre le comportement attendu (ne copie pas son code).
Ne code rien pour l'instant. Réponds avec :
1) ta compréhension du produit en 5 lignes,
2) les ambiguïtés ou contradictions que tu as repérées entre les documents,
3) les questions que tu dois me poser avant M0.
```

## M0 — Socle technique

```
Réalise le jalon M0 de docs/ROADMAP.md.
Contraintes : pnpm, Next.js 15 App Router, TypeScript strict (+ noUncheckedIndexedAccess), Tailwind v4, shadcn/ui, Prisma, Vitest, Playwright.
docker-compose.yml : postgres:16 (volume nommé) + minio + un service qui crée le bucket défini dans .env.
Tous les scripts de CLAUDE.md doivent fonctionner sous Windows PowerShell (cross-env, rimraf).
Termine par : pnpm typecheck && pnpm lint && pnpm test, un commit "chore: project scaffold", et un résumé (fait / écarts / questions). Puis arrête-toi.
```

## M1 — Logique métier

```
Réalise le jalon M1 de docs/ROADMAP.md : tout src/lib/brief/.
- options.ts doit reprendre EXACTEMENT les codes et libellés de QUESTIONNAIRE.md §Listes d'options.
- schema.ts : briefDataDraftSchema (permissif, limites de taille de DATA_MODEL.md §2) + stepSchemas (une par étape, règles et messages exacts de QUESTIONNAIRE.md). Les règles conditionnelles utilisent visible() de conditions.ts.
- normalize.ts : les 6 règles de QUESTIONNAIRE.md §Normalisation.
- export.ts : buildExport(brief, files) selon DATA_MODEL.md §4 (ordre des clés, {code,label}, null pour les champs masqués ou vides).
- summary.ts : lignes du récapitulatif pour chaque étape.
- steps.ts : métadonnées des 12 étapes (slug, titres, intro, aide, minutes, groupes → liste des chemins de champs), sans JSX.
Aucun import de React ou de Next dans src/lib/brief.
Écris les tests Vitest dans tests/unit/ : chaque champ obligatoire, chaque condition, chaque règle de normalisation, l'export d'un brief vide et d'un brief complet (crée une fixture tests/fixtures/full-brief.ts).
Couverture > 90 % sur src/lib/brief. Termine par le résumé de fin de jalon et arrête-toi.
```

## M2 — Design system et champs

```
Réalise le jalon M2 de docs/ROADMAP.md en suivant docs/DESIGN_SYSTEM.md.
- Tokens clair/sombre dans globals.css (@theme), adaptation des composants shadcn utilisés.
- Composants src/components/brief/fields/* : chacun reçoit `path`, lit sa valeur avec un sélecteur Zustand (useBriefValue(path)) et l'erreur du champ ; accessibilité (label, aria-invalid, aria-describedby, focus visible, cibles de 44 px).
- Reveal, Notice, Field (badge Facultatif ou astérisque).
- FileDropField avec une interface `Uploader` et une implémentation `fakeUploader` (progression simulée, aperçu via URL d'objet local).
- Page /dev/fields (visible seulement si NODE_ENV=development) qui montre tous les champs et leurs états.
Vérifie le rendu à 360, 768 et 1440 px avec Playwright (captures dans tests/e2e/__screenshots__) et décris ce que tu as vérifié. Résumé, puis arrête-toi.
```

## M3 — Coquille du questionnaire + étapes 1 à 4

```
Réalise le jalon M3 de docs/ROADMAP.md.
- Routes /b/[token], /b/[token]/[step] (slugs de steps.ts) ; pour l'instant, données en mémoire avec un jeton "demo".
- BriefShell selon DESIGN_SYSTEM.md §5 (3 colonnes, 2 colonnes, tiroir, mobile avec une partie à la fois et pied fixe).
- Store Zustand complet (src/stores/briefStore.ts) : set(path, value) → setIn → normalize → effacer l'erreur ; erreurs ; completedSteps ; état des étapes ; minutes restantes.
- Navigation exactement comme QUESTIONNAIRE.md §Navigation (validation, toasts, focus sur la première erreur, parties sur mobile, navigation libre).
- Étapes 1 à 4 + page d'accueil du brief (textes du prototype).
Compare avec le prototype à 1440 px et à 390 px, liste les différences restantes. Résumé, puis arrête-toi.
```

## M4 — Étapes 5 à 12

```
Réalise le jalon M4 de docs/ROADMAP.md : étapes 5 à 12, strictement selon QUESTIONNAIRE.md.
Points d'attention : avertissements « développement spécifique », sous-blocs de précisions (catalogue, rendez-vous…), champs partagés (company.has_logo, contact.whatsapp), cartes de style avec aperçu et « Principal », horaires, mots-clés, langue principale + ajout automatique de Multilingue, tranches de budget selon la devise, case de confirmation.
Ajoute tests/e2e/questionnaire.spec.ts : parcours des 12 étapes sur ordinateur, avec vérification de chaque condition clé listée dans ROADMAP.md M4.
Résumé, puis arrête-toi.
```

## M5 — Persistance serveur

```
Réalise le jalon M5 de docs/ROADMAP.md selon ARCHITECTURE.md §4 et DATA_MODEL.md §3.
- Schéma Prisma complet + migration + seed (admin depuis SEED_ADMIN_* et un brief au jeton "demo").
- src/server/briefs.ts + GET/PATCH /api/b/[token] (+ variante POST pour sendBeacon), limitation de débit, version, 409 BRIEF_LOCKED / VERSION_CONFLICT, champs dénormalisés, événements.
- layout de /b/[token] : chargement serveur, 404 propre si jeton inconnu, noindex.
- useAutosave : debounce de 1,5 s, une requête à la fois, copie localStorage, attente croissante, événement online, sendBeacon, restauration d'un brouillon local plus récent.
- SaveIndicator, page /pause, POST resume-link (EMAIL_PROVIDER=console).
Tests : unitaires sur src/server/briefs.ts (BDD de test) + e2e « je remplis, je recharge, je retrouve » et « hors ligne puis en ligne ». Résumé, puis arrête-toi.
```

## M6 — Fichiers réels

```
Réalise le jalon M6 de docs/ROADMAP.md selon ARCHITECTURE.md §5.
Remplace fakeUploader par s3Uploader (POST presign → PUT XHR avec progression → PATCH confirm). Compression des images avec browser-image-compression (jamais pour SVG, PDF, logos). Limites lues depuis l'env (exposées au client via une route ou des variables NEXT_PUBLIC_). Vérification côté serveur (HeadObject). Suppression logique + retrait de l'id dans data. Route /api/cron/cleanup protégée par CRON_SECRET.
Tests e2e avec MinIO : envoi, aperçu, refus d'un fichier trop gros, suppression. Résumé, puis arrête-toi.
```

## M7 — Récapitulatif, envoi, export, emails

```
Réalise le jalon M7 de docs/ROADMAP.md.
- /recapitulatif selon QUESTIONNAIRE.md §Récapitulatif (sections repliables, Modifier, « Non renseigné », fenêtre des informations manquantes avec liens directs qui affichent les erreurs).
- POST /api/b/[token]/submit selon ARCHITECTURE.md §6 ; /merci avec le texte EXACT de QUESTIONNAIRE.md §Confirmation ; lecture seule après envoi.
- Export JSON : GET /api/b/[token]/export (Content-Disposition attachment, nom brief-<slug>-<reference>.json) + fenêtre « Voir » avec Copier.
- Emails React Email : agence (JSON en pièce jointe + lien admin), confirmation client, lien de reprise, invitation. Fournisseurs resend | smtp | console.
Tests : e2e d'envoi complet ; unitaire sur la réponse 422. Résumé, puis arrête-toi.
```

## M8 — Espace admin

```
Réalise le jalon M8 de docs/ROADMAP.md selon PRD.md §4 (A1 à A7) et ARCHITECTURE.md §7.
Auth.js v5 credentials + argon2id, middleware, limitation de débit à la connexion. Liste (filtres dans l'URL, recherche, tri, pagination), création (Server Action, lien copiable, invitation par email facultative), fiche (réutilise summary.ts, galerie de fichiers, frise des événements, notes), statuts, réouverture, export JSON, ZIP en flux (archiver, dossiers par catégorie + brief.json), suppression avec confirmation.
Même design system que le questionnaire, en plus dense (tableaux). Tests e2e du parcours admin. Résumé, puis arrête-toi.
```

## M9 — Qualité et mise en production

```
Réalise le jalon M9 de docs/ROADMAP.md.
1) Complète la suite Playwright (ordinateur + iPhone 13 : parcours complet, reprise, hors ligne, fichiers, admin).
2) Ajoute @axe-core/playwright sur les pages principales et corrige toutes les violations sérieuses.
3) Mesure le JS de /b/[token]/[step] (next build) et le score Lighthouse mobile ; optimise jusqu'aux objectifs de PRD.md §5.
4) En-têtes de sécurité et CSP dans next.config.ts, revue des routes publiques, pnpm audit.
5) Prépare le déploiement option [A ou B] de ARCHITECTURE.md §11 (Dockerfile standalone + Caddyfile si B) et écris README.md (installation, variables, sauvegardes, nettoyage, mise à jour).
Résumé final avec la liste de ce qui reste à faire.
```

---

## Prompts utiles pendant le développement

- **Vérifier la conformité** : `Compare l'étape <N> implémentée avec QUESTIONNAIRE.md (champs, libellés, conditions, messages) et le prototype. Liste les écarts dans un tableau, puis corrige-les.`
- **Ajouter une question** : `Ajoute le champ <clé> « <libellé> » (type, obligatoire ?, condition) à l'étape <N>. Mets à jour dans l'ordre : QUESTIONNAIRE.md, options/schema/conditions/summary/export, le composant d'étape, les tests. Incrémente schema_version seulement si une donnée existante change de forme, et ajoute la migration dans migrate.ts.`
- **Déboguer la sauvegarde auto** : `Explique-moi le cycle de vie complet d'une modification de champ jusqu'à la base (fichiers et fonctions), puis ajoute des logs temporaires pour reproduire <problème>.`
