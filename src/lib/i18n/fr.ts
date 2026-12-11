/**
 * Textes de l'interface (une seule langue en v1, mais tout passe par ce dictionnaire).
 * Les textes métier du questionnaire (libellés, intro, aide, messages de validation)
 * restent dans src/lib/brief (steps.ts, schema.ts, options.ts), source de vérité unique.
 */

const plural = (n: number, one: string, many: string) => (n > 1 ? many : one);

export const fr = {
  brand: {
    name: "BriefSite",
    tagline: "Préparons votre futur site web",
  },

  welcome: {
    kicker: "Brief de création de site vitrine",
    title: "Préparons votre futur site web",
    lead: "Répondez à quelques questions sur votre entreprise, vos objectifs et vos envies. À la fin, nous disposerons de tout le nécessaire pour concevoir votre site, sans allers-retours.",
    factSteps: ["12 étapes", " courtes et guidées"],
    factDuration: ["≈ 20 à 25 min", " au total"],
    factSave: ["Sauvegarde automatique", ", reprenez quand vous voulez"],
    start: "Commencer mon brief",
    resume: "Reprendre où je m'étais arrêté",
    draftInfo: (step: number) => `Brouillon en cours · étape ${step} sur 12`,
    rateLimited: "Trop de briefs créés depuis cette connexion. Réessayez dans une heure.",
    prepTitle: "À avoir sous la main",
    prep: [
      "Votre logo, si vous en avez un",
      "Quelques photos de vos produits ou réalisations",
      "Vos coordonnées et réseaux sociaux",
      "Des exemples de sites qui vous plaisent",
    ],
    prepNote:
      "Rien n'est bloquant : les questions facultatives sont indiquées, et vous pourrez compléter plus tard.",
  },

  pause: {
    title: "Votre progression est enregistrée",
    text: "Vous pouvez fermer cette page. Revenez sur ce même lien, depuis n'importe quel appareil, pour reprendre exactement où vous en étiez.",
    status: (step: number, title: string) => `Étape ${step} sur 12 · ${title}`,
    percent: (p: number) => `${p} % complété`,
    resume: "Reprendre maintenant",
    emailTitle: "Recevoir le lien par email",
    emailText: "Pour retrouver facilement votre brief, recevez ce lien dans votre boîte mail.",
    emailLabel: "Votre adresse email",
    emailSend: "Envoyer le lien",
    emailSending: "Envoi…",
    emailSent: (email: string) => `Lien envoyé à ${email}. Pensez à vérifier vos indésirables.`,
    emailInvalid: "Indiquez une adresse email valide (ex. nom@domaine.com).",
    emailError: "L'envoi n'a pas abouti. Réessayez dans quelques instants.",
  },

  shell: {
    quit: "Quitter et reprendre plus tard",
    menu: "Voir les étapes",
    stepsNav: "Étapes du questionnaire",
    drawerTitle: "Étapes",
    drawerDescription: "Allez directement à l'étape de votre choix.",
    stepLabel: (n: number) => `Étape ${n}`,
    stepOf: (n: number, total: number) => `Étape ${n} sur ${total}`,
    remaining: (min: number) => (min > 0 ? `≈ ${min} min restantes` : "Prêt à envoyer"),
    progress: "Progression",
    statusDone: "terminée",
    statusWarning: "à compléter",
    statusCurrent: "en cours",
  },

  save: {
    idle: "Sauvegarde automatique",
    saving: "Enregistrement…",
    saved: (time: string) => `Enregistré à ${time}`,
    offline: "Hors ligne, enregistré sur cet appareil",
    error: "Sauvegarde en attente",
    conflictTitle: "Vos réponses ont été modifiées ailleurs",
    conflictText:
      "Ce brief a été modifié depuis un autre onglet ou un autre appareil. Rechargez la page pour retrouver la dernière version.",
    lockedTitle: "Ce brief a déjà été envoyé",
    lockedText: "Il ne peut plus être modifié. Rechargez la page pour le consulter.",
    reload: "Recharger la page",
    restoreTitle: "Restaurer les réponses enregistrées sur cet appareil ?",
    restoreText: (date: string) =>
      `Vous avez modifié ce brief le ${date}, sans connexion. Ces réponses n'ont pas encore été envoyées.`,
    restore: "Restaurer mes réponses",
    discard: "Ignorer",
  },

  help: {
    title: "Conseils pour cette étape",
    keptTitle: "Vos réponses sont conservées",
    kept: "Chaque modification est enregistrée automatiquement. Les champs marqués « Facultatif » peuvent rester vides.",
  },

  step: {
    partsLabel: "Partie de l'étape",
    part: (n: number, total: number, title: string) => `Partie ${n} sur ${total} · ${title}`,
    errorSummary: "Quelques informations sont à compléter ci-dessous.",
    previous: "Précédent",
    continue: "Continuer",
    saveAndContinue: "Enregistrer et continuer",
    saveAndRecap: "Enregistrer et voir le récapitulatif",
    saved: (n: number) => `Étape ${n} enregistrée`,
    errorsToast: (n: number) =>
      n > 1
        ? `${n} informations à compléter avant de continuer`
        : "Une information à compléter avant de continuer",
  },

  recap: {
    band: "Récapitulatif",
    eyebrow: "Dernière vérification",
    title: "Récapitulatif de votre brief",
    intro: "Relisez vos réponses. Vous pouvez modifier chaque section avant d'envoyer votre brief.",
    help: [
      "Dépliez une section pour relire vos réponses ; « Modifier » vous ramène à l'étape.",
      "Les sections signalées en orange contiennent des informations obligatoires manquantes.",
      "Après l'envoi, vos réponses ne pourront plus être modifiées.",
    ],
    expandAll: "Tout déplier",
    collapseAll: "Tout replier",
    reference: (ref: string) => `Référence ${ref}`,
    answered: (n: number, total: number) => `${n} réponse${n > 1 ? "s" : ""} sur ${total}`,
    missing: (n: number) =>
      `${n} information${n > 1 ? "s" : ""} obligatoire${n > 1 ? "s" : ""} manquante${n > 1 ? "s" : ""}`,
    edit: "Modifier",
    editLabel: (title: string) => `Modifier l'étape ${title}`,
    empty: "Non renseigné",
    jsonTitle: "Dossier projet au format JSON",
    jsonText: "Toutes vos réponses, structurées et prêtes à être exploitées.",
    download: "Télécharger le brief JSON",
    view: "Voir",
    editAnswers: "Modifier mes réponses",
    submit: "Confirmer et envoyer mon brief",
    submitting: "Envoi en cours…",
    missingTitle: "Quelques informations manquent",
    missingText: "Complétez ces étapes avant d'envoyer votre brief :",
    missingStep: (n: number, title: string) => `Étape ${n} · ${title}`,
    missingCount: (n: number) => `${n} à compléter`,
    submitError: "L'envoi n'a pas abouti. Vérifiez votre connexion puis réessayez.",
  },

  json: {
    title: "Brief JSON",
    hint: "Si le téléchargement ne démarre pas, copiez ce contenu et enregistrez-le dans un fichier",
    copy: "Copier le JSON",
    copied: "JSON copié dans le presse-papiers",
    download: "Télécharger",
    loading: "Chargement…",
    error: "Impossible de charger le JSON. Réessayez dans quelques instants.",
  },

  done: {
    title: "Merci pour votre confiance !",
    lead: "Votre brief a bien été préparé.",
    text: [
      "Nous disposons maintenant des informations nécessaires pour étudier votre projet de création de site web.",
      "Notre équipe pourra prochainement revenir vers vous concernant les prochaines étapes.",
    ],
    reference: "Référence",
    company: "Entreprise",
    date: "Date d'envoi",
    download: "Télécharger le brief JSON",
    view: "Voir le JSON",
    recap: "Relire mes réponses",
    readOnly: "Ce brief a été envoyé : il est consultable en lecture seule.",
  },

  api: {
    NOT_FOUND: "Ce brief est introuvable. Vérifiez le lien reçu.",
    BRIEF_LOCKED: "Ce brief a déjà été envoyé : il ne peut plus être modifié.",
    VERSION_CONFLICT: "Vos réponses ont été modifiées ailleurs. Rechargez la page.",
    INCOMPLETE: "Quelques informations manquent. Complétez les étapes indiquées puis réessayez.",
    INVALID_REQUEST: "Requête invalide.",
    INVALID_DATA: "Certaines réponses ne peuvent pas être enregistrées. Rechargez la page.",
    INVALID_EMAIL: "Indiquez une adresse email valide (ex. nom@domaine.com).",
    RATE_LIMITED: "Trop de demandes. Réessayez dans quelques instants.",
    EMAIL_FAILED: "L'email n'a pas pu être envoyé. Réessayez plus tard.",
    FILE_REJECTED: "Ce fichier ne peut pas être ajouté.",
    UPLOAD_INCOMPLETE: "L'envoi du fichier n'est pas terminé. Réessayez.",
    UNAUTHORIZED: "Accès refusé.",
    SERVER_ERROR: "Une erreur est survenue. Réessayez dans quelques instants.",
  },

  email: {
    signature: "L'équipe BriefSite",
    hello: "Bonjour,",
    helloName: (name: string) => `Bonjour ${name},`,
    footer: "Cet email vous a été envoyé par BriefSite.",
    keepLink: "Gardez ce lien pour vous : il donne accès à vos réponses.",
    resume: {
      subject: (reference: string) => `Votre brief ${reference} : lien pour reprendre`,
      preview: "Reprenez votre brief là où vous vous êtes arrêté.",
      text: "Vos réponses sont enregistrées. Pour reprendre votre brief là où vous vous êtes arrêté, ouvrez ce lien, depuis n'importe quel appareil :",
      button: "Reprendre mon brief",
    },
    invitation: {
      subject: "Préparons votre futur site web : votre brief à remplir",
      preview: "Quelques questions pour préparer votre site, à votre rythme.",
      text: "Pour préparer votre futur site web, nous vous invitons à remplir notre brief : 12 étapes courtes et guidées, environ 20 à 25 minutes au total. Vos réponses sont enregistrées automatiquement : vous pouvez vous arrêter et reprendre quand vous voulez.",
      button: "Commencer mon brief",
    },
    confirmation: {
      subject: (reference: string) => `Votre brief ${reference} a bien été envoyé`,
      preview: "Merci pour votre confiance !",
      title: "Merci pour votre confiance !",
      reference: "Votre référence :",
      button: "Relire mes réponses",
    },
    agency: {
      subject: (reference: string, company: string) => `Nouveau brief reçu : ${company} (${reference})`,
      preview: (company: string) => `${company} vient d'envoyer son brief.`,
      title: "Nouveau brief reçu",
      reference: "Référence",
      company: "Entreprise",
      contact: "Contact",
      submittedAt: "Envoyé le",
      attachment: "Le brief complet est joint au format JSON.",
      button: "Ouvrir la fiche dans l'admin",
      unknownCompany: "Entreprise non renseignée",
    },
  },

  count: (n: number, one: string, many: string) => `${n} ${plural(n, one, many)}`,
} as const;
