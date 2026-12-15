# Suivi — refonte kreate, 2026-12-15

| Lot | État |
|---|---|
| 0 Repérage, audit, PRD | fait (Lighthouse prod avant : 95 / 100 / 100 / 100) |
| 1 Gabarit | fait : bandeau de www, onglet KAYZEN du méga-menu (bureau et mobile), héros à deux boutons, pied de page aux 6 applications, sélecteur de langue compact |
| 2 Mentions légales | fait : formule capital social / RCS retirée (reste conforme au bloc de faits-legaux) |
| 3 Contenu | fait : « Lyon » retiré du pied de page (4 langues), FAQPage sur l'accueil |
| 4 Langues | fait : libellés en en, es, de d'après www ; titres et descriptions ramenés à 60 / 155 |
| 5 Contrôles | tsc, 25 tests, build, 34 pages + 404 par langue, un H1, titres, descriptions, canonical, 0 lien interne cassé, sitemap 34 URL, `npm audit` : 0 faille |
| 6 Préversion | version a541f7e5, alias refonte ; liaisons identiques à la production ; Lighthouse 96 / 100 / 100 (SEO 69 = noindex de préversion) |
| 7 Publication | version a541f7e5 à 100 % (précédente 11ed5300 ; retour : `npx wrangler rollback`) ; Lighthouse en ligne 96 / 100 / 100 / 100 |

Points restants : react-doctor signale un état mis à jour avec effet de bord dans Header.tsx (openMega, préexistant) et d'autres constats hors gabarit ; mentions légales et confidentialité en français seulement ; e2e Playwright non lancé (exige wrangler dev avec liaisons).
