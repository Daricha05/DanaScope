# DESIGN_SYSTEM — BriefSite

Référence visuelle : `docs/prototype/briefsite-prototype.html` (ouvre-le dans un navigateur et redimensionne la fenêtre pour voir les 3 mises en page).

## 1. Principes

Une interface SaaS sobre et rassurante, pour un client non technique qui remplit seul le formulaire. Beaucoup d'espace, une seule couleur d'accent, aucun effet gratuit. Chaque écran doit répondre à trois questions : où j'en suis, qu'est-ce qu'on me demande, que se passe-t-il si je clique.

À éviter : dégradés, ombres fortes, icônes emoji, textes en capitales espacées, trop de couleurs.

## 2. Couleurs (tokens Tailwind v4 dans `@theme`, ou variables CSS pour shadcn)

| Token | Clair | Sombre | Usage |
|---|---|---|---|
| `--bg` | `#F8FAFC` | `#0B1120` | fond général |
| `--card` | `#FFFFFF` | `#111827` | cartes, champs |
| `--soft` | `#F1F5F9` | `#172033` | zones secondaires, état vide, pied de carte |
| `--ink` | `#0F172A` | `#E2E8F0` | texte principal |
| `--ink-2` | `#64748B` | `#94A3B8` | texte secondaire, aides |
| `--line` | `#E2E8F0` | `#253047` | bordures |
| `--primary` | `#7C3AED` | `#A78BFA` | accent, boutons principaux, sélection |
| `--primary-soft` | `#F3EEFF` | `#241A3D` | fond d'une option sélectionnée |
| `--primary-line` | `#DDD0FB` | `#4C3A7A` | bordure au survol |
| `--secondary` | `#1E293B` | `#CBD5E1` | boutons secondaires, toasts |
| `--ok` / `--ok-soft` | `#059669` / `#ECFDF5` | `#34D399` / `#0F2A22` | étape terminée, fichier ajouté |
| `--warn` / `--warn-soft` | `#B45309` / `#FFFBEB` | `#FBBF24` / `#2A2110` | développement spécifique, étape à compléter |
| `--err` / `--err-soft` | `#DC2626` / `#FEF2F2` | `#F87171` / `#2B1414` | erreurs |

Le thème sombre suit `prefers-color-scheme`. Aucun bouton pour changer de thème en v1.

## 3. Typographie

- **Inter** via `next/font/google` (graisses 400, 500, 600, 700), repli `ui-sans-serif, system-ui`.
- Corps 16 px / 1,55. Libellés de champ 15 px / 600. Aides 14 px, `--ink-2`. Petites mentions 13 px (jamais moins).
- Titre d'étape : `clamp(22px, 2.4vw, 28px)`, 700, `letter-spacing: -0.02em`, `text-wrap: balance`.
- Titre de la page d'accueil : `clamp(32px, 5vw, 52px)`, interligne 1,05.
- Champs de saisie : **16 px minimum** (évite le zoom automatique sur iOS).

## 4. Formes et espacements

- Rayons : champs et boutons **10 px**, cartes d'option **12 px**, carte principale **16 px**, pastilles `9999px`.
- Ombre unique : `0 1px 2px rgb(15 23 42 / .04), 0 4px 16px rgb(15 23 42 / .04)`.
- Espacements : grille de 4 px ; 18 px entre champs, 22 px de marge verticale par partie, séparées par une bordure en pointillés.
- Cibles tactiles : **44 px** minimum.

## 5. Mise en page

| Largeur | Mise en page |
|---|---|
| ≥ 1280 px | 3 colonnes : navigation des étapes 248 px · carte du formulaire (fluide) · aide 272 px ; largeur maximale 1360 px |
| 1024–1279 px | 2 colonnes : navigation 232 px · carte |
| 640–1023 px | 1 colonne ; les étapes s'ouvrent dans un tiroir latéral (bouton menu de l'en-tête) ; le bouton « Quitter » n'affiche que son icône |
| < 640 px | 1 colonne, une partie à la fois, indicateur de parties, pied de carte **fixé en bas** (avec `env(safe-area-inset-bottom)`), barre de progression compacte, intro d'étape abrégée |

**En-tête fixé en haut** (64 px) : logo BriefSite (carré violet + nom) et « Préparons votre futur site web » (masqué sous 640 px) ; à droite, l'indicateur de sauvegarde (masqué sous 860 px), « Quitter et reprendre plus tard », et le bouton menu (sous 1024 px).
**Bande de progression** sous l'en-tête : « **Étape 3** sur 12 · Titre » à gauche, « ≈ 14 min restantes · 25 % » à droite, barre de 6 px animée.

## 6. Composants

| Composant | Détails |
|---|---|
| **Button** | `primary` (violet, texte blanc), `ghost` (fond carte, bordure, survol `--primary-soft`), `link`, `danger` ; tailles `sm` 40 px, `md` 44 px, `lg` 52 px ; icône lucide à 16–18 px |
| **Field** | libellé + astérisque violet ou badge « Facultatif » (pastille grise) ; aide ; erreur avec icône triangle ; `aria-describedby` |
| **ChoiceField** | pastilles avec point radio, ou lignes pleine largeur ; sélection = bordure violette + fond `--primary-soft` |
| **MultiField chips** | puces arrondies avec case ronde ; compteur « 3 sélectionnés » ou « Plusieurs choix possibles » |
| **MultiField cards** | grille `auto-fill, minmax(190px, 1fr)` (2 colonnes sur mobile), icône dans un carré de 38 px, case en haut à droite |
| **StyleCard** | aperçu de 96 px (bandeau, « Aa », 3 pastilles, faux bouton) puis titre et description ; badge « Principal » |
| **FileDrop** | zone en pointillés, icône nuage violette, « Glissez vos fichiers ici ou Parcourir », limites ; liste : vignette de 40 px (aperçu si image), nom tronqué, taille et catégorie, « Ajouté » en vert, bouton supprimer ; barre de progression pendant l'envoi |
| **ColorList** | carré de couleur de 40 px (ouvre le sélecteur natif), nom, code hex, supprimer |
| **Tags** | puces violettes claires, champ intégré |
| **Hours** | tableau de 7 lignes, jours fermés sur fond `--soft` |
| **Notice** | `info` (violet clair) ou `warn` (ambre), icône à gauche |
| **Reveal** | apparition d'un champ conditionnel : fondu + translation de 8 px, 300 ms |
| **StepNav** | pastille 28 px (icône de l'étape, coche verte si terminée, triangle ambre si à compléter, violet si en cours) + « Étape N » + nom court |
| **SaveIndicator** | pastille grise : `Enregistrement…` (icône qui tourne), `Enregistré à 14:32`, `Hors ligne, enregistré sur cet appareil` (ambre) |
| **Toast** | en bas au centre (au-dessus du pied fixe sur mobile), 3 maximum, 3,2 s ; succès sur fond foncé avec icône verte, erreur sur fond rouge |
| **Dialog** | rayon 16, largeur 480 (760 pour le JSON) ; Échap et clic à l'extérieur ferment |
| **RecapSection** | bloc repliable, chevron qui pivote, liste libellé / valeur sur 2 colonnes (1 sur mobile) |

## 7. Animations

- Changement d'étape : le contenu apparaît en fondu avec une translation de 8 px (350 ms, `cubic-bezier(.2,.8,.2,1)`), puis défilement doux vers le haut de la carte.
- Barre de progression : transition de largeur de 500 ms.
- Écran de confirmation : l'icône apparaît avec un léger rebond.
- Tout est désactivé sous `prefers-reduced-motion: reduce`.

## 8. Ton éditorial

- Vouvoiement, phrases courtes, aucun jargon (« nom de domaine » est expliqué dans l'aide).
- Les erreurs disent quoi faire : « Indiquez le numéro WhatsApp à relier au bouton. », et non « Champ invalide ».
- Rappeler que rien n'est bloquant : « Les champs marqués « Facultatif » peuvent rester vides. »
