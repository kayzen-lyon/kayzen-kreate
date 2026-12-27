/**
 * Prérendu statique, après `vite build` (client) et `vite build --ssr` :
 * écrit dist/<langue>/<page>/index.html, dist/404.html, sitemap.xml,
 * robots.txt et llms.txt. Aucune dépendance en plus de Vite et React.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const ssrDir = join(root, "dist-ssr");
const { render, routes, SITE_URL } = await import(pathToFileURL(join(ssrDir, "entry-server.js")).href);
const template = await readFile(join(dist, "index.html"), "utf8");

const fill = ({ lang, head, html, noscript }) => {
  if (!template.includes("<!--head-->") || !template.includes("<!--app-->")) throw new Error("index.html : repères <!--head--> ou <!--app--> absents");
  return template.replace("__LANG__", lang).replace("<!--head-->", head).replace("<!--noscript-->", noscript).replace("<!--app-->", html);
};

const all = routes();
for (const route of all) {
  // /en/formats → en/formats.html : servi sans redirection vers une barre finale.
  const file = route.path === "/" ? join(dist, "index.html") : join(dist, `${route.path.slice(1)}.html`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, fill(render(route)));
}
// Cloudflare sert le 404.html le plus proche dans l'arborescence : un par langue,
// pour que /en/xxx reçoive une page anglaise (lang, titre et contenu cohérents).
const locales = [...new Map(all.map((r) => [r.locale.code, r.locale])).values()];
for (const l of locales) {
  const dir = l.prefix ? join(dist, l.prefix.slice(1)) : dist;
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "404.html"), fill(render({ locale: l, page: "/404", path: `${l.prefix}/404` })));
}

const site = SITE_URL;
const byPage = new Map();
for (const r of all) byPage.set(r.page, [...(byPage.get(r.page) ?? []), r]);
const urls = all.map((r) => {
  const alts = (byPage.get(r.page) ?? []).length > 1 ? byPage.get(r.page) : [];
  const links = alts.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.locale.hreflang}" href="${site}${a.path}"/>`);
  if (alts.length) links.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${site}${alts[0].path}"/>`);
  return `  <url>\n    <loc>${site}${r.path}</loc>\n${links.join("\n")}\n  </url>`;
});
await writeFile(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`,
);
await writeFile(join(dist, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site}/sitemap.xml\n`);
await writeFile(
  join(dist, "llms.txt"),
  `# Kayzen DESIGN.md

> Free, open source (MIT) generator that measures a public website's design system in a real browser and writes a DESIGN.md file (Google format), CSS variables, a Tailwind theme, DTCG tokens, a Replica context and a diagram-design profile.

## Use it
- [Generator](${site}/): paste a URL, get six files.
- [API](${site}/en/api): GET ${site}/api/design.md?url=https://www.example.com returns DESIGN.md as text/markdown; POST ${site}/api/extract returns JSON.

## Docs
- [Formats](${site}/en/formats): what each exported file contains.
- [Method](${site}/en/methode): how values are measured, and what is not measured.
- [FAQ](${site}/en/faq)
- [Source code](https://github.com/kayzen-lyon/kayzen-kreate)
`,
);
const headers = await readFile(join(dist, "_headers"), "utf8");
const typeRules = all.map((r) => [r.path, "  Content-Type: text/html; charset=utf-8"].join("\n")).join("\n");
await writeFile(join(dist, "_headers"), [headers, typeRules, ""].join("\n"));
await rm(ssrDir, { recursive: true, force: true });
console.log(`prérendu : ${all.length} pages + 404 par langue, sitemap.xml, robots.txt, llms.txt`);
