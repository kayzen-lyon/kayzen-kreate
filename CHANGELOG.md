# Journal des versions

Les dates sont celles de la mise en ligne sur https://kreate.kayzen-lyon.com.

## 2026-12-28 — schéma sur la page de résultat

- Le schéma du DESIGN.md est aussi dessiné sur la page de résultat, sans charger Mermaid, et se télécharge en PNG.
- Correction : le schéma clair de l'accueil perdait son fond en ligne, la politique de sécurité bloquant les attributs `style` des pages prérendues.

## 2026-12-28 — schéma dans le DESIGN.md

- Nouvelle section « Diagram » : un schéma Mermaid qui relie les couleurs et la typographie mesurées aux composants principaux, chaque bloc étant peint avec ses couleurs. Les analyses en cache la reçoivent aussi, sans nouvelle mesure.

## 2026-12-27 — DESIGN.md plus complet (moteur 0.3)

- Jusqu'à 4 pages mesurées par analyse : l'adresse donnée et 3 autres pages du site, choisies dans ses liens.
- Composants plus nombreux (boutons par taille et par rang, bouton icône, étiquettes, cartes, champs, liens d'en-tête et de pied de page), avec leurs états survol, appui et focus lus dans les règles CSS.
- Nouvelles sections : points clés, thème opposé déduit (indiqué comme calculé), principes typographiques, usage des espacements et des rayons, repli par largeur, cibles tactiles, ordre d'empilement, ton des textes, guide pour agents.
- Accueil : section « Des schémas aux couleurs de votre site », avec un schéma dessiné dans les deux thèmes du profil de kayzen-lyon.com. FAQ : comment utiliser ce profil.
- Corrections : couleur des liens prise dans le contenu, fond réel des sites qui peignent un cadre pleine page, boutons principaux noirs ou blancs, couleurs `lch()` et `lab()`, bandeaux de cookies écartés.
- Front matter conforme au vérificateur `@google/design.md` : la référence d'ombre invalide disparaît, le mouvement suit la forme officielle. Les durées et les courbes brutes passent dans `durations` et `easings`.
- Version du moteur passée à 0.3 : les résultats gardés en cache sont recalculés.

## Non publié — profil diagram-design

- Sixième fichier exporté : `diagram-design.md`, le profil de marque de la compétence diagram-design, avec un thème clair et un thème sombre. Les couleurs trop faibles sont corrigées à 4,5:1 et chaque correction est écrite dans le fichier.
- Les fichiers des analyses en cache sont réécrits depuis les jetons : le nouvel export y figure sans nouvelle mesure.

## Non publié — mouvement (moteur 0.2)

- Mesure du mouvement : transitions (propriété, durée, courbe, délai, type d'élément), animations CSS et leurs `@keyframes`, animations lancées par script (Web Animations API), dégradés, règles `:hover` / `:active` / `:focus-visible`, présence de `prefers-reduced-motion`, `scroll-behavior`.
- Nouveaux jetons `motion.duration.*` et `motion.easing.*` dans DESIGN.md, `tokens.css` (`--duration-*`, `--ease-*`), le thème Tailwind (`transitionDuration`, `transitionTimingFunction`), les jetons DTCG (`duration`, `cubicBezier`) et le contexte Replica.
- Section « Motion » dans DESIGN.md, avec une revue automatique d'après les standards d'animation d'Emil Kowalski : courbes ease-in, durées au-delà de 300 ms sur les éléments interactifs, `transition: all`, propriétés de mise en page animées, `scale(0)`, absence de `prefers-reduced-motion`, retour au clic, délais.
- Bloc « Mouvement » dans le résultat du générateur, en quatre langues.
- Version du moteur passée à 0.2 : les résultats gardés en cache sont recalculés.

## 2026-12-11 — audit et corrections

- Sécurité : chaque navigation du navigateur distant est revalidée (une redirection ne peut plus viser une adresse interne) ; les pages et feuilles de style relayées sont limitées en taille même sans en-tête Content-Length ; plages d'adresses de documentation refusées.
- Mode local : les erreurs (page non HTML, trop lourde, site injoignable) s'affichent enfin, traduites dans les quatre langues.
- Une page 404 par langue : `/en/…`, `/es/…` et `/de/…` reçoivent une page dans la bonne langue.
- Sélecteur de langue : depuis les pages légales (en français seulement), il mène à l'accueil de la langue choisie au lieu d'une 404.
- Menu mobile : Échap rend le focus au bouton menu, la page dessous sort du parcours clavier, le défilement revient si la fenêtre s'élargit.
- Générateur : le bouton garde le focus pendant l'analyse, le focus va sur le titre du résultat, erreur annoncée une seule fois, contraste des étapes corrigé, nom des pastilles de couleur complet.
- Texte « JavaScript désactivé » traduit, titres et description de l'accueil raccourcis en français, date des pages légales corrigée, `lastmod` retiré du sitemap, manifeste avec `id` et `lang`, année du pied de page automatique.

## 2026-12-04

- Design aligné sur kayzen-lyon.com : fond blanc, titres marine, orange Kayzen sur les boutons en pilule, sur-titres en capitales, bandeau et pied de page marine.
- Pied de page sur la structure de celui de Kayzen : bande de contact, autres projets libres de Kayzen, plan du site, barre légale, signature en filigrane.
- Panneau d'accessibilité identique à celui de Kayzen, avec le noir pur (OLED) en thème sombre ; le réglage « souligner les liens » est retiré.
- Dépôt GitHub renommé `kayzen-lyon/kayzen-kreate` (l'ancienne adresse redirige).
- Galerie de six sites mesurés (Stripe, Linear, Wikipédia, GOV.UK, Vercel, GitHub), régénérable avec `npm run gallery`.
- Comparaison de deux sites côte à côte (galerie ou historique) : couleurs par rôle, polices, rayons, contrastes.
- Historique local des analyses, écrit seulement quand le visiteur clique « Garder sur cet appareil ».
- Export de la palette en PNG, dans le résultat et dans la galerie.
- Le navigateur distant est fermé dès la fin de l'analyse au lieu de rester ouvert deux minutes : le quota gratuit quotidien dure plus longtemps.
- Tests de bout en bout Playwright (`npm run e2e`).
- Notification IndexNow des pages du sitemap (`npm run indexnow`).
- Mentions légales : coordonnées publiques de l'hébergeur Cloudflare.

## 2026-12-04 — identité Kreate

- Nouveau nom, logo, favicons et image de partage.
- Domaine `kreate.kayzen-lyon.com`, l'adresse `workers.dev` reste active.

## 2026-12-03

- Site multipage : Formats, Méthode, API, Comparatif, FAQ, Open source.
- Mega-menu à onglets illustrés, sélecteur de langue (fr, en, es, de), panneau d'accessibilité, retour en haut avec progression.
- Animation du héro, compteurs, bandeau d'exemples, grille bento.
- Prérendu statique de chaque page et langue, données structurées, sitemap avec hreflang, `llms.txt`.
- Mode local gratuit quand le quota du navigateur distant est épuisé.

## Première version

- Générateur DESIGN.md open source (MIT) sur Cloudflare Workers : DESIGN.md, variables CSS, thème Tailwind, jetons DTCG, contexte Replica.
