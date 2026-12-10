/**
 * Listes d'options du questionnaire (docs/QUESTIONNAIRE.md §Listes d'options).
 * Les codes sont stables : ne jamais les renommer (ils sont stockés dans les briefs).
 * Les icônes sont référencées par leur nom lucide-react (pas d'import React ici).
 */

export interface Option<C extends string = string> {
  readonly code: C;
  readonly label: string;
}

export interface WarnOption<C extends string = string> extends Option<C> {
  /** Texte de l'avertissement « développement spécifique », si l'option en a un. */
  readonly warn?: string;
}

export interface IconOption<C extends string = string> extends Option<C> {
  readonly icon: string;
}

export interface StyleOption<C extends string = string> extends Option<C> {
  readonly description: string;
  readonly colors: readonly [string, string, string];
  readonly font: "sans" | "serif";
}

export interface CredibilityOption<C extends string = string> extends Option<C> {
  /** Placeholder du champ de détail. */
  readonly placeholder: string;
}

/** Liste dont code = libellé. */
const same = <const T extends readonly string[]>(labels: T) =>
  labels.map((label) => ({ code: label, label })) as { [K in keyof T]: Option<T[K]> };

export const YES_NO = [
  { code: "yes", label: "Oui" },
  { code: "no", label: "Non" },
] as const satisfies readonly Option[];

export const YES_NO_UNKNOWN = [
  { code: "yes", label: "Oui" },
  { code: "no", label: "Non" },
  { code: "unknown", label: "Je ne sais pas" },
] as const satisfies readonly Option[];

export const SECTORS = same([
  "Agriculture et agroalimentaire",
  "Artisanat",
  "BTP et construction",
  "Commerce et distribution",
  "Conseil et services aux entreprises",
  "Éducation et formation",
  "Énergie et environnement",
  "Finance et assurance",
  "Hôtellerie et restauration",
  "Immobilier",
  "Industrie et production",
  "Informatique et numérique",
  "Mode et beauté",
  "ONG et associations",
  "Santé et bien-être",
  "Tourisme et loisirs",
  "Transport et logistique",
  "Autre",
] as const);

export const ZONES = [
  { code: "local", label: "Locale" },
  { code: "regional", label: "Régionale" },
  { code: "national", label: "Nationale" },
  { code: "international", label: "Internationale" },
] as const satisfies readonly Option[];

export const PRICE_DISPLAY = [
  { code: "exact", label: "Prix exacts" },
  { code: "from", label: "Prix « à partir de »" },
  { code: "on_request", label: "Sur demande uniquement" },
  { code: "later", label: "À définir ensemble" },
] as const satisfies readonly Option[];

export const CUSTOMER_KIND = [
  { code: "b2c", label: "Des particuliers" },
  { code: "b2b", label: "Des entreprises" },
  { code: "both", label: "Les deux" },
] as const satisfies readonly Option[];

export const SEGMENTS = same([
  "Particuliers",
  "Entreprises",
  "Organisations",
  "Administrations",
  "Revendeurs",
  "Distributeurs",
  "Grossistes",
  "Autres",
] as const);

export const GOALS = [
  { code: "present_company", label: "Présenter mon entreprise", icon: "Building2" },
  { code: "promote_products", label: "Faire connaître mes produits", icon: "Package" },
  { code: "present_services", label: "Présenter mes services", icon: "Wrench" },
  { code: "new_clients", label: "Trouver de nouveaux clients", icon: "Users" },
  { code: "quotes", label: "Obtenir des demandes de devis", icon: "FileSignature" },
  { code: "partners", label: "Trouver des distributeurs ou partenaires", icon: "Handshake" },
  { code: "calls", label: "Générer des appels téléphoniques", icon: "PhoneIncoming" },
  { code: "google", label: "Développer ma visibilité sur Google", icon: "Search" },
  { code: "credibility", label: "Renforcer ma crédibilité", icon: "ShieldCheck" },
  { code: "other", label: "Autre", icon: "Sparkles" },
] as const satisfies readonly IconOption[];

export const PAGES = [
  { code: "home", label: "Accueil" },
  { code: "about", label: "À propos" },
  { code: "history", label: "Notre histoire" },
  { code: "services", label: "Nos services" },
  { code: "products", label: "Nos produits" },
  { code: "portfolio", label: "Nos réalisations" },
  { code: "team", label: "Notre équipe" },
  { code: "partners", label: "Nos partenaires" },
  { code: "testimonials", label: "Témoignages" },
  { code: "blog", label: "Actualités / Blog" },
  { code: "contact", label: "Contact" },
  { code: "faq", label: "FAQ" },
  { code: "other", label: "Autre" },
] as const satisfies readonly Option[];

export const FEATURES = [
  { code: "contact_form", label: "Formulaire de contact" },
  { code: "whatsapp", label: "Bouton WhatsApp" },
  {
    code: "catalogue",
    label: "Catalogue de produits",
    warn: "Peut nécessiter un développement spécifique selon le nombre de produits.",
  },
  { code: "gallery", label: "Galerie photos" },
  { code: "quote", label: "Demande de devis" },
  {
    code: "booking",
    label: "Prise de rendez-vous",
    warn: "Nécessite un outil de réservation ou un développement spécifique.",
  },
  { code: "maps", label: "Carte Google Maps" },
  { code: "testimonials", label: "Témoignages clients" },
  {
    code: "blog",
    label: "Blog / Actualités",
    warn: "Implique une interface d'administration pour publier.",
  },
  { code: "downloads", label: "Téléchargement de documents" },
  {
    code: "client_area",
    label: "Espace client",
    warn: "Développement spécifique : comptes, connexion, sécurité.",
  },
  {
    code: "multilingual",
    label: "Multilingue",
    warn: "Chaque langue ajoute de la traduction et de la maintenance.",
  },
  { code: "other", label: "Autre" },
] as const satisfies readonly WarnOption[];

export const BOOKING_METHODS = [
  { code: "online_calendar", label: "Agenda en ligne avec créneaux réservables" },
  { code: "request_form", label: "Formulaire de demande, confirmation manuelle" },
  { code: "whatsapp_phone", label: "Redirection vers WhatsApp ou téléphone" },
  { code: "existing_tool", label: "Un outil que nous utilisons déjà (Calendly, etc.)" },
  { code: "unknown", label: "Je ne sais pas, conseillez-moi" },
] as const satisfies readonly Option[];

export const CATALOGUE_CTA = [
  { code: "contact", label: "Bouton « Nous contacter »" },
  { code: "quote", label: "Bouton « Demander un devis »" },
  { code: "whatsapp", label: "Commande via WhatsApp" },
  { code: "none", label: "Simple présentation" },
] as const satisfies readonly Option[];

export const STYLES = [
  {
    code: "minimal",
    label: "Moderne et minimaliste",
    description: "Beaucoup d'espace, peu de couleurs, typographie nette.",
    colors: ["#FFFFFF", "#E5E7EB", "#111827"],
    font: "sans",
  },
  {
    code: "premium",
    label: "Élégant et haut de gamme",
    description: "Tons sobres, détails raffinés, photos soignées.",
    colors: ["#1C1917", "#D6C7A1", "#F5F5F4"],
    font: "serif",
  },
  {
    code: "corporate",
    label: "Professionnel et corporate",
    description: "Structure claire, bleus profonds, sérieux.",
    colors: ["#0B3A6E", "#E8EEF6", "#3B82F6"],
    font: "sans",
  },
  {
    code: "vibrant",
    label: "Dynamique et coloré",
    description: "Couleurs vives, énergie, mouvements.",
    colors: ["#F97316", "#FACC15", "#EC4899"],
    font: "sans",
  },
  {
    code: "natural",
    label: "Naturel et écologique",
    description: "Verts, matières, lumière douce.",
    colors: ["#3F6212", "#D9E7C5", "#A16207"],
    font: "serif",
  },
  {
    code: "classic",
    label: "Classique et institutionnel",
    description: "Mise en page traditionnelle, rassurante.",
    colors: ["#7F1D1D", "#F3EFE6", "#1F2937"],
    font: "serif",
  },
  {
    code: "tech",
    label: "Technologique et innovant",
    description: "Contrastes forts, aspect produit numérique.",
    colors: ["#0F172A", "#22D3EE", "#7C3AED"],
    font: "sans",
  },
] as const satisfies readonly StyleOption[];

export const HAS_TEXTS = [
  { code: "yes", label: "Oui, nos textes sont prêts" },
  { code: "partial", label: "En partie" },
  { code: "no", label: "Non, pas encore" },
] as const satisfies readonly Option[];

export const WRITERS = [
  { code: "client", label: "Nous fournissons les textes" },
  { code: "client_help", label: "Nous avons quelques informations, mais avons besoin d'aide" },
  { code: "agency", label: "Nous souhaitons que vous rédigiez les textes" },
  { code: "coached", label: "Nous souhaitons être accompagnés" },
] as const satisfies readonly Option[];

export const DOC_TYPES = [
  { code: "logo", label: "Logo" },
  { code: "photos_company", label: "Photos de l'entreprise" },
  { code: "photos_products", label: "Photos des produits" },
  { code: "photos_projects", label: "Photos des réalisations" },
  { code: "videos", label: "Vidéos" },
  { code: "brochure", label: "Brochure commerciale" },
  { code: "catalogue_pdf", label: "Catalogue PDF" },
  { code: "presentation", label: "Présentation de l'entreprise" },
  { code: "other", label: "Autres documents" },
] as const satisfies readonly Option[];

export const CREDIBILITY = [
  {
    code: "certifications",
    label: "Certifications",
    placeholder: "Lesquelles ? Organisme, année…",
  },
  {
    code: "authorizations",
    label: "Autorisations officielles",
    placeholder: "Agréments, licences, numéros…",
  },
  {
    code: "lab",
    label: "Analyses de laboratoire",
    placeholder: "Laboratoire, type d'analyse, résultats publiables…",
  },
  { code: "standards", label: "Normes respectées", placeholder: "ISO, HACCP, normes locales…" },
  {
    code: "experience",
    label: "Années d'expérience",
    placeholder: "Depuis quand, parcours des fondateurs…",
  },
  {
    code: "clients_count",
    label: "Nombre de clients",
    placeholder: "Chiffre à afficher et période…",
  },
  {
    code: "projects_count",
    label: "Nombre de projets réalisés",
    placeholder: "Chiffre à afficher…",
  },
  { code: "production", label: "Chiffres de production", placeholder: "Volumes, capacités…" },
  {
    code: "testimonials",
    label: "Témoignages",
    placeholder: "Nom, fonction et accord des clients concernés…",
  },
  {
    code: "partners",
    label: "Partenaires commerciaux",
    placeholder: "Noms et logos autorisés…",
  },
  {
    code: "references",
    label: "Références clients",
    placeholder: "Clients que vous pouvez citer…",
  },
  { code: "awards", label: "Récompenses", placeholder: "Prix, concours, année…" },
  { code: "other", label: "Autres", placeholder: "Précisez…" },
] as const satisfies readonly CredibilityOption[];

export const HIGHLIGHT = [
  { code: "phone", label: "Téléphone" },
  { code: "whatsapp", label: "WhatsApp" },
  { code: "email", label: "Email" },
  { code: "form", label: "Formulaire" },
  { code: "address", label: "Adresse physique" },
] as const satisfies readonly Option[];

export const LANGUAGES = [
  { code: "fr", label: "Français" },
  { code: "en", label: "Anglais" },
  { code: "mg", label: "Malagasy" },
  { code: "other", label: "Autres" },
] as const satisfies readonly Option[];

export const MANAGEMENT = [
  { code: "self", label: "Nous souhaitons modifier nous-mêmes les contenus" },
  { code: "provider", label: "Nous souhaitons confier les modifications au prestataire" },
  { code: "low", label: "Nous souhaitons un site nécessitant peu de mises à jour" },
  { code: "unknown", label: "Nous ne savons pas encore" },
] as const satisfies readonly Option[];

export const CURRENCIES = [
  { code: "MGA", label: "Ariary (Ar)" },
  { code: "EUR", label: "Euro (€)" },
] as const satisfies readonly Option[];

/**
 * Tranches de budget par devise. Valeurs par défaut : modifiables ici sans toucher
 * au reste du code (les schémas et l'export lisent cette liste).
 */
export const BUDGETS = {
  MGA: [
    { code: "mga_lt_1_5", label: "Moins de 1 500 000 Ar" },
    { code: "mga_1_5_3", label: "1 500 000 – 3 000 000 Ar" },
    { code: "mga_3_6", label: "3 000 000 – 6 000 000 Ar" },
    { code: "mga_6_10", label: "6 000 000 – 10 000 000 Ar" },
    { code: "mga_gt_10", label: "Plus de 10 000 000 Ar" },
    { code: "unknown", label: "Je ne sais pas encore" },
  ],
  EUR: [
    { code: "eur_lt_300", label: "Moins de 300 €" },
    { code: "eur_300_600", label: "300 – 600 €" },
    { code: "eur_600_1200", label: "600 – 1 200 €" },
    { code: "eur_1200_2000", label: "1 200 – 2 000 €" },
    { code: "eur_gt_2000", label: "Plus de 2 000 €" },
    { code: "unknown", label: "Je ne sais pas encore" },
  ],
} as const satisfies Record<(typeof CURRENCIES)[number]["code"], readonly Option[]>;

export const DAYS = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
] as const;

/** Codes d'une liste, pour construire les enums Zod. */
export function codesOf<const T extends readonly Option[]>(
  options: T,
): [T[number]["code"], ...T[number]["code"][]] {
  return options.map((o) => o.code) as [T[number]["code"], ...T[number]["code"][]];
}

/** Libellé d'un code, ou "" si le code est vide ou inconnu. */
export function labelOf(options: readonly Option[], code: string): string {
  return options.find((o) => o.code === code)?.label ?? "";
}

/** Toutes les options ayant un avertissement « développement spécifique ». */
export function isSpecificDevelopment(featureCode: string): boolean {
  return FEATURES.some((f) => f.code === featureCode && "warn" in f);
}
