/**
 * Dictionnaire de référence. Les autres langues reprennent exactement cette
 * forme (type `Dict`) : une clé oubliée casse la compilation au lieu
 * d'afficher un texte vide.
 */
const fr = {
  meta: {
    siteName: "Kreate",
    pages: {
      "/": {
        title: "Générateur DESIGN.md gratuit depuis une URL · Kreate",
        description:
          "Collez l'adresse d'un site : l'outil mesure son design system dans un vrai navigateur et écrit un DESIGN.md (format Google), du CSS et un thème Tailwind.",
      },
      "/formats": {
        title: "5 formats : DESIGN.md, CSS, Tailwind, DTCG, Replica · Kreate",
        description: "Ce que contient chaque fichier généré, avec un extrait réel : DESIGN.md de Google, variables CSS, thème Tailwind, jetons DTCG et contexte Replica.",
      },
      "/methode": {
        title: "Méthode de mesure : comment le design system est lu · Kreate",
        description: "Navigateur réel, styles calculés, quatre largeurs d'écran, analyse sans modèle de langage : comment l'outil mesure un site et ce qu'il ne voit pas.",
      },
      "/api": {
        title: "API DESIGN.md pour agents IA et scripts · Kreate",
        description: "Obtenez un DESIGN.md en une requête : GET /api/design.md ou POST /api/extract, sans clé. Exemples curl, format de réponse et limites.",
      },
      "/comparatif": {
        title: "Générateur DESIGN.md gratuit et open source · Kreate",
        description: "Générateurs fermés au crédit ou outil MIT sans compte : comparaison critère par critère du prix, du format, des exports et de la reproductibilité.",
      },
      "/faq": {
        title: "Questions fréquentes sur DESIGN.md et le générateur · Kreate",
        description: "Qu'est-ce qu'un DESIGN.md, comment l'utiliser avec Claude, Cursor ou Copilot, quelles données sont gardées, pourquoi certaines valeurs manquent.",
      },
      "/open-source": {
        title: "Code source MIT, contribution et auto-hébergement · Kreate",
        description: "Le générateur est publié sous licence MIT. Lisez le code, signalez un problème, proposez une amélioration ou déployez votre instance sur Cloudflare.",
      },
      "/galerie": {
        title: "Galerie de design systems : Stripe, Linear, GOV.UK… · Kreate",
        description: "Palettes, polices et contrastes de six sites connus, mesurés dans un vrai navigateur avec le moteur de l'outil. Comparez deux sites côte à côte.",
      },
      "/mentions-legales": { title: "Mentions légales · Kreate", description: "Éditeur, hébergeur et licence du site Kreate." },
      "/accessibilite": { title: "Déclaration d’accessibilité · Kreate", description: "Accessibilité de Kreate : état actuel, contrôles réalisés, contact pour signaler un obstacle et voies de recours." },
      "/confidentialite": { title: "Politique de confidentialité · Kreate", description: "Données traitées par Kreate : adresse analysée, cache de 7 jours, aucun cookie ni mesure d'audience." },
      "/404": { title: "Page introuvable · Kreate", description: "Cette adresse n'existe pas sur Kreate." },
    },
  },

  common: {
    skip: "Aller au contenu",
    newTab: " (nouvel onglet)",
    noscript: "Activez JavaScript pour utiliser le générateur. Le code source est sur https://github.com/kayzen-lyon/kayzen-kreate",
    home: "Kreate, accueil",
    generate: "Générer un DESIGN.md",
    readMore: "En savoir plus",
    viewCode: "Voir le code",
    breadcrumb: "Fil d'Ariane",
  },

  banner: {
    label: "Offre en cours",
    long: "Devis gratuit, réponse sous 24 h — paiement en trois étapes",
    short: "Devis gratuit sous 24 h",
    pricing: "Tarifs",
    quote: "Obtenir mon devis",
  },

  nav: {
    label: "Navigation principale",
    explore: "Explorer",
    links: { formats: "Formats", method: "Méthode", api: "API", faq: "FAQ" },
    cta: "Générer mon fichier",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    darkTheme: "Thème sombre",
    github: "Code source sur GitHub",
  },

  mega: {
    label: "Explorer le site",
    tabs: {
      tool: {
        title: "L'outil",
        lede: "Une adresse, un fichier. Mesuré dans un vrai navigateur.",
        items: [
          { label: "Générer un DESIGN.md", desc: "Collez une URL, obtenez cinq fichiers.", href: "/#generer" },
          { label: "Exemples à lancer", desc: "Stripe, Linear, Vercel, Kayzen : un clic.", href: "/#exemples" },
          { label: "Comparatif", desc: "Face aux générateurs fermés et payants.", href: "/comparatif" },
          { label: "Galerie d'exemples", desc: "Six sites mesurés, palettes et polices.", href: "/galerie" },
          { label: "Comparer deux sites", desc: "Couleurs, polices et contrastes côte à côte.", href: "/galerie#comparer" },
        ],
      },
      formats: {
        title: "Formats",
        lede: "Cinq exports depuis la même mesure.",
        items: [
          { label: "DESIGN.md", desc: "Le format ouvert de Google.", href: "/formats#design-md" },
          { label: "Variables CSS", desc: "Un bloc :root prêt à coller.", href: "/formats#css" },
          { label: "Thème Tailwind", desc: "À placer sous theme.extend.", href: "/formats#tailwind" },
          { label: "Jetons DTCG", desc: "Style Dictionary, Tokens Studio.", href: "/formats#dtcg" },
          { label: "Contexte Replica", desc: "Pour prototyper avec Replica.", href: "/formats#replica" },
        ],
      },
      resources: {
        title: "Ressources",
        lede: "Comprendre la mesure et l'automatiser.",
        items: [
          { label: "Méthode de mesure", desc: "Ce qui est lu, et ce qui ne l'est pas.", href: "/methode" },
          { label: "API pour agents", desc: "Un DESIGN.md en une requête curl.", href: "/api" },
          { label: "Questions fréquentes", desc: "Usage, données, limites.", href: "/faq" },
        ],
      },
      community: {
        title: "Open source",
        lede: "Un outil commun, sous licence MIT.",
        items: [
          { label: "Code source", desc: "Lire, forker, auditer sur GitHub.", href: "/open-source" },
          { label: "Contribuer", desc: "Signaler un problème, proposer un correctif.", href: "/open-source#contribuer" },
          { label: "Auto-héberger", desc: "Votre instance sur Cloudflare.", href: "/open-source#heberger" },
        ],
      },
    },
    footerNote: "Gratuit, sans compte, sans cookie.",
    footerCta: "Lancer une analyse",
  },

  group: {
    title: "KAYZEN",
    lede: "L'agence et ses applications.",
    site: "Le site KAYZEN",
    apps: "Applications KAYZEN",
    all: "Toutes les applications",
    appointment: "Réserver un échange de 30 min",
    quote: "Obtenir mon devis",
    agency: {
      services: { label: "Services", desc: "Sites, applications métier, référencement, conformité" },
      products: { label: "Produits", desc: "Toutes les applications KAYZEN" },
      pricing: { label: "Tarifs", desc: "Prix publiés, paiement en trois étapes" },
      portfolio: { label: "Portfolio", desc: "Réalisations documentées" },
      method: { label: "Méthode", desc: "Comment nous travaillons" },
      contact: { label: "Contact", desc: "Écrire à l'équipe" },
    },
    app: {
      email: "Messagerie sécurisée pour Windows, version de test",
      uptosell: "Prospection B2B, chaque message validé",
      juris: "Assistant juridique",
      crm: "Relation client installée par KAYZEN",
      inbox: "Tri de boîte mail, en développement",
      kleaner: "Nettoyage de l'ordinateur",
      kayz: "Assistant IA, chat et voix",
      kloud: "Votre compte Telegram en lecteur Windows",
    },
  },

  language: {
    trigger: (name: string) => `Langue : ${name}. Changer de langue`,
    menu: "Choisir la langue",
  },

  a11y: {
    open: "Options d'accessibilité",
    title: "Accessibilité",
    textSize: "Taille du texte",
    sizes: ["Normale", "Grande", "Très grande"],
    decrease: "Réduire le texte",
    increase: "Agrandir le texte",
    highContrast: "Contraste renforcé",
    readableFont: "Police très lisible",
    reduceMotion: "Réduire les animations",
    oled: "Noir pur (OLED)",
    oledHint: "Disponible en thème sombre",
    reset: "Rétablir les réglages",
  },

  toTop: { label: "Revenir en haut de la page", progress: (p: number) => `${p} % de la page lus` },

  hero: {
    eyebrow: "Générateur DESIGN.md open source",
    titleA: "Récupérez les couleurs, polices et espacements d'un site web",
    titleB: "dans un fichier prêt pour votre IA.",
    lede: "Collez une adresse : la page s'ouvre dans un vrai navigateur, ses styles calculés sont lus à quatre largeurs d'écran, et vous repartez avec un DESIGN.md au format Google, prêt pour Claude, Cursor ou Copilot.",
    appointment: "Réserver un échange de 30 min",
    proof: ["Licence MIT", "Sans compte ni crédits", "5 formats", "Contrastes WCAG"],
    replay: "Rejouer l'animation",
    demo: {
      label: "Démonstration : une page est mesurée puis décrite dans un fichier DESIGN.md",
      steps: ["Ouvrir", "Mesurer", "Écrire"],
      notes: ["Outfit 800 · −2,4 px", "#B7481F", "rayon 9999 px", "espacement 8 px"],
    },
  },

  gen: {
    label: "Adresse du site à analyser",
    placeholder: "https://www.example.com",
    submit: "Générer le DESIGN.md",
    loading: "Mesure en cours…",
    paste: "Coller",
    pasteLabel: "Coller l'adresse depuis le presse-papiers",
    shortcut: "Raccourci : touche /",
    examples: "Exemples :",
    help: "Une page publique, mesurée à 4 largeurs d'écran. Comptez 15 à 40 secondes.",
    empty: "Saisissez l'adresse d'une page publique, par exemple https://www.example.com.",
    remote: (url: string) => `Ouverture de ${url} dans un navigateur, défilement, lecture des styles calculés…`,
    local: (url: string) => `Navigateur distant indisponible : mesure de ${url} dans votre navigateur, sans les scripts du site…`,
    stages: ["Ouverture de la page", "Lecture des styles", "Mesure à 4 largeurs", "Écriture des fichiers"],
    serverError: (code: number) => `Le service n'a pas pu analyser cette page (code ${code}). Réessayez dans un instant.`,
    rateLimited: "Trop d'analyses en peu de temps. Réessayez dans une minute.",
    invalid: "Cette adresse n'est pas acceptée : utilisez l'adresse complète d'une page publique (https://…).",
    unreadable: "Réponse illisible du serveur. Réessayez dans un instant.",
    failed: "Analyse impossible.",
    localTimeout: "La page a mis plus de 30 secondes à se charger.",
    localUpstream: "Le site n'a pas pu être chargé (erreur ou accès refusé).",
    localNotHtml: "Cette adresse ne renvoie pas une page HTML.",
    localTooBig: "La page est trop lourde pour le mode local (plus de 3 Mo).",
    localUnreadable: "Page illisible.",
    localEmpty: "La page n'affiche presque rien sans JavaScript : le mode local ne peut pas la mesurer. Réessayez demain avec le navigateur distant.",
    result: {
      eyebrow: "Résultat",
      cached: "servi depuis le cache",
      local: "mesuré dans votre navigateur",
      counts: (c: number, t: number, k: number) => `${c} couleurs · ${t} styles de texte · ${k} composants`,
      download: "Télécharger le DESIGN.md",
      downloadAll: "Tout télécharger",
      share: "Copier le lien de ce résultat",
      shared: "Lien copié",
      keep: "Garder sur cet appareil",
      kept: "Gardé sur cet appareil",
      png: "Palette en PNG",
      colors: "Couleurs",
      copyHex: (hex: string) => `Copier ${hex}`,
      copiedHex: (hex: string) => `${hex} copié`,
      typography: "Typographie",
      sample: "Portez ce vieux whisky au juge blond qui fume",
      contrast: "Contrastes WCAG",
      contrastCaption: "Rapports de contraste des couleurs mesurées",
      pair: "Paire",
      ratio: "Rapport",
      aa: "AA",
      pass: "Réussi",
      large: "Gros texte seul",
      fail: "Échec",
      files: "Fichiers générés",
      copy: "Copier",
      copied: "Copié",
      copyFailed: "Copie refusée : utilisez Télécharger",
      dl: "Télécharger",
      gaps: "Limites de cette mesure",
      motion: "Mouvement", motionTokens: "Durées et courbes mesurées", motionNone: "Aucune durée ni courbe mesurée.", motionReview: "Revue du mouvement", motionSource: "Contrôles automatiques d'après les standards d'animation d'Emil Kowalski (MIT).", level: { warn: "À corriger", info: "À savoir", pass: "Réussi" },
      labels: { "DESIGN.md": "DESIGN.md", "tokens.css": "Variables CSS", "tailwind.theme.js": "Thème Tailwind", "tokens.json": "Jetons DTCG", "DESIGN-SYSTEM.md": "Contexte Replica" },
    },
  },

  history: {
    eyebrow: "Historique",
    title: "Vos dernières analyses",
    lede: "Gardées dans ce navigateur seulement, jamais envoyées. Douze au plus.",
    open: "Revoir",
    remove: (host: string) => `Retirer ${host} de l'historique`,
    clear: "Effacer l'historique",
    compare: "Comparer deux analyses",
  },

  gallery: {
    eyebrow: "Galerie",
    title: "Six design systems, mesurés",
    lede: "Chaque fiche vient du moteur de l'outil, lancé dans un navigateur Chromium avec les scripts du site. Le site a pu changer depuis la date indiquée : relancez la mesure pour la version du jour.",
    measured: (d: string) => `Mesuré le ${d}`,
    remeasure: "Mesurer à nouveau",
    fonts: "Polices",
    display: "Titres",
    body: "Texte",
    contrast: (p: number, t: number) => `${p} paires sur ${t} réussissent le niveau AA`,
    png: "Palette en PNG",
    note: "Les couleurs, polices et marques restent la propriété de chaque site. Cette page montre des mesures, pas un modèle à copier.",
    compare: {
      title: "Comparer deux sites",
      lede: "Choisissez deux fiches de la galerie ou de votre historique.",
      a: "Premier site",
      b: "Second site",
      groupGallery: "Galerie",
      groupHistory: "Votre historique",
      caption: "Comparaison des jetons de deux sites",
      role: "Rôle",
      radius: "Rayons",
      missing: "absent",
    },
  },

  home: {
    generator: { eyebrow: "Générer", title: "Une adresse, un fichier", lede: "Le résultat s'affiche ici : nuancier, échelle typographique, contrastes et les cinq fichiers à copier ou télécharger." },
    examples: { eyebrow: "Exemples", title: "Essayez sur un site connu", lede: "Un clic lance l'analyse. Un site déjà mesuré dans les 7 derniers jours s'affiche aussitôt.", pause: "Mettre en pause le défilement", play: "Reprendre le défilement" },
    steps: {
      eyebrow: "Comment ça marche",
      title: "De l'adresse au fichier, en trois étapes",
      items: [
        { title: "Collez l'adresse d'une page publique", text: "Kreate l'ouvre dans un vrai navigateur (Chromium), comme le ferait un visiteur, et attend la fin des chargements avant de lire quoi que ce soit." },
        { title: "Les styles calculés sont lus à 4 largeurs", text: "375, 768, 1024 et 1440 px : couleurs, polices, interlettrage, rayons, ombres et espacements. Chaque paire texte-fond est ensuite vérifiée selon les seuils WCAG." },
        { title: "Vous repartez avec 5 fichiers", text: "DESIGN.md au format Google, variables CSS, thème Tailwind, jetons DTCG et contexte Replica. Une page déjà mesurée dans les 7 derniers jours revient aussitôt." },
      ],
    },
    sample: {
      eyebrow: "Aperçu du résultat",
      title: "Le fichier que vous obtenez, sur un vrai site",
      lede: "Six sites mesurés par le moteur de Kreate. Choisissez-en un pour voir les valeurs mesurées et un extrait des fichiers exportés.",
      pick: "Site mesuré",
      colors: "Couleurs et rôles",
      type: "Plus grand titre mesuré",
      radius: "Rayons",
      contrastTitle: "Contrastes WCAG",
      contrast: (pass: number, total: number) => `${pass} paires texte-fond sur ${total} atteignent le niveau AA`,
      measured: (date: string) => `Mesuré le ${date}.`,
      files: "Fichiers exportés",
      excerpt: (host: string) => `Extrait · ${host}`,
      cta: "Mesurer mon site",
      gallery: "Comparer les six sites dans la galerie",
    },
    audience: {
      eyebrow: "Pour qui",
      title: "Trois façons de s'en servir",
      items: [
        { who: "Développeurs qui codent avec une IA", need: "Sans référence, Claude Code, Cursor ou Copilot inventent des couleurs, des tailles et des rayons à chaque nouvel écran.", how: "Déposez le DESIGN.md à la racine du projet : l'agent applique les jetons mesurés au lieu de deviner." },
        { who: "Designers et agences", need: "Reprendre un site existant commence souvent par des heures d'inspection dans les outils du navigateur.", how: "Une analyse donne la palette, l'échelle typographique, les rayons et les contrastes dans un seul fichier, à vérifier puis à compléter." },
        { who: "Équipes produit", need: "Le design system documenté dans Figma s'écarte peu à peu de ce qui est réellement en ligne.", how: "Mesurez votre propre site, comparez deux analyses dans la galerie et repérez les écarts entre la maquette et la production." },
      ],
    },
    faq: { eyebrow: "FAQ", title: "Les questions qu'on nous pose", more: "Voir toutes les questions" },
    cta: {
      title: "Mesurez le design system de votre site",
      text: "Une adresse, quinze à quarante secondes, cinq fichiers. Sans compte, sans carte, sous licence MIT.",
      button: "Générer mon DESIGN.md",
    },
    bento: {
      eyebrow: "Pourquoi cet outil",
      title: "Ce qu'un agent IA ne devine pas sur une capture",
      items: [
        { title: "Les vraies valeurs", text: "Police exacte, graisse, interlettrage, rayon, ombre : lus dans les styles calculés, pas estimés sur une image." },
        { title: "Des rôles nommés", text: "primary, ink, canvas, hairline… chaque couleur reçoit un rôle, et les composants pointent vers les jetons." },
        { title: "L'accessibilité incluse", text: "Chaque paire texte-fond est vérifiée selon les seuils WCAG, et le résultat est écrit dans le fichier." },
        { title: "Reproductible", text: "Aucun modèle de langage ne rédige les valeurs : la même page donne le même fichier, aujourd'hui comme demain." },
        { title: "Honnête sur ses limites", text: "Ce que la mesure n'a pas pu voir est listé en fin de fichier, dans « Known gaps »." },
      ],
    },
    next: {
      eyebrow: "Aller plus loin",
      title: "Le fichier n'est que le début",
      links: [
        { label: "Voir ce que contient chaque format", href: "/formats" },
        { label: "Comprendre la méthode de mesure", href: "/methode" },
        { label: "Automatiser avec l'API", href: "/api" },
      ],
    },
  },

  formats: {
    eyebrow: "Formats",
    title: "Cinq fichiers depuis la même mesure",
    lede: "Chaque export décrit les mêmes jetons dans la langue de l'outil qui va les lire. Les extraits ci-dessous sont abrégés.",
    list: [
      { id: "design-md", name: "DESIGN.md", file: "DESIGN.md", text: "Le format ouvert publié par Google : un en-tête YAML avec les jetons (couleurs, typographie, rayons, espacements, composants), puis la prose que lisent les agents : aperçu, couleurs, typographie, mise en page, profondeur, formes, composants, accessibilité, à faire et à éviter, limites connues.", use: "À la racine de votre projet, pour Claude Code, Cursor, Copilot ou Gemini." },
      { id: "css", name: "Variables CSS", file: "tokens.css", text: "Un bloc :root avec les couleurs, les familles de polices, les tailles, les rayons, les espacements et les ombres, nommés comme dans le DESIGN.md.", use: "Collez-le en tête de votre feuille de style." },
      { id: "tailwind", name: "Thème Tailwind", file: "tailwind.theme.js", text: "Un objet à placer sous theme.extend : couleurs, familles, échelle typographique avec hauteur de ligne et interlettrage, rayons, espacements, ombres.", use: "Importez-le dans tailwind.config." },
      { id: "dtcg", name: "Jetons DTCG", file: "tokens.json", text: "Le format du groupe W3C Design Tokens ($value, $type), lisible par Style Dictionary, Tokens Studio et les extensions Figma.", use: "Source unique pour générer vos thèmes iOS, Android et web." },
      { id: "replica", name: "Contexte Replica", file: "DESIGN-SYSTEM.md", text: "Un résumé structuré selon la méthode de Replica (GitHub) : principes, jetons, composants et règles, pour prototyper avec le style mesuré.", use: "Dans le dossier local-context d'un starter Replica." },
    ],
    useLabel: "Où le mettre",
    sample: "Extrait",
  },

  method: {
    eyebrow: "Méthode",
    title: "Mesuré, pas deviné",
    lede: "Une capture d'écran ne dit ni la police exacte, ni l'interlettrage, ni le rayon d'un bouton. Le navigateur, lui, les connaît au pixel près.",
    steps: [
      { title: "Ouvrir la page", text: "Un navigateur Chromium charge la page, la fait défiler jusqu'en bas pour réveiller le contenu différé, puis attend les polices et les images." },
      { title: "Mesurer", text: "Les styles calculés de chaque élément visible sont lus : titres, textes, liens, boutons, champs, cartes, en-tête et pied de page, plus les variables CSS de :root. La page est remesurée à 375, 768, 1024 et 1440 px." },
      { title: "Analyser", text: "Les couleurs proches sont regroupées, chaque groupe reçoit un rôle selon son usage (fond, texte, action, filet), l'échelle typographique et l'unité d'espacement sont déduites, les contrastes sont calculés." },
      { title: "Écrire", text: "Un code déterministe produit les cinq fichiers et relie chaque composant aux jetons. Pas de modèle de langage : la même page donne le même fichier." },
    ],
    modes: {
      title: "Deux modes de mesure",
      remote: { title: "Navigateur distant", text: "La page est ouverte avec ses scripts dans Cloudflare Browser Rendering. C'est le mode le plus fidèle. Le résultat est gardé 7 jours en cache." },
      local: { title: "Mode local", text: "Quand le quota gratuit du navigateur distant est épuisé, la page est servie sans ses scripts dans une zone isolée de votre navigateur, qui la mesure. Les feuilles de style passent par un relais. Limite : le contenu construit en JavaScript n'apparaît pas." },
    },
    limits: {
      title: "Ce que la mesure ne voit pas",
      items: [
        "Les états de survol, de focus et d'erreur : seul l'état au repos est lu.",
        "Les media queries des feuilles de style d'un autre domaine, illisibles depuis la page.",
        "Les pages derrière une connexion, et le contenu qui n'apparaît qu'après une action.",
        "En mode local, tout ce que le JavaScript du site construit.",
      ],
    },
  },

  api: {
    eyebrow: "API",
    title: "Un DESIGN.md en une requête",
    lede: "Le même moteur que l'interface, sans clé ni compte. Pratique pour un agent IA, un script de build ou une intégration continue.",
    getTitle: "Récupérer le fichier en texte",
    getText: "Renvoie le DESIGN.md en text/markdown. Idéal pour l'écrire directement dans un projet.",
    postTitle: "Récupérer les jetons et les cinq fichiers",
    postText: "Renvoie un objet JSON : tokens (les valeurs mesurées), files (les cinq fichiers) et cached.",
    limitsTitle: "Limites",
    limits: [
      "6 analyses par minute et par adresse IP.",
      "Une page déjà mesurée dans les 7 derniers jours est servie depuis le cache.",
      "Quand le quota quotidien du navigateur distant est épuisé, l'API répond 503 avec fallback: \"local\" : l'analyse doit alors se faire dans un navigateur, depuis l'interface.",
      "Pages publiques uniquement : les adresses locales, privées ou avec identifiants sont refusées.",
    ],
    agentTitle: "Consigne pour votre agent",
    agentText: "À coller dans les instructions de Claude, Cursor ou Copilot :",
    agentPrompt: "Avant de modifier l'interface, lis DESIGN.md à la racine du projet et respecte ses jetons (couleurs, typographie, rayons, espacements) et ses règles « Do's and Don'ts ».",
    terminal: "Terminal",
  },

  compare: {
    eyebrow: "Comparatif",
    title: "Un outil commun, pas un abonnement",
    lede: "Les générateurs de DESIGN.md les plus visibles sont fermés et facturés au crédit. Celui-ci est publié sous licence MIT pour la communauté.",
    caption: "Comparaison entre les générateurs fermés et Kreate",
    head: ["Critère", "Générateurs fermés", "Kreate"],
    rows: [
      ["Prix", "Crédits payants par génération", "Gratuit, sans limite de compte"],
      ["Code source", "Fermé", "MIT : lisez-le, modifiez-le, hébergez-le"],
      ["Compte", "Inscription requise", "Aucun"],
      ["Format", "Markdown propre à l'outil", "DESIGN.md de Google (YAML + prose)"],
      ["Exports", "Selon l'offre", "DESIGN.md, CSS, Tailwind, DTCG, Replica"],
      ["Accessibilité", "Variable", "Contrastes WCAG calculés dans le fichier"],
      ["Rédaction", "Modèle de langage", "Déterministe et reproductible"],
      ["API", "Selon l'offre", "Ouverte, sans clé"],
    ],
    note: "Comparaison faite sur les offres publiques des générateurs fermés à la date de publication. Si une information a changé, signalez-le sur GitHub.",
  },

  faq: {
    eyebrow: "FAQ",
    title: "Questions fréquentes",
    items: [
      { q: "Qu'est-ce qu'un fichier DESIGN.md ?", a: "Un fichier texte qui décrit un design system pour les agents IA : les jetons (couleurs, typographie, rayons, espacements, composants) en YAML, puis des consignes en Markdown. Le format est publié par Google sous licence Apache-2.0." },
      { q: "Est-ce vraiment gratuit ?", a: "Oui. Le service tourne sur l'offre gratuite de Cloudflare. Quand le quota quotidien du navigateur distant est épuisé, la mesure se fait dans votre navigateur, gratuitement aussi. Vous pouvez aussi déployer votre propre instance." },
      { q: "Comment l'utiliser avec Claude, Cursor ou Copilot ?", a: "Placez le fichier à la racine du projet sous le nom DESIGN.md et demandez à l'agent de le suivre avant toute modification d'interface. La page API donne une consigne prête à coller." },
      { q: "Quelles données sont gardées ?", a: "L'adresse analysée et le résultat sont gardés 7 jours en cache pour éviter de relancer un navigateur. Aucun compte, aucun cookie, aucune mesure d'audience." },
      { q: "Pourquoi certaines valeurs manquent ?", a: "Seul l'état au repos de chaque élément est mesuré : survol, focus et erreurs ne le sont pas. Les feuilles de style d'un autre domaine ne livrent pas leurs media queries. Ces limites sont écrites en fin de fichier, dans « Known gaps »." },
      { q: "Puis-je analyser n'importe quel site ?", a: "Uniquement des pages publiques, une à la fois, comme le ferait un visiteur. Les adresses locales ou privées sont refusées. Le fichier décrit un style : il ne donne aucun droit sur la marque, le logo ou les contenus du site." },
      { q: "Quelle différence avec une capture d'écran envoyée à une IA ?", a: "Une image ne donne ni la police exacte, ni l'interlettrage, ni les rayons, ni les valeurs de couleur précises. Ici, les valeurs sont lues dans le navigateur, puis vérifiées (contrastes) avant d'être écrites." },
      { q: "Le résultat change-t-il d'une analyse à l'autre ?", a: "Non, tant que le site ne change pas : l'analyse est déterministe. Seule la date d'extraction varie." },
    ],
    more: "Une autre question ?",
    moreCta: "Ouvrir une discussion sur GitHub",
  },

  oss: {
    eyebrow: "Open source",
    title: "Le code est à vous",
    lede: "Kreate est publié sous licence MIT. Utilisez-le, auditez-le, améliorez-le, hébergez-le : la seule condition est de garder la mention de licence.",
    contribute: {
      title: "Contribuer",
      items: [
        { label: "Signaler un problème", text: "Une valeur fausse, un site mal mesuré : ouvrez un ticket avec l'adresse analysée.", href: "/issues" },
        { label: "Proposer une amélioration", text: "Forkez, corrigez, ouvrez une pull request. Les tests du moteur tournent avec npm test.", href: "/pulls" },
      ],
    },
    host: {
      title: "Héberger votre instance",
      text: "Le projet tient dans un Worker Cloudflare : interface statique, API, cache KV et Browser Rendering. Comptez cinq minutes.",
    },
    stack: { title: "Ce qui fait tourner l'outil", items: ["Vite, React, TypeScript, Tailwind", "Cloudflare Workers et Static Assets", "Browser Rendering (Chromium)", "KV pour le cache, Rate Limiting"] },
    license: "Le nom et le logo Kayzen, ainsi que les polices, ne sont pas couverts par la licence MIT : voir NOTICE.md.",
  },

  footer: {
    about: "Mesurez le design system de n'importe quel site public et obtenez un fichier DESIGN.md prêt pour vos agents IA. Gratuit, sans compte, sous licence MIT.",
    groups: {
      tool: "Outil",
      resources: "Ressources",
      info: "Informations",
    },
    links: {
      generate: "Générer un DESIGN.md",
      formats: "Formats exportés",
      compare: "Comparatif",
      method: "Méthode de mesure",
      api: "API pour agents",
      faq: "Questions fréquentes",
      oss: "Open source",
      issues: "Signaler un problème",
      spec: "Format DESIGN.md (Google)",
      gallery: "Galerie d'exemples",
      changelog: "Journal des versions",
      legal: "Mentions légales",
      accessibility: "Accessibilité",
      privacy: "Confidentialité",
      agency: "KAYZEN, l'agence",
    },
    rights: (y: number) => `© ${y} KAYZEN. Code sous licence MIT. Le format DESIGN.md est publié par Google sous licence Apache-2.0.`,
    independent: "Projet indépendant, sans lien avec les générateurs commerciaux.",
    projectsTitle: "Nos applications",
    projectsLead: "Des applications conçues par l'équipe KAYZEN, avec un accès direct aux versions disponibles.",
    mit: "Licence MIT",
  },

  notFound: {
    eyebrow: "Erreur 404",
    title: "Cette page n'existe pas",
    text: "L'adresse est peut-être mal saisie, ou la page a été déplacée.",
    cta: "Revenir à l'accueil",
  },

  legal: {
    onlyFr: "",
  },
};

type Widen<T> = T extends string ? string : T extends number ? number : T extends (...a: infer A) => infer R ? (...a: A) => Widen<R> : T extends readonly (infer U)[] ? Widen<U>[] : T extends object ? { [K in keyof T]: Widen<T[K]> } : T;

export type Dict = Widen<typeof fr>;
export const dictFr: Dict = fr;
