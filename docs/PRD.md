# PRD — BriefSite

## 1. Problème

Avant de créer un site vitrine, l'agence échange des dizaines de messages avec le client pour obtenir les informations : activité, cible, pages, couleurs, logo, photos, coordonnées, domaine, budget… Ces échanges sont répétitifs, s'étalent sur des semaines et laissent souvent des trous.

## 2. Solution

Une application web où :

1. l'agence crée un brief et envoie un **lien unique** au client ;
2. le client remplit un **questionnaire guidé en 12 étapes**, ajoute ses fichiers, peut s'arrêter et reprendre, relit un **récapitulatif** puis **envoie son brief** ;
3. l'agence est notifiée, consulte le brief dans un **espace admin**, télécharge le **JSON** et les fichiers, et suit l'avancement de chaque brief.

## 3. Utilisateurs

| Rôle | Accès | Besoins |
|---|---|---|
| **Client** (dirigeant de PME, association, hôtel…) | Lien `/b/{token}`, sans compte | Comprendre chaque question sans aide technique, ne pas être bloqué, pouvoir reprendre plus tard, sur téléphone comme sur ordinateur, même avec une connexion lente |
| **Admin agence** (Toky, puis éventuellement des collaborateurs) | `/admin`, email + mot de passe | Créer des liens, voir qui a commencé ou terminé, lire un brief proprement, exporter les données, récupérer les fichiers |

## 4. Fonctionnalités — v1

### Côté client
- **F1** Page d'accueil du brief : présentation, 12 étapes, durée estimée (20 à 25 min), liste « à avoir sous la main », bouton Commencer, ou Reprendre si un brouillon existe.
- **F2** Questionnaire en 12 étapes (détail : `QUESTIONNAIRE.md`) :
  - barre de progression, « Étape X sur 12 », temps restant estimé ;
  - navigation latérale des 12 étapes sur ordinateur (état : à faire, en cours, terminée, à compléter) ;
  - panneau d'aide contextuelle sur grand écran ;
  - sur mobile : barre compacte, étapes dans un tiroir, une **partie** à la fois, boutons fixés en bas.
- **F3** Questions conditionnelles : n'afficher que ce qui est pertinent (voir les règles dans `QUESTIONNAIRE.md`).
- **F4** Validation : champs obligatoires réduits au strict nécessaire, messages clairs sous le champ, résumé en haut de l'étape, défilement vers la première erreur. Le client peut quand même naviguer librement entre les étapes.
- **F5** Sauvegarde automatique (après 1,5 s d'inactivité) sur le serveur, avec repli local si le réseau coupe, et un indicateur « Enregistrement… / Enregistré à 14:32 / Hors ligne, enregistré sur cet appareil ».
- **F6** « Quitter et reprendre plus tard » : écran de confirmation, et envoi facultatif du lien de reprise par email.
- **F7** Envoi de fichiers : glisser-déposer, choix du type de document, aperçu des images, barre de progression, compression des images dans le navigateur, limites (10 Mo par fichier, 50 Mo par vidéo, 150 Mo par brief, configurables).
- **F8** Récapitulatif : 12 sections repliables avec bouton « Modifier », état de chaque section, téléchargement du JSON, « Modifier mes réponses », « Confirmer et envoyer mon brief » (refusé tant qu'il manque des champs obligatoires, avec la liste des étapes à compléter).
- **F9** Écran de confirmation avec le message exact (voir `QUESTIONNAIRE.md` §Confirmation), la référence et le téléchargement du JSON.
- **F10** Après l'envoi, le brief passe en lecture seule pour le client. L'admin peut le **rouvrir**.

### Côté admin
- **A1** Connexion (Auth.js credentials). Le premier admin est créé par le seed.
- **A2** Liste des briefs : référence, entreprise, contact, statut, progression en %, dernière activité ; filtres par statut, recherche, tri.
- **A3** Création d'un brief : nom du client (facultatif), email (facultatif), note interne. Génère le lien à copier, et l'envoie par email si demandé.
- **A4** Fiche d'un brief : toutes les réponses mises en forme (même rendu que le récapitulatif), fichiers avec aperçu et téléchargement, historique (créé, ouvert, étapes terminées, envoyé), notes internes.
- **A5** Statuts : `DRAFT` → `SUBMITTED` → `IN_REVIEW` → `ACCEPTED`, ou `ARCHIVED`. Possibilité de rouvrir un brief envoyé (retour en `DRAFT`).
- **A6** Exports : JSON (format `DATA_MODEL.md` §4), et ZIP de tous les fichiers classés par catégorie.
- **A7** Notifications email : à l'agence quand un brief est envoyé ; au client pour confirmer l'envoi (avec sa référence).

## 5. Exigences non fonctionnelles

- **Performance** : JS de la page questionnaire < 200 Ko gzip ; LCP < 2,5 s en 4G simulée ; utilisable en 3G.
- **Responsive** : 360 px → 1440 px et plus ; trois mises en page (mobile < 640, tablette < 1024, ordinateur ; panneau d'aide à partir de 1280).
- **Accessibilité** : WCAG 2.1 AA (contrastes, clavier, lecteurs d'écran).
- **Sécurité** : jetons non devinables (≥ 128 bits), limitation du débit sur l'API publique, URLs présignées à courte durée de vie, vérification du type MIME et de la taille côté serveur, admin protégé, en-têtes de sécurité.
- **Données** : les briefs contiennent des données personnelles (nom, email, téléphone). Pas de partage à des tiers ; suppression possible depuis l'admin.
- **Langue** : interface en français (v1). Prévoir l'extraction des textes pour un futur malgache ou anglais, sans le faire en v1.

## 6. Hors périmètre v1

- Paiement en ligne (Mobile Money) et devis automatique.
- Multi-agences (multi-tenant) : l'architecture ne doit pas l'empêcher (voir `ARCHITECTURE.md` §9), mais il n'est pas développé.
- Export PDF du brief (jalon optionnel M10).
- Création d'un brief en libre-service sans lien envoyé par l'agence (jalon optionnel).
- Interface en plusieurs langues.

## 7. Indicateurs de succès

- Plus de 70 % des briefs commencés sont envoyés.
- Temps médian de remplissage inférieur à 30 min.
- Plus aucun échange de collecte d'informations après réception du brief pour au moins 80 % des projets.
