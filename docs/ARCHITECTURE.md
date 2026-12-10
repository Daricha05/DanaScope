# ARCHITECTURE — BriefSite (Next.js full stack)

## 1. Vue d'ensemble

```
Navigateur client ──(lien /b/{token})──► Next.js (App Router)
   │  Zustand store + Zod (validation)        │
   │  autosave PATCH (debounce 1,5 s)  ──────►│ Route handlers /api/b/[token]/*
   │  upload direct PUT ───────────► S3/MinIO │   └► src/server/* ─► Prisma ─► PostgreSQL
   │                                          │
Admin ──(/admin, Auth.js)───────────────────► │ Server Components + Server Actions
                                              └► Emails (Resend / SMTP)
```

## 2. Arborescence

```
.
├─ CLAUDE.md
├─ docs/                         # specs (ce dossier) + prototype HTML
├─ docker-compose.yml            # postgres:16, minio (+ création du bucket)
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts                    # admin par défaut + 1 brief de démo
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx              # police Inter (next/font), metadata, Toaster
│  │  ├─ page.tsx                # page vitrine minimale de l'outil (lien vers /admin)
│  │  ├─ b/[token]/
│  │  │  ├─ layout.tsx           # charge le brief (serveur) → BriefProvider ; 404 si jeton inconnu
│  │  │  ├─ page.tsx             # accueil du brief (Commencer / Reprendre)
│  │  │  ├─ [step]/page.tsx      # une étape : step = slug (identite, activite, clients, objectifs, pages, design, contenus, confiance, contact, langues-seo, technique, budget)
│  │  │  ├─ recapitulatif/page.tsx
│  │  │  ├─ pause/page.tsx       # « Votre progression est enregistrée »
│  │  │  └─ merci/page.tsx       # confirmation après envoi
│  │  ├─ admin/
│  │  │  ├─ login/page.tsx
│  │  │  ├─ (protected)/layout.tsx       # vérifie la session
│  │  │  ├─ (protected)/page.tsx         # liste des briefs
│  │  │  ├─ (protected)/briefs/new/page.tsx
│  │  │  └─ (protected)/briefs/[id]/page.tsx
│  │  └─ api/
│  │     ├─ b/[token]/route.ts                 # GET (état), PATCH (sauvegarde auto)
│  │     ├─ b/[token]/submit/route.ts          # POST
│  │     ├─ b/[token]/resume-link/route.ts     # POST (envoi du lien par email)
│  │     ├─ b/[token]/files/route.ts           # POST (demande d'URL présignée)
│  │     ├─ b/[token]/files/[fileId]/route.ts  # PATCH (confirmation), DELETE
│  │     ├─ b/[token]/export/route.ts          # GET JSON
│  │     ├─ admin/briefs/[id]/export/route.ts  # GET JSON (admin)
│  │     ├─ admin/briefs/[id]/files.zip/route.ts # GET ZIP en flux
│  │     └─ auth/[...nextauth]/route.ts
│  ├─ lib/brief/                 # LOGIQUE MÉTIER PURE (sans React, sans Next) — testée
│  │  ├─ options.ts              # toutes les listes de QUESTIONNAIRE.md
│  │  ├─ types.ts                # BriefData (z.infer)
│  │  ├─ schema.ts               # briefDataDraftSchema + stepSchemas
│  │  ├─ defaults.ts             # emptyBriefData()
│  │  ├─ steps.ts                # métadonnées des 12 étapes (key, slug, titre, short, icône, intro, aide, minutes, groupes→champs)
│  │  ├─ conditions.ts           # visible(path, data) : une règle par champ conditionnel
│  │  ├─ normalize.ts
│  │  ├─ progress.ts             # stepStatus, progress, remainingMinutes
│  │  ├─ summary.ts              # lignes du récapitulatif (libellé, valeur)
│  │  ├─ export.ts               # buildExport
│  │  ├─ migrate.ts              # montée de version de schema_version
│  │  └─ path.ts                 # getIn / setIn immuables typés
│  ├─ components/
│  │  ├─ ui/                     # shadcn (button, input, dialog, sheet, toast…)
│  │  ├─ brief/
│  │  │  ├─ BriefProvider.tsx    # crée le store Zustand à partir des données serveur
│  │  │  ├─ BriefShell.tsx       # en-tête, progression, barre latérale, aide, pied fixe
│  │  │  ├─ StepNav.tsx, ProgressBar.tsx, SaveIndicator.tsx, HelpPanel.tsx, MobileGroupPager.tsx
│  │  │  ├─ fields/              # Field, TextField, TextAreaField, SelectField, ChoiceField, YesNoField,
│  │  │  │                       # MultiField (chips|cards), ColorListField, TagsField, HoursField,
│  │  │  │                       # ItemsEditor, InspirationsField, FileDropField, Reveal, Notice
│  │  │  ├─ steps/               # Step01Company.tsx … Step12Budget.tsx (renvoient des groupes)
│  │  │  └─ recap/               # RecapSection, SubmitDialog, JsonDialog
│  │  └─ admin/                  # BriefTable, StatusBadge, BriefDetail, FileGrid, Timeline, NoteForm
│  ├─ stores/briefStore.ts       # Zustand : data, set(path,value), errors, completedSteps, saveState…
│  ├─ hooks/useAutosave.ts, useUpload.ts, useMediaQuery.ts
│  ├─ server/
│  │  ├─ db.ts                   # client Prisma (singleton)
│  │  ├─ briefs.ts               # getByToken, save, submit, reopen, create, list…
│  │  ├─ files.ts                # presign, confirm, delete, zip
│  │  ├─ storage.ts              # client S3 (@aws-sdk/client-s3 + s3-request-presigner)
│  │  ├─ email.ts                # sendSubmittedToAgency, sendConfirmationToClient, sendResumeLink
│  │  ├─ rateLimit.ts
│  │  └─ auth.ts                 # config Auth.js
│  └─ emails/                    # gabarits React Email
├─ tests/
│  ├─ unit/                      # vitest : schema, conditions, normalize, export, summary, progress
│  └─ e2e/                       # playwright : parcours complet ordinateur + mobile, reprise, upload
└─ .env.example
```

## 3. État côté client

- **Un store Zustand par brief**, créé dans `BriefProvider` avec les données du serveur (`data`, `version`, `completedSteps`, `currentStep`, `status`).
- `set(path, value)` : `setIn` immuable → `normalize` → efface l'erreur du champ → marque l'état « modifié » → déclenche la sauvegarde auto.
- Les composants de champ lisent leur valeur avec un **sélecteur par chemin** (`useBriefValue(path)`), pour ne pas re-rendre tout le formulaire à chaque frappe.
- Les erreurs (`Record<path, message>`) viennent de `stepSchemas[key].safeParse(data)`, converties par un utilitaire `zodToFieldErrors`.
- `visible(path, data)` (`conditions.ts`) décide de l'affichage des champs conditionnels. Les schémas d'étape utilisent **la même fonction**, pour ne jamais exiger un champ masqué.

## 4. Sauvegarde automatique et reprise

**PATCH `/api/b/{token}`** — corps : `{ data, version, currentStep, completedSteps }`

1. Limitation de débit (60 requêtes par minute et par jeton).
2. Brief introuvable → 404 ; statut ≠ `DRAFT` → 409 `BRIEF_LOCKED`.
3. `briefDataDraftSchema.parse(data)` puis `normalize`.
4. `version` différente de celle en base → 409 `VERSION_CONFLICT` avec la version serveur. Le client affiche « Vos réponses ont été modifiées ailleurs » et propose de recharger. Avec un seul utilisateur par lien, c'est rare : on reste simple.
5. Mise à jour de `data`, `version + 1`, des champs dénormalisés et de `lastActivityAt`. Réponse `{ version, savedAt }`.

**Côté client (`useAutosave`)** :
- debounce de 1,5 s, une seule requête à la fois (la suivante attend et envoie l'état le plus récent) ;
- avant chaque envoi, copie dans `localStorage` (`briefsite:{token}`) ;
- en cas d'échec réseau : indicateur « Hors ligne, enregistré sur cet appareil », nouvelle tentative avec attente croissante (2, 4, 8… 60 s) et sur l'événement `online` ;
- au chargement, si la copie locale est **plus récente** que `updatedAt` côté serveur (brouillon fait hors ligne), proposer « Restaurer les réponses enregistrées sur cet appareil » ;
- `beforeunload` : si des modifications ne sont pas envoyées, `navigator.sendBeacon` vers `/api/b/{token}` (variante POST acceptée par la route).
- « Enregistrer et continuer » force une sauvegarde immédiate.

**Reprise** : le lien `/b/{token}` suffit, sur n'importe quel appareil. `/b/{token}/pause` propose d'envoyer ce lien par email (POST `resume-link`, 3 envois par heure au maximum).

## 5. Fichiers

1. Le client choisit un fichier. Vérifications dans le navigateur : type autorisé, taille (10 Mo, 50 Mo pour une vidéo, 150 Mo au total par brief, configurable par variables d'environnement).
2. Les images JPEG, PNG et WebP de plus de 1 Mo sont **compressées dans le navigateur** (`browser-image-compression`, 2 400 px de côté maximum, qualité 0,82). Les SVG, PDF et logos ne sont jamais recompressés.
3. POST `/api/b/{token}/files` `{ field, category, name, mimeType, size }` → le serveur revérifie, crée un `BriefFile` `PENDING` et renvoie `{ fileId, uploadUrl, headers }` (PUT présigné, valable 10 min).
4. Envoi direct vers S3 en `XMLHttpRequest` (pour suivre la progression) et barre de progression réelle.
5. PATCH `/api/b/{token}/files/{fileId}` → le serveur fait un `HeadObject` (taille et type réels), passe le fichier en `UPLOADED` et lit les dimensions des images. Le client ajoute alors l'id dans `data` au bon chemin.
6. Suppression : DELETE → suppression logique (`deletedAt`) puis retrait de l'id de `data`. Un job de nettoyage (route cron protégée) supprime dans le stockage les fichiers supprimés ou restés `PENDING` depuis plus de 24 h.
7. Aperçus : URL GET présignée (1 h) renvoyée avec l'état du brief, ou URL d'objet local tant que la page est ouverte.

Types autorisés : `image/jpeg, image/png, image/webp, image/gif, image/svg+xml, application/pdf, video/mp4, video/quicktime, video/webm, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document, application/vnd.ms-powerpoint, application/vnd.openxmlformats-officedocument.presentationml.presentation, application/postscript (ai, eps)`. Les SVG ne sont jamais affichés en ligne dans l'admin (risque XSS) : `<img>` uniquement, ou téléchargement.

## 6. Soumission

POST `/api/b/{token}/submit` :
1. Sauvegarde de l'état reçu (même procédure que le PATCH).
2. Validation de **toutes** les `stepSchemas`. En cas d'échec → 422 `{ error: { code: 'INCOMPLETE', steps: [{ key, count }] } }`.
3. Transaction : `status = SUBMITTED`, `submittedAt`, `completedSteps` = toutes les étapes, événement `SUBMITTED`.
4. En arrière-plan (`after()` de Next.js) : email à l'agence (référence, entreprise, lien admin, JSON en pièce jointe) et email de confirmation au client.
5. Redirection vers `/b/{token}/merci`.

Après l'envoi, toute visite de `/b/{token}/*` redirige vers `/merci` (lecture seule : récapitulatif consultable, téléchargement du JSON).

## 7. Admin

- **Auth.js v5**, fournisseur credentials, mots de passe hachés en **argon2id** (`@node-rs/argon2`), session JWT, middleware sur `/admin/(protected)`.
- **Liste** : Server Component, pagination côté serveur (25 par page), filtres de statut dans l'URL (`?status=SUBMITTED&q=bois`).
- **Création** : Server Action → `nanoid(32)` pour le jeton, référence, `data = emptyBriefData()` (avec `company.brand_name` et `project_contact.email` préremplis si l'admin les a saisis), événement `CREATED`, email d'invitation facultatif.
- **Fiche** : même composant de résumé que le récapitulatif client (`summary.ts`), en lecture seule ; galerie de fichiers ; frise des événements ; notes ; actions (changer le statut, rouvrir, copier le lien, télécharger le JSON ou le ZIP, supprimer avec confirmation).
- **ZIP** : flux généré à la volée (`archiver`), dossiers par catégorie, plus `brief.json` à la racine.

## 8. Sécurité

- Jeton client : `nanoid(32)` (alphabet URL-safe, plus de 190 bits). Les pages `/b/*` sont en `noindex` et envoient `Referrer-Policy: no-referrer`.
- Limitation de débit : sur toutes les routes `/api/b/*` (par jeton et par IP) et sur la connexion admin (5 essais par 15 min et par IP).
- Validation Zod de toutes les entrées ; réponses d'erreur génériques (aucune trace de pile).
- En-têtes (via `next.config.ts`) : CSP stricte, `X-Content-Type-Options`, `Frame-Options DENY`, HSTS en production.
- Les URLs présignées sont limitées à une clé précise (`briefs/<briefId>/<fileId>-…`), à un `Content-Type` et à une taille (`ContentLength`).
- Suppression d'un brief : supprime ses fichiers du stockage (job) et la ligne en base.

## 9. Évolutivité (sans le développer en v1)

- **Multi-agences** : ajouter plus tard un modèle `Agency` et `agencyId` sur `User` et `Brief`, filtrer toutes les requêtes de `src/server/` par agence. En v1, garder **tout accès BDD dans `src/server/`** pour que l'ajout du filtre se fasse à un seul endroit.
- **Questionnaires personnalisés** : `steps.ts` et `options.ts` sont des données ; on pourra plus tard les charger depuis la base.
- **Interface traduite** : tous les textes de l'interface passent par un dictionnaire `src/lib/i18n/fr.ts`, même s'il n'y a qu'une langue en v1.

## 10. Variables d'environnement (`.env.example`)

```
DATABASE_URL=postgresql://briefsite:briefsite@localhost:5432/briefsite
AUTH_SECRET=                      # openssl rand -base64 32
APP_URL=http://localhost:3000     # utilisée dans les emails et les liens
S3_ENDPOINT=http://localhost:9000 # vide pour AWS
S3_REGION=auto
S3_BUCKET=briefsite
S3_ACCESS_KEY_ID=minio
S3_SECRET_ACCESS_KEY=minio12345
S3_FORCE_PATH_STYLE=true          # true pour MinIO
EMAIL_PROVIDER=resend             # resend | smtp | console (dev : affiche dans le terminal)
RESEND_API_KEY=
SMTP_URL=
EMAIL_FROM="BriefSite <brief@ton-domaine.mg>"
AGENCY_NOTIFY_EMAIL=
UPLOAD_MAX_FILE_MB=10
UPLOAD_MAX_VIDEO_MB=50
UPLOAD_MAX_TOTAL_MB=150
SEED_ADMIN_EMAIL=admin@briefsite.local
SEED_ADMIN_PASSWORD=change-me
CRON_SECRET=
```

## 11. Déploiement

- **Option A** : Vercel, avec Neon ou Supabase pour PostgreSQL et Cloudflare R2 pour les fichiers. Simple, avec un CDN mondial.
- **Option B** : VPS (OVH, Simafri…) avec `output: 'standalone'`, Docker et Caddy en reverse proxy (HTTPS automatique) ; PostgreSQL et MinIO sur la même machine, ou R2.
- Dans les deux cas : `prisma migrate deploy` au démarrage, sauvegarde quotidienne de la base, job de nettoyage des fichiers une fois par jour.
