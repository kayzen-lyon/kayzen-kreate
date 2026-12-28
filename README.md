<h1 align="center">Kreate</h1>

<p align="center"><b>Générateur gratuit de fichiers DESIGN.md : collez l'adresse d'un site, Kreate mesure ses styles réels et écrit son design system pour Claude, Cursor ou Copilot.</b></p>

<p align="center">
  <a href="https://kreate.kayzen-lyon.com"><img src="https://img.shields.io/badge/Site-kreate.kayzen--lyon.com-B7481F" alt="Site : kreate.kayzen-lyon.com"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licence-MIT-1F3B61" alt="Licence : MIT"></a>
  <a href="https://kreate.kayzen-lyon.com"><img src="https://img.shields.io/badge/Plateformes-Web%20%C2%B7%20API-0BBE6D" alt="Plateformes : Web · API"></a>
</p>

<p align="center">
  <a href="https://kreate.kayzen-lyon.com"><img src="docs/captures/apercu-site.png" alt="Capture d'écran du site Kreate" width="860"></a>
</p>

Générateur gratuit et open source (MIT) de fichiers **DESIGN.md** : donnez l'adresse d'une page publique, l'outil lit ses styles calculés et écrit le design system du site au format de Google, prêt pour Claude, Cursor, Copilot ou Replica.

En ligne : https://kreate.kayzen-lyon.com

## Ce que l'outil produit

| Fichier | Contenu |
|---|---|
| `DESIGN.md` | Front matter YAML (couleurs, typographie, arrondis, espacements, composants et leurs états, mouvement) et sections Overview, Diagram (schéma Mermaid des jetons et des composants), Colors (avec un thème opposé déduit), Typography, Layout, Elevation & Depth, Shapes, Motion, Voice & Content Strategy, Components, Accessibility, Do's and Don'ts, Agent Prompt Guide, Known gaps |
| `tokens.css` | Variables CSS |
| `tailwind.theme.js` | Thème Tailwind |
| `tokens.json` | Jetons au format DTCG |
| `DESIGN-SYSTEM.md` | Contexte pour Replica |
| `diagram-design.md` | Profil de marque pour [diagram-design](https://github.com/cathrynlavery/diagram-design), thèmes clair et sombre à 4,5:1 au moins. Téléchargé sous le nom du site (`exemple-fr.md`), à placer dans `~/.diagram-design/profiles/` |

L'analyse est déterministe, sans modèle d'IA : regroupement des couleurs et attribution des rôles, échelle typographique, unité d'espacement, ombres, composants, rapports de contraste WCAG, durées et courbes d'animation avec une revue du mouvement (d'après les standards d'Emil Kowalski). Chaque fichier liste aussi ce que la mesure n'a pas pu voir.

## Deux modes de mesure

1. **Navigateur distant** (Cloudflare Browser Rendering) : la page est ouverte avec ses scripts, défilée, puis mesurée à 4 largeurs (375, 768, 1024, 1440 px). Jusqu'à 3 autres pages du site, prises dans ses liens, sont mesurées à 1440 px dans la même session ; une page qui échoue ou dépasse 12 s est ignorée. Le résultat est gardé 7 jours en cache.
2. **Mode local**, utilisé automatiquement quand le quota gratuit du navigateur distant est épuisé : le Worker sert la page **sans ses scripts** dans une iframe isolée de même origine, et votre navigateur la mesure. Les feuilles de style passent par un relais (`/api/css`) parce que beaucoup de sites interdisent leur CSS aux autres domaines. Limite : le contenu construit en JavaScript n'apparaît pas.

## API

```bash
curl "https://kreate.kayzen-lyon.com/api/design.md?url=https://stripe.com"
```

`POST /api/extract` avec `{ "url": "https://…" }` renvoie les jetons et les six fichiers en JSON. 6 analyses par minute et par adresse IP.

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

---

<!-- kayzen-ecosysteme -->
## Écosystème KAYZEN

Ce projet fait partie des outils publiés par [KAYZEN](https://www.kayzen-lyon.com), agence web et studio produit à Lyon (Tarek Belhadj).
Autres outils : [Kleaner](https://kleaner.kayzen-lyon.com) (nettoyeur PC) · [KAYZEN Flux](https://flux.kayzen-lyon.com) (vidéos et musiques) · [DocuSûr](https://docusur.kayzen-lyon.com) (PDF locaux) · [Kreate](https://kreate.kayzen-lyon.com) (DESIGN.md) · [Konsent](https://konsent.kayzen-lyon.com) (audit RGPD) · [Kloud](https://kloud.kayzen-lyon.com) (Telegram en lecteur) · [Sillage](https://sillage.kayzen-lyon.com) (audience sans cookie) · [Nexus](https://nexus.kayzen-lyon.com) (SEO et IA) · [Sentinel](https://sentinel.kayzen-lyon.com) (pentest IA) · [Omnillink](https://omnillink.kayzen-lyon.com) (API de liens) · [Kosmos](https://kosmos.kayzen-lyon.com) (astronomie).

Un site, une application ou un outil sur mesure ? [Parlons-en](https://www.kayzen-lyon.com/contact) · contact@kayzen-lyon.fr
