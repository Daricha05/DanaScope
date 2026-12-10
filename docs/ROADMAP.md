# ROADMAP — jalons et critères d'acceptation

Règle : **un jalon = une session Claude Code = une validation humaine.** Chaque jalon se termine par `pnpm typecheck && pnpm lint && pnpm test` au vert, un commit, puis un résumé (fait / écarts / questions). Les prompts correspondants sont dans `PROMPTS.md`.

| # | Jalon | Livrable | Durée indicative |
|---|---|---|---|
| M0 | Socle technique | projet qui démarre, BDD et MinIO dans Docker, outils de qualité | ½ j |
| M1 | Logique métier | `src/lib/brief/*` + tests unitaires | 1 j |
| M2 | Design system et champs | tokens, composants de champ, page de démonstration | 1 j |
| M3 | Coquille du questionnaire + étapes 1 à 4 | navigation, progression, validation, mobile | 1,5 j |
| M4 | Étapes 5 à 12 | les 12 étapes complètes (fichiers encore simulés) | 1,5 j |
| M5 | Persistance serveur | API à jeton, sauvegarde auto, reprise, hors ligne | 1 j |
| M6 | Fichiers réels | S3/MinIO, compression, limites, suppression | 1 j |
| M7 | Récapitulatif, envoi, export, emails | parcours client complet | 1 j |
| M8 | Espace admin | connexion, liste, création, fiche, statuts, exports | 1,5 j |
| M9 | Qualité et mise en production | tests e2e, accessibilité, performance, sécurité, déploiement | 1 j |
| M10 *(optionnel)* | Bonus | export PDF, brief en libre-service, rappels automatiques | — |

---

## M0 — Socle technique
- `create-next-app` (TypeScript, App Router, `src/`, Tailwind, ESLint), pnpm, `tsconfig` strict avec `noUncheckedIndexedAccess`.
- shadcn/ui initialisé ; lucide-react ; police Inter via `next/font`.
- Prisma initialisé (schéma vide pour l'instant) ; `docker-compose.yml` avec postgres:16 et minio (plus un service `mc` qui crée le bucket).
- Vitest (+ `@testing-library/react`, jsdom), Playwright installé (un test « la page d'accueil répond »).
- Prettier, scripts npm de `CLAUDE.md`, `.env.example`, `rimraf` et `cross-env`.
- Copier `docs/prototype/briefsite-prototype.html` dans `docs/prototype/`.

**Acceptation** : `pnpm db:up && pnpm dev` affiche une page ; `pnpm test` et `pnpm test:e2e` passent ; fonctionne sous Windows (PowerShell).

## M1 — Logique métier (`src/lib/brief`)
- `options.ts` (toutes les listes), `defaults.ts`, `schema.ts` (brouillon + 12 schémas d'étape), `types.ts`, `conditions.ts`, `normalize.ts`, `progress.ts`, `summary.ts`, `export.ts`, `path.ts`, `steps.ts` (métadonnées et groupes→champs, sans JSX ; icônes référencées par nom).
- Tests : chaque règle obligatoire et chaque condition de `QUESTIONNAIRE.md` (au moins un cas valide et un invalide), chaque règle de normalisation, `buildExport` sur un brief complet et sur un brief vide (clés de premier niveau dans l'ordre), `summary` pour les 12 étapes.

**Acceptation** : plus de 90 % de couverture sur `src/lib/brief` ; aucune dépendance à React ni à Next dans ce dossier.

## M2 — Design system et champs
- Tokens (`DESIGN_SYSTEM.md` §2) en clair et en sombre ; styles shadcn adaptés (boutons, champs, dialog, sheet, toast).
- Composants `fields/*` liés au store par `path` (store Zustand minimal, utilisé seulement pour la démo).
- Page `/dev/fields` (accessible uniquement en développement) qui montre chaque champ, ses états (vide, rempli, erreur, désactivé) et les révélations conditionnelles.

**Acceptation** : navigation complète au clavier ; rendu correct à 360, 768 et 1440 px ; contraste AA vérifié.

## M3 — Coquille du questionnaire + étapes 1 à 4
- Routes `/b/[token]`, `/b/[token]/[step]` (données en mémoire, avec un faux jeton `demo` pour l'instant).
- `BriefShell` : en-tête, bande de progression, navigation des étapes, panneau d'aide, pied fixe sur mobile, tiroir des étapes.
- Store complet : `set`, erreurs, `completedSteps`, état des étapes, minutes restantes, parties sur mobile.
- Navigation : « Enregistrer et continuer », « Précédent », navigation libre, focus sur la première erreur, toasts, encadré d'erreurs.
- Étapes 1 à 4 conformes à `QUESTIONNAIRE.md` (logo : zone d'envoi simulée).
- Page d'accueil du brief.

**Acceptation** : le comportement correspond au prototype pour les étapes 1 à 4 sur ordinateur et sur mobile ; le bouton Retour du navigateur fonctionne.

## M4 — Étapes 5 à 12
- Les 8 étapes restantes, avec tous les éditeurs spécifiques : éléments produits/services, couleurs, styles, inspirations, horaires, mots-clés, détails de crédibilité, devise et tranches de budget, case de confirmation.
- Synchronisation des champs partagés (`company.has_logo` aux étapes 1 et 6, `contact.whatsapp` aux étapes 5 et 9).
- `FileDropField` avec un fournisseur d'envoi **simulé** (interface `Uploader`), remplacé par le vrai au M6.

**Acceptation** : un test Playwright traverse les 12 étapes et vérifie chaque condition clé (logo, WhatsApp, rendez-vous, plusieurs langues → langue principale et Multilingue, échéance).

## M5 — Persistance serveur
- Schéma Prisma complet (`DATA_MODEL.md` §3), migration, seed (admin + brief `demo`).
- `src/server/briefs.ts`, routes `GET` et `PATCH /api/b/[token]`, limitation de débit, contrôle de version, champs dénormalisés, événements `OPENED` et `STEP_COMPLETED`.
- `useAutosave` (debounce, file d'envoi, `localStorage`, reprise après coupure, `sendBeacon`), `SaveIndicator`, restauration du brouillon local.
- Page `/pause` + envoi du lien de reprise (`EMAIL_PROVIDER=console` en dev).

**Acceptation** : je remplis 3 étapes, je ferme l'onglet, je rouvre le lien sur un autre navigateur et je retrouve tout. En mode hors ligne (DevTools), je continue à remplir, je reviens en ligne et tout se synchronise.

## M6 — Fichiers réels
- `storage.ts`, routes de fichiers, `useUpload` (XHR avec progression), compression des images, limites configurables, suppression, aperçus présignés, route de nettoyage protégée par `CRON_SECRET`.

**Acceptation** : envoi d'une image de 8 Mo compressée à moins de 1,5 Mo ; un PDF de 12 Mo est refusé avec un message clair ; la suppression retire le fichier du brief.

## M7 — Récapitulatif, envoi, export, emails
- Page `/recapitulatif`, fenêtre « Quelques informations manquent », soumission (422 → liste des étapes à compléter), page `/merci` (texte exact), passage en lecture seule.
- Export JSON (fichier téléchargé + fenêtre avec bouton Copier).
- Emails (React Email) : notification à l'agence avec le JSON en pièce jointe, confirmation au client, lien de reprise, invitation.

**Acceptation** : le JSON exporté respecte l'ordre des clés et les règles de `DATA_MODEL.md` §4 ; l'email de l'agence arrive (console ou Resend).

## M8 — Espace admin
- Auth.js (credentials, argon2), middleware, page de connexion avec limitation de débit.
- Liste (filtres, recherche, tri, pagination), création (lien copiable, email facultatif), fiche détaillée (résumé, fichiers, frise des événements, notes), changement de statut, réouverture, exports JSON et ZIP, suppression.

**Acceptation** : je crée un brief, j'envoie le lien, le client le remplit et l'envoie, et je le vois passer en `SUBMITTED` avec ses fichiers téléchargeables.

## M9 — Qualité et mise en production
- Playwright : parcours complet ordinateur et mobile (iPhone 13), reprise, hors ligne, fichiers, admin.
- Accessibilité : `@axe-core/playwright` sans violation sérieuse ; vérification au lecteur d'écran du récapitulatif.
- Performance : Lighthouse mobile ≥ 90 (performance et accessibilité) sur `/b/[token]/identite` ; JS de la page < 200 Ko gzip.
- Sécurité : en-têtes, CSP, revue des routes publiques, `pnpm audit`.
- Déploiement (option A ou B de `ARCHITECTURE.md` §11), `README.md` d'exploitation (sauvegardes, nettoyage, variables).

## M10 — Optionnel
- Export PDF du brief (`@react-pdf/renderer`) dans l'admin et pour le client.
- Brief en libre-service : `/nouveau` crée un brief et envoie le lien par email.
- Relance automatique : email au client après 3 jours d'inactivité sur un brouillon commencé.
- Multi-agences (voir `ARCHITECTURE.md` §9).
