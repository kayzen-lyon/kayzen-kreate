/**
 * Prérendu (scripts/prerender.mjs) : HTML de chaque page dans chaque langue,
 * avec ses balises <head> (titre, description, canonical, hreflang, Open
 * Graph, données structurées).
 */
import { renderToString } from "react-dom/server";
import { App, LEGAL_VIEWS, VIEWS } from "./App";
import { DICTS } from "./i18n";
import { LOCALES, pathFor, type Locale } from "./i18n/locales";
import { EDITOR, REPO_URL, SITE_NAME, SITE_URL } from "./lib/site";

export { SITE_URL };

export type Route = { locale: Locale; page: string; path: string };

/** Toutes les pages à écrire : contenu dans les 4 langues, textes légaux en français. */
export const routes = (): Route[] => [
  ...LOCALES.flatMap((locale) => Object.keys(VIEWS).map((page) => ({ locale, page, path: pathFor(locale, page) }))),
  ...Object.keys(LEGAL_VIEWS).map((page) => ({ locale: LOCALES[0], page, path: page })),
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const json = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");

export const render = (route: Route | { locale: Locale; page: "/404"; path: string }) => {
  const { locale, page, path } = route;
  const t = DICTS[locale.code];
  const meta = t.meta.pages[page as keyof typeof t.meta.pages] ?? t.meta.pages["/404"];
  const url = `${SITE_URL}${path}`;
  const isNotFound = page === "/404";
  const legal = page in LEGAL_VIEWS;

  const head: string[] = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:locale" content="${locale.og}" />`,
    `<meta property="og:image" content="${SITE_URL}/og.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta property="og:image:alt" content="${SITE_NAME} · Design Tool by KAYZEN" />`,
    `<meta name="twitter:image" content="${SITE_URL}/og.png" />`,
  ];
  if (isNotFound) head.push(`<meta name="robots" content="noindex" />`);
  else {
    head.push(`<link rel="canonical" href="${url}" />`, `<meta property="og:url" content="${url}" />`);
    if (!legal) {
      for (const l of LOCALES) head.push(`<link rel="alternate" hreflang="${l.hreflang}" href="${SITE_URL}${pathFor(l, page)}" />`);
      head.push(`<link rel="alternate" hreflang="x-default" href="${SITE_URL}${pathFor(LOCALES[0], page)}" />`);
      for (const l of LOCALES) if (l.code !== locale.code) head.push(`<meta property="og:locale:alternate" content="${l.og}" />`);
    }
  }

  const graph: Record<string, unknown>[] = [];
  if (page === "/") {
    graph.push(
      {
        "@type": "WebApplication",
        name: SITE_NAME,
        url,
        description: meta.description,
        applicationCategory: "DesignApplication",
        operatingSystem: "Web",
        inLanguage: locale.hreflang,
        isAccessibleForFree: true,
        license: "https://opensource.org/licenses/MIT",
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        publisher: { "@id": `${SITE_URL}/#editor` },
      },
      { "@type": "Organization", "@id": `${SITE_URL}/#editor`, name: EDITOR.name, url: EDITOR.website, email: EDITOR.email, sameAs: [REPO_URL] },
    );
  }
  // L'accueil affiche les 5 premières questions : le balisage porte exactement les mêmes.
  if (page === "/faq" || page === "/") {
    graph.push({
      "@type": "FAQPage",
      inLanguage: locale.hreflang,
      mainEntity: (page === "/" ? t.faq.items.slice(0, 5) : t.faq.items).map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
    });
  }
  if (page !== "/" && !isNotFound) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}${pathFor(locale, "/")}` },
        { "@type": "ListItem", position: 2, name: meta.title.split(" · ")[0], item: url },
      ],
    });
  }
  if (graph.length) head.push(`<script type="application/ld+json">${json({ "@context": "https://schema.org", "@graph": graph })}</script>`);

  return {
    lang: locale.hreflang,
    noscript: esc(t.common.noscript),
    head: head.join("\n    "),
    html: renderToString(<App pathname={isNotFound ? `${locale.prefix}/__404` : path} />),
  };
};
