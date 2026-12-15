# Kreate

Générateur gratuit et open source (MIT) de fichiers **DESIGN.md** : donnez l'adresse d'une page publique, l'outil lit ses styles calculés et écrit le design system du site au format de Google, prêt pour Claude, Cursor, Copilot ou Replica.

En ligne : https://kreate.kayzen-lyon.com

## Ce que l'outil produit

| Fichier | Contenu |
|---|---|
| `DESIGN.md` | Front matter YAML (couleurs, typographie, arrondis, espacements, composants, mouvement) et sections Overview, Colors, Typography, Layout, Elevation, Shapes, Motion, Components, Accessibility, Do's and Don'ts, Known gaps |
| `tokens.css` | Variables CSS |
| `tailwind.theme.js` | Thème Tailwind |
| `tokens.json` | Jetons au format DTCG |
| `DESIGN-SYSTEM.md` | Contexte pour Replica |

L'analyse est déterministe, sans modèle d'IA : regroupement des couleurs et attribution des rôles, échelle typographique, unité d'espacement, ombres, composants, rapports de contraste WCAG, durées et courbes d'animation avec une revue du mouvement (d'après les standards d'Emil Kowalski). Chaque fichier liste aussi ce que la mesure n'a pas pu voir.

## Deux modes de mesure

1. **Navigateur distant** (Cloudflare Browser Rendering) : la page est ouverte avec ses scripts, défilée, puis mesurée à 4 largeurs (375, 768, 1024, 1440 px). Le résultat est gardé 7 jours en cache.
2. **Mode local**, utilisé automatiquement quand le quota gratuit du navigateur distant est épuisé : le Worker sert la page **sans ses scripts** dans une iframe isolée de même origine, et votre navigateur la mesure. Les feuilles de style passent par un relais (`/api/css`) parce que beaucoup de sites interdisent leur CSS aux autres domaines. Limite : le contenu construit en JavaScript n'apparaît pas.

## API

```bash
curl "https://kreate.kayzen-lyon.com/api/design.md?url=https://stripe.com"
```

`POST /api/extract` avec `{ "url": "https://…" }` renvoie les jetons et les cinq fichiers en JSON. 6 analyses par minute et par adresse IP.

## Développement

```powershell
npm install
npm run dev        # interface Vite
npx wrangler dev   # Worker et API sur le port 8787
npm run check      # types et tests
npm run deploy     # build puis déploiement Cloudflare
```

Pour votre propre instance, créez un espace KV et remplacez son identifiant dans `wrangler.jsonc`.

Pile : Vite, React, TypeScript, Tailwind, Cloudflare Workers (Static Assets, Browser Rendering, KV, Rate Limiting). Le design reprend le système « kz » de kayzen-lyon.com.

## Conformité

Les contrôles du skill [eu-web-compliance](https://github.com/kayzen-lyon/eu-web-compliance) ont été lancés (profil dans `compliance/`). Ce sont des contrôles automatiques assistés par IA : ni un audit, ni un avis juridique.

## Licence

MIT, voir `LICENSE`. Exceptions (nom et logo Kayzen, polices) dans `NOTICE.md`.
