# QUESTIONNAIRE — spécification complète

**Source de vérité** pour les libellés, les clés, les options, les conditions d'affichage, la validation et la normalisation. Les clés correspondent au type `BriefData` (`DATA_MODEL.md` §2).

## Conventions

| Type | Composant | Valeur stockée |
|---|---|---|
| `text` | Champ texte | `string` |
| `textarea` | Zone de texte avec compteur de caractères | `string` |
| `select` | Liste déroulante | `string` (code) |
| `choice` | Choix unique en pastilles (`pills`) ou en lignes (`rows`) | `string` (code) ou `""` |
| `yesno` | `choice` Oui / Non | `"yes" \| "no" \| ""` |
| `yesnou` | `choice` Oui / Non / Je ne sais pas | `"yes" \| "no" \| "unknown" \| ""` |
| `multi` | Choix multiples en puces (`chips`) ou en cartes avec icône (`cards`) | `string[]` (codes) |
| `files` | Zone d'envoi de fichiers | `string[]` (ids de `BriefFile`) |
| `colors` | Liste de couleurs (sélecteur + nom), 6 maximum | `{ hex, name }[]` |
| `tags` | Mots-clés validés par Entrée ou virgule, retour arrière pour supprimer | `string[]` |
| `date` | Champ date | `"AAAA-MM-JJ"` |

- **Obl.** : ✅ = obligatoire (astérisque violet) ; sinon le champ affiche le badge « Facultatif ».
- **Condition** : le champ n'est affiché (et validé) que si la condition est vraie. Un champ masqué **garde sa valeur** dans le store, mais **l'export l'ignore** (voir `buildExport`).
- Un `choice` facultatif peut être désélectionné en cliquant à nouveau sur l'option active.
- Chaque étape est découpée en **parties** (`groups`). Sur ordinateur, toutes les parties sont affichées l'une sous l'autre ; sur mobile (< 640 px), une seule à la fois, avec un indicateur « Partie 2 sur 3 · Titre ».
- Durée estimée de chaque étape (minutes) : utilisée pour « ≈ N min restantes ».

---

## Étape 1 — Identité de l'entreprise
`key: company` · `short: Identité` · icône `Building2` · 2 min

Intro : « Commençons par découvrir votre entreprise. Ces informations nous permettront de mieux comprendre votre activité. »

Aide : « Le nom commercial est celui que vos clients connaissent ; il peut différer du nom officiel. » · « La description courte servira de base à l'accroche de votre page d'accueil. » · « Pas de logo ? Aucun souci : nous pourrons en discuter. »

**Partie « Votre entreprise »**

| Clé | Libellé | Type | Obl. | Condition / remarque |
|---|---|---|---|---|
| `company.legal_name` | Nom officiel de l'entreprise | text | ✳︎ | placeholder « Ex. SARL Tanà Bois » |
| `company.brand_name` | Nom commercial ou nom de marque | text | ✳︎ | ✳︎ au moins l'un des deux noms est requis |
| `company.sector` | Secteur d'activité | select | ✅ | options `SECTORS` |
| `company.sector_other` | Précisez votre secteur | text | ✅ | si `sector = "Autre"` |
| `company.founded_year` | Année de création | text (numérique) | | 4 chiffres, entre 1800 et l'année en cours |
| `company.short_description` | Description courte de l'entreprise | textarea | ✅ | aide : « En une ou deux phrases : ce que vous faites, pour qui. » |

**Partie « Localisation »**

| Clé | Libellé | Type | Obl. | Condition / remarque |
|---|---|---|---|---|
| `company.address` | Adresse du siège social | text | | |
| `company.city` | Ville | text | ✅ | |
| `company.country` | Pays | text | ✅ | valeur par défaut « Madagascar » |
| `company.activity_zone` | Zone d'activité | choice pills | | `ZONES` |

**Partie « Site et logo »**

| Clé | Libellé | Type | Obl. | Condition / remarque |
|---|---|---|---|---|
| `company.has_website` | Avez-vous déjà un site web ? | yesno | | |
| `company.website_url` | Adresse du site existant | text (url) | | si `has_website = yes` ; format URL vérifié si rempli |
| `company.has_logo` | Disposez-vous d'un logo ? | yesno | | **même champ** que celui de l'étape 6 |
| `company.logo_files` | Importez votre logo | files (catégorie `logo`) | | si `has_logo = yes` ; formats image, PDF, SVG, AI, EPS |
| — | Note : « Nous pourrons vous proposer la création d'un logo ou d'un logotype simple. » | info | | si `has_logo = no` |

Messages : nom manquant → « Indiquez au moins le nom officiel ou le nom commercial. » (affiché sous `brand_name`) · secteur → « Choisissez votre secteur d'activité. » · description → « Décrivez votre entreprise en une phrase. » · année → « Indiquez une année sur 4 chiffres (ex. 2015). » · URL → « Cette adresse ne semble pas valide. »

---

## Étape 2 — Activité et produits/services
`key: business` · `short: Activité` · icône `Package` · 3 min

Intro : « Parlez-nous de ce que vous vendez. Plus vous êtes précis, plus le site sera juste. »

Aide : « Pensez à ce que vos clients vous demandent le plus souvent. » · « Vos points forts deviendront les arguments clés du site. » · « Les photos peuvent aussi être envoyées à l'étape 7. »

**Partie « Votre activité »**

| Clé | Libellé | Type | Obl. |
|---|---|---|---|
| `business.main_activity` | Décrivez votre activité principale | textarea (4 lignes) | ✅ |
| `business.products` | Quels produits proposez-vous ? | textarea | |
| `business.services` | Quels services proposez-vous ? | textarea | |
| `business.key_offers` | Quels sont vos produits ou services les plus importants ? | textarea | |

**Partie « Ce qui vous distingue »**

| Clé | Libellé | Type | Obl. | Condition |
|---|---|---|---|---|
| `business.differentiators` | Qu'est-ce qui différencie votre entreprise de vos concurrents ? | textarea | | |
| `business.has_prices` | Avez-vous des tarifs à afficher ? | yesno | | |
| `business.price_display` | Comment souhaitez-vous afficher vos prix ? | choice pills | | si `has_prices = yes` ; `PRICE_DISPLAY` |

**Partie « Liste détaillée »** — éditeur dynamique `business.items[]`

- Boutons « Ajouter un produit » et « Ajouter un service ».
- Chaque élément : badge « Produit N » ou « Service N », case « À mettre en avant », bouton supprimer.
- Champs : `name` (Nom), `description` (facultatif), `price` (facultatif, **affiché seulement si `has_prices = yes`**), `photo` (un fichier image, facultatif, catégorie `product_photo`).
- État vide : « Aucun élément pour l'instant. »
- À l'export, les éléments sans nom, sans description et sans photo sont ignorés.

---

## Étape 3 — Vos clients cibles
`key: target_audience` · `short: Clients` · icône `Users` · 2 min

Intro : « Un bon site parle à la bonne personne. Aidez-nous à savoir à qui il s'adresse. »

**Partie « Qui sont vos clients ? »**

| Clé | Libellé | Type | Obl. | Condition |
|---|---|---|---|---|
| `target_audience.customer_kind` | Vos clients sont-ils des particuliers, des entreprises ou les deux ? | choice pills | ✅ | `CUSTOMER_KIND` |
| `target_audience.segments` | Types de clients | multi chips | ✅ (≥ 1) | `SEGMENTS` |
| `target_audience.segments_other` | Précisez les autres types de clients | text | ✅ | si `segments` contient `Autres` |

**Partie « Votre cible »** : `who` (Qui sont vos clients aujourd'hui ?), `target` (À qui souhaitez-vous vous adresser avec ce site ?), `ideal_profile` (Quel est le profil de votre client idéal ?) : textarea, facultatifs.

**Partie « Où et pourquoi »** : `regions` (Dans quelles régions se trouvent vos clients ? : text), `needs` (Quels sont leurs principaux besoins ? : textarea), facultatifs.

---

## Étape 4 — Objectifs du site web
`key: objectives` · `short: Objectifs` · icône `Target` · 1 min

Intro : « Que souhaitez-vous accomplir grâce à votre futur site web ? »

| Clé | Libellé | Type | Obl. | Condition |
|---|---|---|---|---|
| `objectives.goals` | Sélectionnez vos objectifs | multi **cards** avec icônes | ✅ (≥ 1) | `GOALS` |
| `objectives.goal_other` | Précisez votre autre objectif | text | ✅ | si `goals` contient `other` |
| `objectives.priority` | Quelle est votre priorité principale ? | choice **rows** | ✅ | options = **uniquement les objectifs cochés** (libellé de `other` remplacé par `goal_other` s'il est renseigné) ; aide : « Une seule réponse : elle guidera la structure de la page d'accueil. » |

État vide de la priorité : « Choisissez d'abord un ou plusieurs objectifs ci-dessus. »

---

## Étape 5 — Pages et fonctionnalités souhaitées
`key: pages` · `short: Pages` · icône `LayoutTemplate` · 2 min

Intro : « Composez votre site : les pages, puis les fonctionnalités utiles à vos visiteurs. »

**Partie « Pages du site »**

| Clé | Libellé | Type | Obl. | Condition |
|---|---|---|---|---|
| `pages.selected` | Quelles pages souhaitez-vous ? | multi chips | ✅ (≥ 1) | `PAGES` ; défaut `["home","contact"]` |
| `pages.other` | Quelles autres pages ? | text | ✅ | si contient `other` |

**Partie « Fonctionnalités »**

| Clé | Libellé | Type | Obl. | Condition |
|---|---|---|---|---|
| `features.selected` | Quelles fonctionnalités souhaitez-vous ? | multi chips | | `FEATURES` ; les options avec `warn` affichent un petit triangle orange |
| — | Encadré d'avertissement « Développement spécifique possible » listant les options `warn` cochées, avec leur texte | notice warn | | si au moins une option `warn` est cochée |
| `features.other` | Quelle autre fonctionnalité ? | text | ✅ | si contient `other` |
| `contact.whatsapp` | Numéro WhatsApp à utiliser | text (tel) | ✅ | si contient `whatsapp` ; **même champ** que l'étape 9 |

**Partie « Précisions sur vos fonctionnalités »** (sous-blocs selon les cases cochées ; sinon : « Aucune précision nécessaire pour les fonctionnalités choisies. »)

| Si coché | Clés |
|---|---|
| `catalogue` | `features.catalogue.product_count` (Combien de produits environ ?), `.categories` (Quelles catégories ?), `.show_prices` (Afficher les prix dans le catalogue ? : yesno), `.cta` (Que peut faire le visiteur sur une fiche produit ? : `CATALOGUE_CTA`) : tous facultatifs |
| `booking` | `features.booking.method` (Comment souhaitez-vous gérer les rendez-vous ? : choice rows `BOOKING_METHODS`, **✅ obligatoire**), `.services` (Pour quels types de rendez-vous ?), `.availability` (Disponibilités habituelles) |
| `quote` | `features.quote.info_needed` (Quelles informations demander au client pour établir un devis ? : textarea) |
| `gallery` | `features.gallery.photo_count` (Combien de photos environ ?) |
| `downloads` | `features.documents.list` (Quels documents rendre téléchargeables ?) |
| `client_area` | `features.client_area.needs` (Que doivent pouvoir faire vos clients dans leur espace ? : textarea) |

Messages : WhatsApp manquant → « Indiquez le numéro WhatsApp à relier au bouton. » ; numéro trop court (< 8 chiffres) → « Ce numéro semble incomplet. » ; rendez-vous → « Indiquez comment gérer les rendez-vous. »

---

## Étape 6 — Identité visuelle et design
`key: design` · `short: Design` · icône `Palette` · 2 min

Intro : « Définissons ensemble l'ambiance visuelle de votre site. »

**Partie « Vos éléments existants »**

| Clé | Libellé | Type | Condition |
|---|---|---|---|
| `company.has_logo` | Disposez-vous d'un logo ? | yesno | même champ que l'étape 1 ; aide : « N fichier(s) de logo déjà ajouté(s) à l'étape 1. » si des fichiers existent |
| `company.logo_files` | Importez votre logo | files | si `has_logo = yes` **et** aucun logo n'a encore été envoyé |
| `design.has_brand_guide` | Avez-vous une charte graphique ? | yesno | |
| `design.brand_guide_files` | Importez votre charte graphique | files (`brand_guide`) | si `has_brand_guide = yes` |

**Partie « Couleurs »** : `design.brand_colors` (Quelles sont les couleurs de votre entreprise ?), `design.wanted_colors` (Quelles couleurs souhaitez-vous utiliser sur le site ?), `design.avoided_colors` (Quelles couleurs souhaitez-vous éviter ?) : type `colors` ; `design.colors_note` (Une remarque sur les couleurs ? : textarea). Tout est facultatif.

**Partie « Style »**
- `design.styles` : cartes visuelles (aperçu : bandeau, « Aa » dans la police du style, 3 pastilles de couleur, faux bouton) ; choix multiple ; `STYLES`.
- `design.main_style` : « Quel est le style principal ? » (choice), affiché seulement si **2 styles ou plus** sont cochés. Avec un seul style coché, `main_style` prend automatiquement sa valeur. Le style principal porte un badge « Principal » sur sa carte.

**Partie « Inspirations »**
- `design.inspirations[]` : lignes `{ url, note }`, 6 maximum, bouton « Ajouter un lien » ; placeholders « https://exemple.com » et « Ce que vous aimez (couleurs, photos, menu…) ». Une URL remplie doit être valide : « Le lien « … » ne semble pas valide. »
- `design.inspiration_likes` : « Qu'appréciez-vous dans ces exemples ? » (textarea).

---

## Étape 7 — Contenus et documents disponibles
`key: contents` · `short: Contenus` · icône `FolderOpen` · 3 min

Intro : « Textes, photos, brochures : faisons le point sur ce qui existe déjà. »

| Clé | Libellé | Type | Obl. |
|---|---|---|---|
| `contents.has_texts` | Disposez-vous déjà des textes de présentation ? | choice pills `HAS_TEXTS` | |
| `contents.writer` | Qui rédigera les textes du site ? | choice rows `WRITERS` | ✅ |
| `contents.available_docs` | Quels documents pouvez-vous fournir ? | multi chips `DOC_TYPES` | |
| `contents.files` | Importez vos documents | files avec sélecteur « Type de document » | |
| `contents.notes` | Remarques sur vos contenus | textarea | |

- Le sélecteur de type propose les `DOC_TYPES` cochés, ou tous si aucun n'est coché.
- Sous la zone d'envoi, une jauge : « N fichiers dans votre brief · X Mo sur 150 Mo » (somme de **tous** les fichiers du brief).

---

## Étape 8 — Crédibilité et éléments de confiance
`key: credibility` · `short: Confiance` · icône `ShieldCheck` · 2 min

Intro : « Quels éléments permettent de rassurer vos futurs clients ? »

- `credibility.selected` : multi chips `CREDIBILITY`.
- Pour chaque élément coché, un bloc : titre, textarea `credibility.details[code].text` (placeholder = texte `d` de l'option), fichiers `credibility.details[code].files` (justificatif, catégorie = code).
- État vide : « Sélectionnez des éléments ci-dessus pour les détailler. »
- Aucun champ obligatoire.

---

## Étape 9 — Coordonnées et moyens de contact
`key: contact` · `short: Contact` · icône `PhoneCall` · 2 min

Intro : « Comment vos clients pourront-ils vous joindre ? »

**Partie « Téléphone et email »** : `phone_main`, `phone_secondary`, `whatsapp` (obligatoire si la fonctionnalité `whatsapp` est cochée), `email`.

**Partie « Adresse et horaires »**
- `contact.address_same_as_hq` (case, cochée par défaut) : « L'adresse à afficher est celle du siège (adresse, ville, pays) ».
- `contact.address` (Adresse physique à afficher) si la case est décochée.
- `contact.hours[]` : 7 lignes (Lundi → Dimanche), case ouvert/fermé et deux champs heure ; par défaut lundi-vendredi 08:00–17:00, samedi et dimanche fermés. Lien « Appliquer les horaires du premier jour ouvert à tous les jours ouverts ».
- `contact.hours_note` : Précision sur les horaires.

**Partie « Réseaux sociaux »** : `contact.socials.{facebook, instagram, linkedin, tiktok, youtube, other}`, facultatifs.

**Partie « Contact mis en avant »** : `contact.highlight` (Quel moyen de contact souhaitez-vous mettre en avant sur votre site ? : `HIGHLIGHT`, ✅).

Validation :
- au moins un parmi téléphone principal, WhatsApp ou email → sinon, sous `phone_main` : « Indiquez au moins un téléphone, un WhatsApp ou un email. » ;
- email valide si rempli ; téléphone d'au moins 8 chiffres si rempli ;
- `highlight = whatsapp` → `whatsapp` requis ; `= email` → `email` requis ; `= phone` → `phone_main` requis.

---

## Étape 10 — Référencement et langues
`key: seo` · `short: Langues & SEO` · icône `Globe2` · 2 min

Intro : « Pour que vos clients vous trouvent sur Google, dans la bonne langue. »

| Clé | Libellé | Type | Obl. | Condition |
|---|---|---|---|---|
| `seo.languages` | En quelles langues souhaitez-vous présenter votre site ? | multi `LANGUAGES` | ✅ (≥ 1) | défaut `["fr"]` |
| `seo.language_other` | Quelles autres langues ? | text | ✅ | si contient `other` |
| `seo.main_language` | Quelle est la langue principale du site ? | choice | ✅ | si **2 langues ou plus** |
| — | « Avec plusieurs langues, la fonctionnalité « Multilingue » est automatiquement incluse dans vos choix de l'étape 5. » | info | | si 2 langues ou plus |
| `seo.keywords` | Quels mots-clés vos clients utilisent-ils pour vous rechercher ? | tags | | |
| `seo.regions` | Dans quelles villes ou régions souhaitez-vous être visible ? | text | | |
| `seo.has_gbp` | Possédez-vous déjà une fiche Google Business Profile ? | yesnou | | |
| `seo.indexed` | Avez-vous déjà un site référencé sur Google ? | yesnou | | |

---

## Étape 11 — Domaine, hébergement et gestion future
`key: technical` · `short: Technique` · icône `Server` · 1 min

Intro : « Quelques questions pratiques. Si vous ne savez pas, aucun souci : nous vous guiderons. »

| Clé | Libellé | Type | Obl. | Condition |
|---|---|---|---|---|
| `technical.has_domain` | Possédez-vous déjà un nom de domaine ? | yesnou | | |
| `technical.domain` | Lequel ? | text | ✅ | si `has_domain = yes` |
| `technical.has_hosting` | Possédez-vous un hébergement web ? | yesnou | | |
| `technical.hosting_provider` | Chez quel hébergeur ? | text | | si `has_hosting = yes` |
| `technical.replace_site` | Avez-vous un site existant à remplacer ? | yesno | | |
| `technical.replace_url` | Adresse du site à remplacer | text (url) | | si `replace_site = yes` ; placeholder = `company.website_url` |
| `technical.wants_email` | Souhaitez-vous une adresse email professionnelle ? | yesnou | | |
| `technical.email_count` | Combien d'adresses ? | text | | si `wants_email = yes` |
| `technical.management` | Comment souhaitez-vous gérer le site après sa mise en ligne ? | choice rows `MANAGEMENT` | | |

---

## Étape 12 — Budget, calendrier et validation
`key: budget` · `short: Budget & validation` · icône `Wallet` · 2 min

Intro : « Dernière étape : vos contraintes de budget et de délai, puis la personne à contacter. »

**Partie « Budget »** : `budget.currency` (Devise : `MGA` Ariary (Ar) / `EUR` Euro (€), défaut `MGA`), `budget.range` (Quel est votre budget estimatif ? : options `BUDGETS[currency]`), `budget.note` (Remarque sur le budget).

**Partie « Calendrier »** : `timeline.launch_date` (date), `timeline.has_deadline` (yesno), `timeline.deadline` (date, ✅ si `has_deadline = yes`) et `timeline.deadline_reason` (si `has_deadline = yes`), `timeline.additional_info` (« Avez-vous des informations complémentaires à nous communiquer ? » : textarea 4 lignes).

**Partie « Responsable du projet »**

| Clé | Libellé | Obl. |
|---|---|---|
| `project_contact.full_name` | Nom et prénom | ✅ |
| `project_contact.role` | Fonction | |
| `project_contact.email` | Email | ✅ + format |
| `project_contact.phone` | Téléphone | ✅ + ≥ 8 chiffres |
| `project_contact.confirmed` | Case : « Je confirme que les informations communiquées sont exactes et peuvent être utilisées pour préparer mon projet de création de site web. » | ✅ (« Merci de cocher cette case pour valider votre brief. ») |

Le bouton principal de l'étape 12 s'appelle « Enregistrer et voir le récapitulatif ».

---

## Règles de normalisation (après chaque modification)

Fonction pure `normalize(data): BriefData` dans `src/lib/brief/normalize.ts`, appelée par le store après chaque `set` et par l'API avant d'enregistrer :

1. Si `objectives.priority` n'est plus dans `goals` → `""`. Si `goals` ne contient qu'un élément → `priority = goals[0]`.
2. Si `seo.languages` ne contient qu'un élément → `main_language = languages[0]`. Si plusieurs et que `main_language` n'en fait pas partie → `""`.
3. Si plusieurs langues et que `features.selected` ne contient pas `multilingual` → l'ajouter.
4. Si `budget.range` n'appartient pas à `BUDGETS[currency]` (changement de devise) → `""`.
5. Retirer de `credibility.details` les clés qui ne sont plus dans `selected`.
6. `design.styles` : avec un seul style, `main_style` prend sa valeur ; si `main_style` n'est plus coché → `""`.

## Navigation et état des étapes

- **« Enregistrer et continuer »** valide l'étape. En cas d'erreur : messages sous les champs, encadré « Quelques informations sont à compléter ci-dessous. », toast « N informations à compléter avant de continuer », défilement et focus sur la première erreur. Sinon : l'étape est ajoutée à `completed_steps`, toast « Étape N enregistrée », passage à l'étape suivante.
- Sur mobile, « Continuer » valide seulement les champs de la partie affichée, puis passe à la partie suivante ; à la dernière partie, toute l'étape est validée.
- **« Précédent »** : partie ou étape précédente, sans validation.
- **Navigation libre** depuis la barre latérale ou le tiroir.
- **État d'une étape** : `todo`, `current`, `done` (dans `completed_steps` et valide), `warning` (dans `completed_steps` mais devenue invalide).
- **Progression** = nombre d'étapes `done` / 12.

## Récapitulatif

- 12 sections repliables, fermées par défaut ; liens « Tout déplier » / « Tout replier » ; référence affichée.
- En-tête de section : pastille (coche verte ou triangle orange), « N. Titre », sous-titre « X réponses sur Y » ou « N informations obligatoires manquantes », chevron, bouton « Modifier » qui ouvre l'étape.
- Contenu : liste libellé / valeur, issue de `summary(stepKey, data)`. Valeur vide → « Non renseigné » en italique grisé.
- Encadré « Dossier projet au format JSON » avec « Télécharger le brief JSON » et « Voir ».
- Pied : « Modifier mes réponses » (étape 1) et « Confirmer et envoyer mon brief ».
- S'il reste des erreurs : fenêtre « Quelques informations manquent », avec la liste des étapes concernées (lien direct, qui affiche les erreurs en arrivant).

## Confirmation (texte exact)

> **Merci pour votre confiance !**
>
> Votre brief a bien été préparé.
>
> Nous disposons maintenant des informations nécessaires pour étudier votre projet de création de site web.
>
> Notre équipe pourra prochainement revenir vers vous concernant les prochaines étapes.

Puis : référence, entreprise, date d'envoi, « Télécharger le brief JSON », « Voir le JSON ».

---

## Listes d'options (codes stables, ne pas renommer)

```ts
SECTORS (code = libellé) : Agriculture et agroalimentaire · Artisanat · BTP et construction · Commerce et distribution ·
  Conseil et services aux entreprises · Éducation et formation · Énergie et environnement · Finance et assurance ·
  Hôtellerie et restauration · Immobilier · Industrie et production · Informatique et numérique · Mode et beauté ·
  ONG et associations · Santé et bien-être · Tourisme et loisirs · Transport et logistique · Autre

ZONES : local=Locale · regional=Régionale · national=Nationale · international=Internationale

PRICE_DISPLAY : exact=Prix exacts · from=Prix « à partir de » · on_request=Sur demande uniquement · later=À définir ensemble

CUSTOMER_KIND : b2c=Des particuliers · b2b=Des entreprises · both=Les deux

SEGMENTS (code = libellé) : Particuliers · Entreprises · Organisations · Administrations · Revendeurs · Distributeurs · Grossistes · Autres

GOALS (icône) : present_company=Présenter mon entreprise (Building2) · promote_products=Faire connaître mes produits (Package) ·
  present_services=Présenter mes services (Wrench) · new_clients=Trouver de nouveaux clients (Users) ·
  quotes=Obtenir des demandes de devis (FileSignature) · partners=Trouver des distributeurs ou partenaires (Handshake) ·
  calls=Générer des appels téléphoniques (PhoneIncoming) · google=Développer ma visibilité sur Google (Search) ·
  credibility=Renforcer ma crédibilité (ShieldCheck) · other=Autre (Sparkles)

PAGES : home=Accueil · about=À propos · history=Notre histoire · services=Nos services · products=Nos produits ·
  portfolio=Nos réalisations · team=Notre équipe · partners=Nos partenaires · testimonials=Témoignages ·
  blog=Actualités / Blog · contact=Contact · faq=FAQ · other=Autre

FEATURES (warn = développement spécifique) :
  contact_form=Formulaire de contact · whatsapp=Bouton WhatsApp ·
  catalogue=Catalogue de produits [warn: Peut nécessiter un développement spécifique selon le nombre de produits.] ·
  gallery=Galerie photos · quote=Demande de devis ·
  booking=Prise de rendez-vous [warn: Nécessite un outil de réservation ou un développement spécifique.] ·
  maps=Carte Google Maps · testimonials=Témoignages clients ·
  blog=Blog / Actualités [warn: Implique une interface d'administration pour publier.] ·
  downloads=Téléchargement de documents ·
  client_area=Espace client [warn: Développement spécifique : comptes, connexion, sécurité.] ·
  multilingual=Multilingue [warn: Chaque langue ajoute de la traduction et de la maintenance.] · other=Autre

BOOKING_METHODS : online_calendar=Agenda en ligne avec créneaux réservables · request_form=Formulaire de demande, confirmation manuelle ·
  whatsapp_phone=Redirection vers WhatsApp ou téléphone · existing_tool=Un outil que nous utilisons déjà (Calendly, etc.) ·
  unknown=Je ne sais pas, conseillez-moi

CATALOGUE_CTA : contact=Bouton « Nous contacter » · quote=Bouton « Demander un devis » · whatsapp=Commande via WhatsApp · none=Simple présentation

STYLES (description · couleurs d'aperçu · police d'aperçu) :
  minimal=Moderne et minimaliste · « Beaucoup d'espace, peu de couleurs, typographie nette. » · #FFFFFF #E5E7EB #111827 · sans
  premium=Élégant et haut de gamme · « Tons sobres, détails raffinés, photos soignées. » · #1C1917 #D6C7A1 #F5F5F4 · serif
  corporate=Professionnel et corporate · « Structure claire, bleus profonds, sérieux. » · #0B3A6E #E8EEF6 #3B82F6 · sans
  vibrant=Dynamique et coloré · « Couleurs vives, énergie, mouvements. » · #F97316 #FACC15 #EC4899 · sans
  natural=Naturel et écologique · « Verts, matières, lumière douce. » · #3F6212 #D9E7C5 #A16207 · serif
  classic=Classique et institutionnel · « Mise en page traditionnelle, rassurante. » · #7F1D1D #F3EFE6 #1F2937 · serif
  tech=Technologique et innovant · « Contrastes forts, aspect produit numérique. » · #0F172A #22D3EE #7C3AED · sans

HAS_TEXTS : yes=Oui, nos textes sont prêts · partial=En partie · no=Non, pas encore

WRITERS : client=Nous fournissons les textes · client_help=Nous avons quelques informations, mais avons besoin d'aide ·
  agency=Nous souhaitons que vous rédigiez les textes · coached=Nous souhaitons être accompagnés

DOC_TYPES : logo=Logo · photos_company=Photos de l'entreprise · photos_products=Photos des produits ·
  photos_projects=Photos des réalisations · videos=Vidéos · brochure=Brochure commerciale · catalogue_pdf=Catalogue PDF ·
  presentation=Présentation de l'entreprise · other=Autres documents

CREDIBILITY (placeholder du détail) :
  certifications=Certifications (Lesquelles ? Organisme, année…) · authorizations=Autorisations officielles (Agréments, licences, numéros…) ·
  lab=Analyses de laboratoire (Laboratoire, type d'analyse, résultats publiables…) · standards=Normes respectées (ISO, HACCP, normes locales…) ·
  experience=Années d'expérience (Depuis quand, parcours des fondateurs…) · clients_count=Nombre de clients (Chiffre à afficher et période…) ·
  projects_count=Nombre de projets réalisés (Chiffre à afficher…) · production=Chiffres de production (Volumes, capacités…) ·
  testimonials=Témoignages (Nom, fonction et accord des clients concernés…) · partners=Partenaires commerciaux (Noms et logos autorisés…) ·
  references=Références clients (Clients que vous pouvez citer…) · awards=Récompenses (Prix, concours, année…) · other=Autres (Précisez…)

HIGHLIGHT : phone=Téléphone · whatsapp=WhatsApp · email=Email · form=Formulaire · address=Adresse physique

LANGUAGES : fr=Français · en=Anglais · mg=Malagasy · other=Autres

MANAGEMENT : self=Nous souhaitons modifier nous-mêmes les contenus · provider=Nous souhaitons confier les modifications au prestataire ·
  low=Nous souhaitons un site nécessitant peu de mises à jour · unknown=Nous ne savons pas encore

BUDGETS.MGA : mga_lt_1_5=Moins de 1 500 000 Ar · mga_1_5_3=1 500 000 – 3 000 000 Ar · mga_3_6=3 000 000 – 6 000 000 Ar ·
  mga_6_10=6 000 000 – 10 000 000 Ar · mga_gt_10=Plus de 10 000 000 Ar · unknown=Je ne sais pas encore
BUDGETS.EUR : eur_lt_300=Moins de 300 € · eur_300_600=300 – 600 € · eur_600_1200=600 – 1 200 € ·
  eur_1200_2000=1 200 – 2 000 € · eur_gt_2000=Plus de 2 000 € · unknown=Je ne sais pas encore
```

> Les tranches de budget sont des valeurs par défaut : elles doivent être modifiables dans `src/lib/brief/options.ts` sans toucher au reste du code.
