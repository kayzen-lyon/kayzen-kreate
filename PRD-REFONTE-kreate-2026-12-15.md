# PRD — refonte de kreate.kayzen-lyon.com, 2026-12-15

Référence : www.kayzen-lyon.com (kayzen-cf, branche `main`). Consigne : `CONSIGNE-VAGUE-1.md` (accord permanent de Tarek : aucune question, décisions tranchées ici).

## 1. Constat (production relevée le 2026-12-15)

- Hébergement : Worker Cloudflare `kayzen-design-md` (`Server: cloudflare`), domaine personnalisé kreate.kayzen-lyon.com. Source : branche `main` du dépôt kayzen-lyon/kayzen-kreate, dernier commit 7d0602d (mentions légales corrigées le jour même). Site Vite + React 19, prérendu statique (`scripts/prerender.mjs`), publication par `npm run deploy` (build puis `wrangler deploy`).
- Lighthouse mobile de la production (avant) : performance 95, accessibilité 100, bonnes pratiques 100, SEO 100 (`lighthouse-prod-avant.json`).
- Gabarit : le portage du 4 décembre est déjà proche de www (en-tête intelligent, méga-menu à onglets, sélecteur de langue, thème clair sans flash, progression, bouton d'accessibilité, pied de page en ligne). Écarts restants :
  - bandeau haut propre au produit (lien GitHub) au lieu du bandeau de www (remise −30 %, devis sous 24 h, « Obtenir mon devis ») ;
  - le méga-menu ne contient aucune entrée vers www ni vers les autres applications du groupe ;
  - le héros n'a qu'un appel à l'action (le formulaire), sans « Réserver un échange de 30 min » ;
  - le pied de page montre 3 projets (agence, EU Web Compliance, code) au lieu des 6 applications phares ;
  - « Lyon » encore présent comme positionnement : « KAYZEN, agence à Lyon », « agence web à Lyon » (4 langues).
- Mentions légales : déjà conformes (EI, SIRET, APE, TVA L. 233-3 du CIBS, Cloudflare, IONOS). Reste « sans capital social ni immatriculation au RCS » : la formule porte les mots à éliminer.
- Données structurées : `FAQPage` seulement sur /faq ; l'accueil affiche 5 questions sans le balisage.
- Langues : fr, en, es, de. Textes légaux en français seulement (liens avec `hrefLang="fr"`). Pas de nouvelle langue dans cette vague.

## 2. Cible

Enveloppe identique à www (bandeau, méga-menu avec onglet KAYZEN vers www et les applications, héros à deux appels à l'action, pied de page en ligne avec les 6 applications phares), contenu du produit conservé, logos inchangés, aucun « Lyon » hors adresse légale, mentions sans formule interdite, `FAQPage` cohérent avec la FAQ affichée.

## 3. Lots

0. Repérage, audit, PRD, suivi.
1. Gabarit : bandeau, onglet KAYZEN du méga-menu (bureau et mobile), héros, pied de page.
2. Mentions légales : retirer la formule capital/RCS.
3. Contenu : « Lyon » retiré, `FAQPage` sur l'accueil, relecture anti-tournures d'IA.
4. Langues : textes modifiés mis à jour en en, es, de (libellés repris de www).
5. Contrôles : types, tests, build, titres/descriptions, liens, Lighthouse, `npm audit`, react-doctor.
6. Préversion `wrangler versions upload --preview-alias refonte`, comparaison des liaisons.
7. Publication si tout est vert.

## 4. Décisions prises (justification)

1. **Branche de base : `origin/main`** : branche par défaut, dernier commit (7d0602d) = contenu servi. Worktree `D:/1x/DesignMe Kayzen-refonte`, branche `refonte/2026-12-15`.
2. **Aucune nouvelle dépendance** : les composants existants sont étendus, comme pour DocuSûr (`src/lib/group.ts` repris, `?ref=kreate`).
3. **Appel à l'action principal conservé en premier** : « Générer le DESIGN.md » (le formulaire) reste le premier ; le second bouton du héros est « Réserver un échange de 30 min » (https://www.kayzen-lyon.com/rendez-vous), conformément à la consigne. « Obtenir mon devis » est dans le bandeau et dans le méga-menu, pas en troisième bouton.
4. **Bouton principal de l'en-tête inchangé** (« Générer mon fichier ») : c'est l'action du produit.
5. **Bandeau identique à www** : remise −30 % jusqu'au 31/12/2026 (disparaît seule le 1er janvier 2027), phrase « Devis gratuit, réponse sous 24 h — paiement en trois étapes », lien « Obtenir mon devis » vers www. Le lien vers le code reste dans l'en-tête et le pied de page. Libellés traduits en en, es, de d'après `kayzen-cf/src/i18n/dictionaries`.
6. **Méga-menu : cinquième onglet « KAYZEN »** (Services, Produits, Tarifs, Portfolio, Méthode, Contact, Obtenir mon devis, Réserver un échange) avec la rangée des 6 applications phares. Pas de refonte des quatre onglets du produit.
7. **Pied de page : 6 applications phares** (JURIS LIMEN, KAYZEN CRM, KAYZEN Inbox, Kleaner, KAYZ, Kayzen Kloud), vignettes locales `public/apps/` (la CSP impose `img-src 'self'`), reprises de DocuSûr. Le lien « Code de Kreate » reste dans le bloc marque (pastille MIT + icône GitHub).
8. **Pas de « Lyon »** hors adresse légale (siège, locaux, juridiction). `compliance/profile.json` garde « Siège à Lyon » (donnée de conformité interne, pas un contenu publié).
9. **Textes légaux : français seulement**, inchangé (liens `hrefLang="fr"`, absents du sélecteur des autres langues).
10. **Sélecteur de langue : fr, en, es, de** (les quatre langues dont le contenu existe). Aucune langue ajoutée.
11. **`FAQPage` sur l'accueil** : mêmes 5 questions que celles affichées (cohérence balisage/contenu).
12. **TVA : art. L. 233-3 du CIBS** : déjà en place ; vérifié partout.
13. **Publication** : Worker, version déjà testée (`wrangler versions deploy <id>@100%`), après avance simple sur `main`.
