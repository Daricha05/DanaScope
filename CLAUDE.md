# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## BriefSite

**État actuel : M0 à M7 réalisés ; back-office simplifié (M8) réalisé, en attente de validation. Reste : qualité et mise en production (M9).** `BriefSite-docs.zip` est une copie archivée de `CLAUDE.md` + `docs/` : ne pas le modifier, ne pas s'y fier (les fichiers dépliés font foi).

Particularités de l'environnement local (écarts assumés par rapport aux docs) :

- **Stockage des fichiers : pilote `local` en développement** (décision du 11/12/2026, `STORAGE_DRIVER=local`) : fichiers dans `.storage/` (ignoré par git), URL signées HMAC servies par `/api/storage/[...key]` qui imitent les URL présignées S3 (même parcours navigateur : POST → PUT XHR → PATCH). En production : `STORAGE_DRIVER=s3` (R2 ou S3, CORS PUT/GET depuis `APP_URL`). MinIO n'est plus utilisé : Docker instable sur ce poste et exécutables Windows de MinIO retirés ; `docker-compose.yml` (images `cgr.dev/chainguard/minio*`) reste pour mémoire.
- **Base de données : MySQL au lieu de PostgreSQL** (décision du 11/12/2026) : MariaDB 10.4 de XAMPP (service Windows `mysql`, port 3306), utilisateur `briefsite`, bases `briefsite` (dev) et `briefsite_test` (tests). Conséquences : `completedSteps` est une colonne JSON (pas de tableau natif), textes longs en `@db.Text`, `src/server/rateLimit.ts` en SQL MySQL (`ON DUPLICATE KEY UPDATE`, dates calculées en UTC côté Node). Docker n'est plus nécessaire. Le déploiement devra viser un MySQL (et non Neon/PostgreSQL comme dans `ARCHITECTURE.md` §11). Neon : le port 5432 est bloqué sur le réseau de ce poste.
- **Page d'accueil `/`** (demande du 11/12/2026) : affiche l'écran d'accueil du questionnaire, comme le prototype (et non une page vitrine de l'outil, `ARCHITECTURE.md` §2). « Commencer mon brief » crée un brief (Server Action, 10 par heure et par IP) et ouvre l'étape 1 ; un cookie `briefsite_brief` renvoie ce navigateur vers son brief en cours.
- **Emails** : les paquets `@react-email/*` sont dépréciés ; les gabarits (`src/emails/`) utilisent le paquet unique `react-email` (v6 : composants + `render`). Envoi via `src/server/email.ts` (`console` | `resend` | `smtp` avec Nodemailer) ; après la soumission, `src/server/notify.ts` est lancé par `after()`. Sans `AGENCY_NOTIFY_EMAIL`, l'agence n'est pas prévenue (avertissement dans le terminal).
- **Compression des images** : `browser-image-compression` sans Web Worker (`useWebWorker: false`), sinon la bibliothèque charge son worker depuis un CDN externe. Les logos (catégorie `logo`, y compris le type « Logo » de l'étape 7, choisi par défaut) ne sont jamais recompressés.
- **Tests e2e** : la fixture `page` masque le bandeau d'erreurs du serveur de dev (`nextjs-portal`), qui interceptait les clics sur le pied fixe mobile (avertissements d'hydratation dus au remplissage automatique de Chrome).
- **Back-office simplifié** (demande du 14/12/2026 : outil interne de l'agence) : `/admin` = liste des briefs en deux onglets (Envoyés / En cours, recherche), fiche « cahier des charges » (`src/lib/brief/cdc.ts`, construit depuis `summary.ts`) exportable en PDF (`@react-pdf/renderer`) et Word (`docx`) via `/api/admin/briefs/{id}/cdc?format=pdf|docx`, page « Équipe » (un compte par personne, sans rôles). Pas de statuts, notes, création de brief, ZIP ni réouverture (`ROADMAP.md` M8). **Pas d'Auth.js** : cookie de session signé HMAC (`AUTH_SECRET`, 14 jours, `src/server/auth.ts`), mots de passe argon2, 5 essais / 15 min par IP.
- **Prisma fixé en v6** : le schéma de `DATA_MODEL.md` (`prisma-client-js`, `url = env(...)`) n'est plus valide en v7+.
- XAMPP : le service `mysql` doit tourner (il démarre avec Windows). `pnpm db:up` (Docker) n'est plus nécessaire.
- **Tests e2e** : Playwright lance `pnpm dev` ; sous Windows, son serveur peut survivre au test (vérifier le port 3000). `next.config.ts` exclut `tests/` et `test-results/` du watcher (sinon recompilations et tests instables).
- **Base requise pour les tests** : `pnpm test` applique les migrations sur `DATABASE_URL_TEST` (base `briefsite_test`, `tests/global-setup.ts`, qui refuse une base de test identique à la base de dev) pour les tests de `src/server/` ; sans cette variable, ils sont ignorés. Les tests e2e créent un brief neuf par test directement en base (`tests/e2e/fixtures.ts`) : `pnpm db:migrate` avant `pnpm test:e2e`. `tests/e2e/global-setup.ts` préchauffe les routes du serveur de dev.
- **Poste lent (8 Go de RAM)** : `playwright.config.ts` fixe `workers: 1` hors CI ; ne pas laisser `pnpm dev` tourner pendant les e2e (Playwright lance son propre serveur).

Outil web full stack permettant aux clients d'une agence web de remplir eux-mêmes le brief de leur futur site vitrine (12 étapes), et à l'agence de recevoir, consulter et exporter ces briefs.

Un prototype fonctionnel (sans backend) existe : `docs/prototype/briefsite-prototype.html`. Il fait référence pour l'UX, les textes et la logique. Ouvre-le dans un navigateur pour voir le comportement attendu. Ne copie pas son code tel quel : il est minifié et monolithique. En cas de différence entre le prototype et `docs/`, ce sont les docs qui font foi (par exemple les limites de fichiers).

## Documents à lire

Lis le document concerné **avant** de commencer un jalon :

| Fichier                 | Contenu                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `docs/PRD.md`           | Besoin, utilisateurs, fonctionnalités, hors périmètre                                                                           |
| `docs/QUESTIONNAIRE.md` | Les 12 étapes : chaque champ, sa clé, son type, ses options, ses conditions d'affichage et de validation. **Source de vérité.** |
| `docs/DATA_MODEL.md`    | Schéma Prisma, type `BriefData`, format d'export JSON                                                                           |
| `docs/ARCHITECTURE.md`  | Arborescence, routes, API, sauvegarde auto, fichiers, sécurité                                                                  |
| `docs/DESIGN_SYSTEM.md` | Couleurs, typo, composants, responsive, micro-interactions                                                                      |
| `docs/ROADMAP.md`       | Jalons M0 → M9 (+ M10 optionnel), critères d'acceptation                                                                        |
| `docs/PROMPTS.md`       | Prompt prêt à l'emploi pour chaque jalon                                                                                        |

## Stack

- **Next.js 15** (App Router, React 19, Server Components par défaut), **TypeScript strict**
- **Tailwind CSS v4** + **shadcn/ui** (Radix) + **lucide-react**
- **Prisma** + **MySQL / MariaDB** (les docs disent PostgreSQL 16 : écart assumé, voir plus haut)
- **Zod** : schémas partagés client/serveur, une seule source pour la validation
- **Zustand** : état central du questionnaire côté client
- **Auth.js v5** (credentials) pour l'espace admin uniquement ; les clients accèdent par lien à jeton
- Stockage fichiers **compatible S3** (MinIO en local, Cloudflare R2 ou S3 en prod), envoi direct par URL présignée
- Emails : **Resend** (ou SMTP via Nodemailer, configurable)
- Tests : **Vitest** (logique métier), **Playwright** (parcours complet)
- Gestionnaire de paquets : **pnpm**

## Commandes

```bash
pnpm dev            # serveur de dev
pnpm build          # build production
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm test           # vitest run
pnpm test:e2e       # playwright
pnpm db:up          # docker compose up -d (inutile en dev : base MySQL locale, stockage local)
pnpm db:migrate     # prisma migrate dev
pnpm db:seed        # admin par défaut + 1 brief de démo
pnpm db:studio      # prisma studio

# Lancer un seul test
pnpm vitest run tests/unit/conditions.test.ts   # un fichier
pnpm vitest run -t "nom du test"                # par nom
pnpm playwright test tests/e2e/xxx.spec.ts      # un parcours e2e
```

## Architecture en bref

Lire `docs/ARCHITECTURE.md` pour le détail ; points qui traversent plusieurs fichiers :

- **Réponses = un seul document JSON** (`Brief.data`, `jsonb`, typé `BriefData`). Les fichiers sont des lignes `BriefFile` ; `data` ne contient que leurs ids. Les colonnes de liste (`companyName`, `progress`, contact…) sont **dénormalisées à chaque sauvegarde** (`docs/DATA_MODEL.md` §5). `data.schema_version` + `migrate.ts` gèrent l'évolution de forme.
- **`conditions.ts` → `visible(path, data)`** est utilisé à la fois par l'UI (affichage) et par les `stepSchemas` (validation) : un champ masqué n'est jamais exigé. Ne jamais dupliquer une condition ailleurs.
- **Deux schémas Zod** : `briefDataDraftSchema` (tolérant, pour la sauvegarde auto) et `stepSchemas[key]` (strict, par étape, pour la navigation et la soumission).
- **Flux client** : store Zustand par brief (créé dans `BriefProvider` depuis les données serveur) → `set(path, value)` → `normalize` → `useAutosave` (debounce 1,5 s, copie `localStorage`, reprise réseau) → `PATCH /api/b/{token}` avec **verrou optimiste par `version`** (409 `VERSION_CONFLICT`) ; un brief non `DRAFT` renvoie 409 `BRIEF_LOCKED`.
- **Fichiers** : demande d'URL présignée → PUT direct navigateur → S3 → confirmation serveur (`HeadObject`) qui passe le `BriefFile` de `PENDING` à `UPLOADED`. Le serveur ne fait jamais transiter le contenu.
- **Soumission** : valide toutes les `stepSchemas` (422 `INCOMPLETE` sinon), passe en `SUBMITTED`, emails via `after()`. Ensuite `/b/{token}/*` est en lecture seule.
- **Admin** : Server Components + Server Actions ; le résumé de la fiche réutilise `summary.ts`, comme le récapitulatif client.
- **Tout accès BDD dans `src/server/`** : prévu pour pouvoir ajouter plus tard un filtre multi-agences à un seul endroit.
- Tous les textes d'interface passent par `src/lib/i18n/fr.ts`.

## Règles de travail

1. **Un jalon à la fois.** À la fin de chaque jalon : lance `pnpm typecheck && pnpm lint && pnpm test`, résume ce qui a été fait, liste les écarts éventuels par rapport aux docs, puis **arrête-toi et attends la validation** avant le jalon suivant.
2. **`docs/QUESTIONNAIRE.md` fait foi** pour les libellés, les codes d'options, les champs obligatoires et les conditions. Si quelque chose y est ambigu ou contradictoire, pose la question au lieu de deviner.
3. **La logique métier vit dans `src/lib/brief/`** (schémas, conditions, normalisation, export, résumé). C'est du TypeScript pur, testé unitairement, sans dépendance à React ni à Next. Les composants l'appellent, ils ne la dupliquent pas.
4. **Une seule validation** : les schémas Zod par étape servent à la fois dans le navigateur (messages d'erreur) et dans l'API (refus des données invalides à la soumission).
5. **Texte de l'interface en français**, code et noms techniques en anglais. Les messages d'erreur sont courts, polis et disent quoi faire.
6. **Pas de nouvelle dépendance sans justification** dans le résumé du jalon.
7. **Poste de développement sous Windows** : les scripts npm doivent fonctionner sous PowerShell (utiliser `rimraf` et `cross-env`, jamais `rm -rf` ni `VAR=x cmd`).
8. **Ne jamais committer `.env`**. Toute nouvelle variable d'environnement va dans `.env.example`, avec un commentaire.
9. **Connexions lentes (3G)** : pages légères, images compressées dans le navigateur avant l'envoi, sauvegarde résistante aux coupures réseau.
10. Commits petits et explicites, en anglais, format conventional commits (`feat:`, `fix:`, `chore:`…).

## Conventions de code

- Server Components par défaut ; `"use client"` uniquement pour l'interactivité (champs, store, navigation du formulaire).
- Accès BDD uniquement côté serveur, via `src/server/` (jamais dans un composant client).
- Route handlers (`app/api/...`) pour l'API publique du questionnaire (sauvegarde auto en `fetch`), Server Actions pour les formulaires de l'admin.
- Toute entrée réseau est validée par Zod côté serveur. Toute réponse d'erreur suit `{ error: { code, message } }`.
- Composants de champ génériques et liés au store par un chemin (`path="company.city"`), comme dans le prototype.
- Accessibilité : `label` lié à chaque champ, `aria-invalid` et `aria-describedby` sur les erreurs, focus visible, cibles tactiles d'au moins 44 px, navigation complète au clavier.
- Pas de `any` implicite. Un `any` explicite doit être justifié par un commentaire.

## Glossaire

- **Brief** : l'ensemble des réponses d'un client pour un projet de site.
- **Lien client** : `/b/{token}`, l'URL unique envoyée au client ; elle sert aussi à reprendre plus tard.
- **Étape** : une des 12 sections ; **partie** : sous-groupe d'une étape, affiché seul sur mobile.
- **Référence** : identifiant lisible du brief, `BS-AAAAMMJJ-XXXX`.
