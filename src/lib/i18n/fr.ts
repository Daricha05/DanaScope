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
    upcoming: "Cette étape sera disponible prochainement.",
    upcomingDetail: "Vous pouvez passer à la suite ou revenir aux étapes précédentes.",
    next: "Étape suivante",
  },

  count: (n: number, one: string, many: string) => `${n} ${plural(n, one, many)}`,
} as const;
