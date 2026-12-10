# DATA_MODEL — base de données, type `BriefData`, export JSON

## 1. Principe

- Les **réponses** du client sont stockées en **un seul document JSON** (`Brief.data`, colonne `jsonb`), typé par `BriefData` et validé par Zod. Le questionnaire évolue souvent : un document JSON évite une migration à chaque nouvelle question.
- Les **métadonnées** utiles aux listes et aux filtres (statut, progression, nom de l'entreprise, contact) sont **dénormalisées** dans des colonnes de `Brief`, mises à jour à chaque sauvegarde.
- Les **fichiers** sont des lignes `BriefFile`. `BriefData` ne contient que leurs **ids**.
- `data.schema_version` permet de migrer les anciens documents (`src/lib/brief/migrate.ts`) quand la forme change.

## 2. Type `BriefData` (`src/lib/brief/types.ts`)

Les clés correspondent à `QUESTIONNAIRE.md`. Le type est **dérivé du schéma Zod** (`z.infer<typeof briefDataSchema>`) : ne le maintiens pas à la main en parallèle.

```ts
type YN = '' | 'yes' | 'no';
type YNU = '' | 'yes' | 'no' | 'unknown';
type FileId = string;                       // id de BriefFile

interface BriefData {
  schema_version: 1;
  company: {
    legal_name: string; brand_name: string; sector: string; sector_other: string;
    short_description: string; founded_year: string; address: string; city: string; country: string;
    activity_zone: '' | 'local' | 'regional' | 'national' | 'international';
    has_website: YN; website_url: string; has_logo: YN; logo_files: FileId[];
  };
  business: {
    main_activity: string; products: string; services: string; key_offers: string; differentiators: string;
    has_prices: YN; price_display: string;
    items: { id: string; kind: 'product' | 'service'; name: string; description: string; price: string; featured: boolean; photo: FileId | null }[];
  };
  target_audience: {
    who: string; target: string; customer_kind: '' | 'b2c' | 'b2b' | 'both'; segments: string[]; segments_other: string;
    ideal_profile: string; regions: string; needs: string;
  };
  objectives: { goals: string[]; goal_other: string; priority: string };
  pages: { selected: string[]; other: string };
  features: {
    selected: string[]; other: string;
    catalogue: { product_count: string; categories: string; show_prices: YN; cta: string };
    booking: { method: string; services: string; availability: string };
    quote: { info_needed: string };
    gallery: { photo_count: string };
    documents: { list: string };
    client_area: { needs: string };
  };
  design: {
    has_brand_guide: YN; brand_guide_files: FileId[];
    brand_colors: Color[]; wanted_colors: Color[]; avoided_colors: Color[]; colors_note: string;
    styles: string[]; main_style: string;
    inspirations: { id: string; url: string; note: string }[]; inspiration_likes: string;
  };
  contents: { has_texts: '' | 'yes' | 'partial' | 'no'; writer: string; available_docs: string[]; files: FileId[]; notes: string };
  credibility: { selected: string[]; other: string; details: Record<string, { text: string; files: FileId[] }> };
  contact: {
    phone_main: string; phone_secondary: string; whatsapp: string; email: string;
    address_same_as_hq: boolean; address: string;
    hours: { day: 'Lundi'|'Mardi'|'Mercredi'|'Jeudi'|'Vendredi'|'Samedi'|'Dimanche'; open: boolean; from: string; to: string }[];
    hours_note: string;
    socials: { facebook: string; instagram: string; linkedin: string; tiktok: string; youtube: string; other: string };
    highlight: '' | 'phone' | 'whatsapp' | 'email' | 'form' | 'address';
  };
  seo: { languages: string[]; language_other: string; main_language: string; keywords: string[]; regions: string; has_gbp: YNU; indexed: YNU };
  technical: {
    has_domain: YNU; domain: string; has_hosting: YNU; hosting_provider: string;
    replace_site: YN; replace_url: string; wants_email: YNU; email_count: string; management: string;
  };
  budget: { currency: 'MGA' | 'EUR'; range: string; note: string };
  timeline: { launch_date: string; has_deadline: YN; deadline: string; deadline_reason: string; additional_info: string };
  project_contact: { full_name: string; role: string; email: string; phone: string; confirmed: boolean };
}
interface Color { hex: string; name: string }   // hex au format #RRGGBB
```

**Valeurs par défaut** (`emptyBriefData()`) : chaînes vides, tableaux vides, sauf `company.country = "Madagascar"`, `pages.selected = ["home","contact"]`, `seo.languages = ["fr"]`, `seo.main_language = "fr"`, `contact.address_same_as_hq = true`, `contact.hours` = lundi-vendredi ouverts 08:00–17:00 et samedi-dimanche fermés, `budget.currency = "MGA"`.

**Deux schémas Zod distincts** :
- `briefDataDraftSchema` : **permissif**, utilisé par la sauvegarde auto (types corrects, longueurs maximales, aucun champ obligatoire). Il garantit qu'aucun document corrompu n'est enregistré.
- `stepSchemas[key]` : validation métier **par étape** (obligatoires, conditions, formats), avec `superRefine` pour les règles qui croisent plusieurs champs. Utilisé en navigation, au récapitulatif et à la soumission.

Limites de taille : textes ≤ 200 caractères, textarea ≤ 4 000, `items` ≤ 100, `inspirations` ≤ 6, couleurs ≤ 6 par liste, `keywords` ≤ 30. Document JSON complet ≤ 256 Ko.

## 3. Schéma Prisma (`prisma/schema.prisma`)

```prisma
generator client { provider = "prisma-client-js" }
datasource db   { provider = "postgresql"; url = env("DATABASE_URL") }

enum BriefStatus { DRAFT SUBMITTED IN_REVIEW ACCEPTED ARCHIVED }
enum UploadStatus { PENDING UPLOADED FAILED }
enum EventType { CREATED OPENED STEP_COMPLETED SAVED_OFFLINE_SYNC SUBMITTED REOPENED STATUS_CHANGED EXPORTED RESUME_LINK_SENT }
enum Role { ADMIN MEMBER }

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String?
  passwordHash String
  role         Role     @default(ADMIN)
  createdAt    DateTime @default(now())
  briefs       Brief[]  @relation("CreatedBy")
  notes        BriefNote[]
}

model Brief {
  id              String      @id @default(cuid())
  reference       String      @unique            // BS-20261210-7K3Q
  token           String      @unique            // nanoid(32), lien client
  status          BriefStatus @default(DRAFT)
  data            Json                            // BriefData
  version         Int         @default(0)         // contrôle d'accès concurrent
  currentStep     Int         @default(0)
  completedSteps  String[]    @default([])
  progress        Int         @default(0)         // 0-100, dénormalisé
  // dénormalisés pour la liste admin
  companyName     String?
  contactName     String?
  contactEmail    String?
  // invitation
  inviteName      String?
  inviteEmail     String?
  internalNote    String?
  createdById     String?
  createdBy       User?       @relation("CreatedBy", fields: [createdById], references: [id])
  firstOpenedAt   DateTime?
  lastActivityAt  DateTime?
  submittedAt     DateTime?
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt
  files           BriefFile[]
  events          BriefEvent[]
  notes           BriefNote[]
  @@index([status, updatedAt])
}

model BriefFile {
  id           String       @id @default(cuid())
  briefId      String
  brief        Brief        @relation(fields: [briefId], references: [id], onDelete: Cascade)
  field        String       // chemin du champ : "contents.files", "company.logo_files", "business.items.<itemId>.photo", "credibility.details.<code>.files"
  category     String       // logo, brand_guide, photos_products, product_photo, certifications…
  originalName String
  mimeType     String
  sizeBytes    Int
  storageKey   String       @unique  // briefs/<briefId>/<fileId>-<slug>.<ext>
  width        Int?
  height       Int?
  status       UploadStatus @default(PENDING)
  createdAt    DateTime     @default(now())
  deletedAt    DateTime?    // suppression logique ; nettoyage du stockage par un job
  @@index([briefId])
}

model BriefEvent {
  id        String    @id @default(cuid())
  briefId   String
  brief     Brief     @relation(fields: [briefId], references: [id], onDelete: Cascade)
  type      EventType
  payload   Json?
  createdAt DateTime  @default(now())
  @@index([briefId, createdAt])
}

model BriefNote {
  id        String   @id @default(cuid())
  briefId   String
  brief     Brief    @relation(fields: [briefId], references: [id], onDelete: Cascade)
  authorId  String
  author    User     @relation(fields: [authorId], references: [id])
  body      String
  createdAt DateTime @default(now())
}

model RateLimit {           // limitation de débit simple, sans Redis
  key       String   @id
  count     Int
  resetAt   DateTime
}
```

**Référence** : `BS-` + date de création `AAAAMMJJ` + 4 caractères base32 sans ambiguïté (sans `0 O 1 I L`). En cas de collision sur l'index unique, on régénère.

## 4. Format d'export JSON (`buildExport(brief, files)`)

Fonction pure dans `src/lib/brief/export.ts`. Elle reçoit le brief et ses `BriefFile` et produit un document **auto-descriptif** : chaque valeur d'option devient `{ code, label }`, les champs masqués par une condition valent `null`, les chaînes vides valent `null`, et les fichiers sont résolus en métadonnées avec une URL de téléchargement signée (si demandée, valable 7 jours).

Clés de premier niveau, **dans cet ordre** :

```
reference, company, business, target_audience, objectives, pages, features, design, contents,
credibility, contact, seo, technical, budget, timeline, project_contact,
project_status, created_at, updated_at, submitted_at, meta
```

Exemple abrégé :

```json
{
  "reference": "BS-20261210-7K3Q",
  "company": {
    "legal_name": "SARL Tanà Bois", "brand_name": "Tanà Bois", "sector": "Artisanat",
    "short_description": "Menuiserie artisanale sur mesure.", "founded_year": 2015,
    "address": "Lot II A 12", "city": "Antananarivo", "country": "Madagascar",
    "activity_zone": { "code": "national", "label": "Nationale" },
    "existing_website": { "has_website": false, "url": null },
    "logo": { "available": true, "files": [ { "id": "clx…", "name": "logo.svg", "size_bytes": 18233, "mime_type": "image/svg+xml", "category": "logo", "url": "https://…signed…" } ] }
  },
  "business": {
    "main_activity": "…", "products": null, "services": "…", "key_offers": null, "differentiators": "…",
    "pricing": { "display_prices": true, "mode": { "code": "from", "label": "Prix « à partir de »" } },
    "items": [ { "type": "product", "name": "Table basse", "description": null, "price": "450 000 Ar", "featured": true, "photo": null } ]
  },
  "target_audience": { "customer_type": { "code": "both", "label": "Les deux" }, "segments": ["Particuliers", "Entreprises"], "current_customers": null, "desired_audience": null, "ideal_customer": null, "regions": null, "needs": null },
  "objectives": { "goals": [ { "code": "quotes", "label": "Obtenir des demandes de devis" } ], "main_priority": { "code": "quotes", "label": "Obtenir des demandes de devis" } },
  "pages": { "selected": [ { "code": "home", "label": "Accueil" } ], "count": 1 },
  "features": {
    "selected": [ { "code": "booking", "label": "Prise de rendez-vous", "specific_development": true } ],
    "whatsapp_number": null, "catalogue": null,
    "booking": { "method": { "code": "request_form", "label": "Formulaire de demande, confirmation manuelle" }, "appointment_types": null, "availability": null },
    "quote_request": null, "gallery": null, "downloadable_documents": null, "client_area": null
  },
  "design": { "has_logo": true, "has_brand_guide": false, "brand_guide_files": [], "colors": { "brand": [ { "hex": "#3F6212", "name": "vert olive" } ], "wanted": [], "avoid": [], "note": null }, "styles": [ … ], "main_style": { … }, "inspirations": [ { "url": "…", "note": "…" } ], "inspiration_likes": null },
  "contents": { "texts_available": { … }, "copywriting": { … }, "documents_available": [ … ], "files": [ { …, "category_label": "Photos des produits" } ], "notes": null },
  "credibility": [ { "code": "experience", "label": "Années d'expérience", "details": "Depuis 2015", "proof_files": [] } ],
  "contact": { "phone_main": "…", "phone_secondary": null, "whatsapp": "…", "email": "…", "address": "Lot II A 12, Antananarivo, Madagascar", "opening_hours": [ { "day": "Lundi", "open": true, "from": "08:00", "to": "17:00" } ], "opening_hours_note": null, "social": { "facebook": "…", "instagram": null, "linkedin": null, "tiktok": null, "youtube": null, "other": null }, "highlighted_contact": { "code": "whatsapp", "label": "WhatsApp" } },
  "seo": { "languages": [ … ], "main_language": { "code": "fr", "label": "Français" }, "keywords": ["menuiserie Antananarivo"], "target_locations": null, "google_business_profile": "Non", "already_indexed": "Je ne sais pas" },
  "technical": { "domain": { "owned": "Non", "name": null }, "hosting": { "owned": "Non", "provider": null }, "replace_existing_site": { "value": false, "url": null }, "professional_email": { "wanted": "Oui", "count": "3" }, "post_launch_management": { … } },
  "budget": { "currency": "MGA", "range": { "code": "mga_3_6", "label": "3 000 000 – 6 000 000 Ar" }, "note": null },
  "timeline": { "desired_launch_date": "2027-02-01", "has_deadline": false, "deadline": null, "deadline_reason": null, "additional_info": null },
  "project_contact": { "full_name": "Jean Rakoto", "role": "Gérant", "email": "jean@…", "phone": "+261 34 …", "accuracy_confirmed": true },
  "project_status": "SUBMITTED",
  "created_at": "2026-12-10T08:12:00.000Z",
  "updated_at": "2026-12-10T08:41:00.000Z",
  "submitted_at": "2026-12-10T08:41:00.000Z",
  "meta": { "tool": "BriefSite", "schema_version": 1, "exported_at": "…", "file_urls_expire_at": "…" }
}
```

Les règles de conversion détaillées (quel champ devient `null` sous quelle condition) reprennent exactement les conditions de `QUESTIONNAIRE.md`. Les tests Vitest de `export.ts` doivent couvrir chaque condition.

## 5. Calculs dénormalisés à chaque sauvegarde

- `companyName` = `brand_name` ou, à défaut, `legal_name`
- `contactName` / `contactEmail` = `project_contact.full_name` / `project_contact.email`
- `progress` = `round(nb d'étapes valides dans completedSteps / 12 × 100)`
- `lastActivityAt` = maintenant
