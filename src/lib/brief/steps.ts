import type { BriefPath, StepKey } from "./types";

/**
 * Métadonnées des 12 étapes (docs/QUESTIONNAIRE.md). Données pures, sans JSX :
 * les icônes sont référencées par leur nom lucide-react.
 */

export const STEP_KEYS = [
  "company",
  "business",
  "target_audience",
  "objectives",
  "pages",
  "design",
  "contents",
  "credibility",
  "contact",
  "seo",
  "technical",
  "budget",
] as const;

export interface StepGroup {
  title: string;
  description?: string;
  /**
   * Champs de la partie. Un chemin couvre aussi ses sous-chemins
   * (ex. "business.items" couvre "business.items.0.name").
   */
  fields: BriefPath[];
}

export interface StepDefinition {
  key: StepKey;
  /** Numéro affiché (1 à 12). */
  number: number;
  /** Segment d'URL : /b/{token}/{slug}. */
  slug: string;
  title: string;
  short: string;
  icon: string;
  minutes: number;
  intro: string;
  help: string[];
  groups: StepGroup[];
}

export const STEPS: readonly StepDefinition[] = [
  {
    key: "company",
    number: 1,
    slug: "identite",
    title: "Identité de l'entreprise",
    short: "Identité",
    icon: "Building2",
    minutes: 2,
    intro:
      "Commençons par découvrir votre entreprise. Ces informations nous permettront de mieux comprendre votre activité.",
    help: [
      "Le nom commercial est celui que vos clients connaissent ; il peut différer du nom officiel.",
      "La description courte servira de base à l'accroche de votre page d'accueil.",
      "Pas de logo ? Aucun souci : nous pourrons en discuter.",
    ],
    groups: [
      {
        title: "Votre entreprise",
        fields: [
          "company.legal_name",
          "company.brand_name",
          "company.sector",
          "company.sector_other",
          "company.founded_year",
          "company.short_description",
        ],
      },
      {
        title: "Localisation",
        fields: ["company.address", "company.city", "company.country", "company.activity_zone"],
      },
      {
        title: "Site et logo",
        fields: [
          "company.has_website",
          "company.website_url",
          "company.has_logo",
          "company.logo_files",
        ],
      },
    ],
  },
  {
    key: "business",
    number: 2,
    slug: "activite",
    title: "Activité et produits/services",
    short: "Activité",
    icon: "Package",
    minutes: 3,
    intro: "Parlez-nous de ce que vous vendez. Plus vous êtes précis, plus le site sera juste.",
    help: [
      "Pensez à ce que vos clients vous demandent le plus souvent.",
      "Vos points forts deviendront les arguments clés du site.",
      "Les photos peuvent aussi être envoyées à l'étape 7.",
    ],
    groups: [
      {
        title: "Votre activité",
        fields: [
          "business.main_activity",
          "business.products",
          "business.services",
          "business.key_offers",
        ],
      },
      {
        title: "Ce qui vous distingue",
        fields: ["business.differentiators", "business.has_prices", "business.price_display"],
      },
      {
        title: "Liste détaillée",
        description: "Nom, description, prix et photo pour chaque élément.",
        fields: ["business.items"],
      },
    ],
  },
  {
    key: "target_audience",
    number: 3,
    slug: "clients",
    title: "Vos clients cibles",
    short: "Clients",
    icon: "Users",
    minutes: 2,
    intro: "Un bon site parle à la bonne personne. Aidez-nous à savoir à qui il s'adresse.",
    help: [
      "Le « client idéal » est celui que vous aimeriez avoir dix fois de plus.",
      "Leurs besoins nous aident à rédiger des textes qui convainquent.",
    ],
    groups: [
      {
        title: "Qui sont vos clients ?",
        fields: [
          "target_audience.customer_kind",
          "target_audience.segments",
          "target_audience.segments_other",
        ],
      },
      {
        title: "Votre cible",
        fields: ["target_audience.who", "target_audience.target", "target_audience.ideal_profile"],
      },
      {
        title: "Où et pourquoi",
        fields: ["target_audience.regions", "target_audience.needs"],
      },
    ],
  },
  {
    key: "objectives",
    number: 4,
    slug: "objectifs",
    title: "Objectifs du site web",
    short: "Objectifs",
    icon: "Target",
    minutes: 1,
    intro: "Que souhaitez-vous accomplir grâce à votre futur site web ?",
    help: [
      "Un site efficace sert d'abord un objectif principal.",
      "Votre priorité déterminera le bouton principal de la page d'accueil (appeler, demander un devis…).",
    ],
    groups: [
      { title: "Vos objectifs", fields: ["objectives.goals", "objectives.goal_other"] },
      { title: "Votre priorité", fields: ["objectives.priority"] },
    ],
  },
  {
    key: "pages",
    number: 5,
    slug: "pages",
    title: "Pages et fonctionnalités souhaitées",
    short: "Pages",
    icon: "LayoutTemplate",
    minutes: 2,
    intro: "Composez votre site : les pages, puis les fonctionnalités utiles à vos visiteurs.",
    help: [
      "Un site vitrine compte en général 4 à 7 pages.",
      "Les fonctionnalités marquées d'un triangle demandent plus de travail : elles restent possibles, elles influencent simplement le devis.",
    ],
    groups: [
      { title: "Pages du site", fields: ["pages.selected", "pages.other"] },
      {
        title: "Fonctionnalités",
        fields: ["features.selected", "features.other", "contact.whatsapp"],
      },
      {
        title: "Précisions sur vos fonctionnalités",
        description: "Quelques questions selon vos choix.",
        fields: [
          "features.catalogue",
          "features.booking",
          "features.quote",
          "features.gallery",
          "features.documents",
          "features.client_area",
        ],
      },
    ],
  },
  {
    key: "design",
    number: 6,
    slug: "design",
    title: "Identité visuelle et design",
    short: "Design",
    icon: "Palette",
    minutes: 2,
    intro: "Définissons ensemble l'ambiance visuelle de votre site.",
    help: [
      "Une charte graphique décrit vos couleurs, polices et règles d'usage du logo.",
      "Les sites d'inspiration n'ont pas besoin d'être dans votre secteur.",
      "Indiquer les couleurs à éviter est souvent aussi utile que l'inverse.",
    ],
    groups: [
      {
        title: "Vos éléments existants",
        fields: [
          "company.has_logo",
          "company.logo_files",
          "design.has_brand_guide",
          "design.brand_guide_files",
        ],
      },
      {
        title: "Couleurs",
        fields: [
          "design.brand_colors",
          "design.wanted_colors",
          "design.avoided_colors",
          "design.colors_note",
        ],
      },
      { title: "Style", fields: ["design.styles", "design.main_style"] },
      { title: "Inspirations", fields: ["design.inspirations", "design.inspiration_likes"] },
    ],
  },
  {
    key: "contents",
    number: 7,
    slug: "contenus",
    title: "Contenus et documents disponibles",
    short: "Contenus",
    icon: "FolderOpen",
    minutes: 3,
    intro: "Textes, photos, brochures : faisons le point sur ce qui existe déjà.",
    help: [
      "Des photos réelles de votre équipe et de vos produits rassurent bien plus que des photos génériques.",
      "Vous pouvez ajouter des fichiers plus tard : rien n'est bloquant.",
    ],
    groups: [
      { title: "Textes", fields: ["contents.has_texts", "contents.writer"] },
      {
        title: "Documents à fournir",
        fields: ["contents.available_docs", "contents.files", "contents.notes"],
      },
    ],
  },
  {
    key: "credibility",
    number: 8,
    slug: "confiance",
    title: "Crédibilité et éléments de confiance",
    short: "Confiance",
    icon: "ShieldCheck",
    minutes: 2,
    intro: "Quels éléments permettent de rassurer vos futurs clients ?",
    help: [
      "Les chiffres concrets (années, clients, projets) sont parmi les éléments les plus convaincants.",
      "Pour les témoignages et logos de partenaires, assurez-vous d'avoir leur accord.",
    ],
    groups: [
      { title: "Éléments de confiance", fields: ["credibility.selected"] },
      {
        title: "Détails et justificatifs",
        description:
          "Une courte description pour chaque élément choisi, et un justificatif si vous en avez un.",
        fields: ["credibility.details"],
      },
    ],
  },
  {
    key: "contact",
    number: 9,
    slug: "contact",
    title: "Coordonnées et moyens de contact",
    short: "Contact",
    icon: "PhoneCall",
    minutes: 2,
    intro: "Comment vos clients pourront-ils vous joindre ?",
    help: [
      "Ces coordonnées seront visibles publiquement sur le site.",
      "Mettre en avant un seul moyen de contact augmente souvent le nombre de demandes.",
    ],
    groups: [
      {
        title: "Téléphone et email",
        fields: [
          "contact.phone_main",
          "contact.phone_secondary",
          "contact.whatsapp",
          "contact.email",
        ],
      },
      {
        title: "Adresse et horaires",
        fields: [
          "contact.address_same_as_hq",
          "contact.address",
          "contact.hours",
          "contact.hours_note",
        ],
      },
      { title: "Réseaux sociaux", fields: ["contact.socials"] },
      { title: "Contact mis en avant", fields: ["contact.highlight"] },
    ],
  },
  {
    key: "seo",
    number: 10,
    slug: "langues-seo",
    title: "Référencement et langues",
    short: "Langues & SEO",
    icon: "Globe2",
    minutes: 2,
    intro: "Pour que vos clients vous trouvent sur Google, dans la bonne langue.",
    help: [
      "Pensez aux mots que tapent vos clients, pas forcément à vos termes techniques.",
      "La fiche Google Business Profile est la fiche qui apparaît sur Google Maps.",
    ],
    groups: [
      { title: "Langues", fields: ["seo.languages", "seo.language_other", "seo.main_language"] },
      {
        title: "Visibilité sur Google",
        fields: ["seo.keywords", "seo.regions", "seo.has_gbp", "seo.indexed"],
      },
    ],
  },
  {
    key: "technical",
    number: 11,
    slug: "technique",
    title: "Domaine, hébergement et gestion future",
    short: "Technique",
    icon: "Server",
    minutes: 1,
    intro: "Quelques questions pratiques. Si vous ne savez pas, aucun souci : nous vous guiderons.",
    help: [
      "Le nom de domaine est l'adresse de votre site (ex. votre-entreprise.mg).",
      "L'hébergement est le serveur où le site est stocké.",
    ],
    groups: [
      {
        title: "Domaine et hébergement",
        fields: [
          "technical.has_domain",
          "technical.domain",
          "technical.has_hosting",
          "technical.hosting_provider",
        ],
      },
      {
        title: "Existant et emails",
        fields: [
          "technical.replace_site",
          "technical.replace_url",
          "technical.wants_email",
          "technical.email_count",
        ],
      },
      { title: "Après le lancement", fields: ["technical.management"] },
    ],
  },
  {
    key: "budget",
    number: 12,
    slug: "budget",
    title: "Budget, calendrier et validation",
    short: "Budget & validation",
    icon: "Wallet",
    minutes: 2,
    intro: "Dernière étape : vos contraintes de budget et de délai, puis la personne à contacter.",
    help: [
      "Le budget nous permet de vous proposer la solution la plus adaptée, sans surprise.",
      "Une date limite (salon, ouverture, saison) nous aide à planifier.",
    ],
    groups: [
      { title: "Budget", fields: ["budget.currency", "budget.range", "budget.note"] },
      { title: "Calendrier", fields: ["timeline"] },
      { title: "Responsable du projet", fields: ["project_contact"] },
    ],
  },
];

export const TOTAL_STEPS = STEPS.length;

const BY_KEY = new Map(STEPS.map((s) => [s.key, s]));
const BY_SLUG = new Map(STEPS.map((s) => [s.slug, s]));

export function getStep(key: StepKey): StepDefinition {
  const step = BY_KEY.get(key);
  if (!step) throw new Error(`Unknown step key: ${key}`);
  return step;
}

export function getStepBySlug(slug: string): StepDefinition | undefined {
  return BY_SLUG.get(slug);
}

/** Le chemin `path` appartient-il à `field` (égalité ou sous-chemin) ? */
export function isPathInField(path: string, field: string): boolean {
  return path === field || path.startsWith(`${field}.`);
}

/** Index de la partie d'une étape qui contient le champ `path`, ou -1. */
export function groupIndexOf(step: StepKey, path: string): number {
  return getStep(step).groups.findIndex((g) => g.fields.some((f) => isPathInField(path, f)));
}
