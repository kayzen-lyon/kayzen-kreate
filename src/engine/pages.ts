/**
 * Analyse de plusieurs pages d'un même site : choix des pages à ouvrir, puis
 * réunion des captures. La page demandée reste la référence (fond, titre,
 * mesures par largeur d'écran) ; les autres ajoutent leurs éléments.
 */
import type { RawCapture, RawMotion } from "./types";
import { checkUrl } from "./validate-url";

/** Pages ouvertes en plus de celle demandée. */
export const EXTRA_PAGES = 3;

const SKIP = /\.(?!html?$|php$|aspx?$)[a-z0-9]{2,5}$|\/(login|signin|sign-in|signup|sign-up|register|logout|account|compte|connexion|cart|panier|checkout|cdn-cgi|home|homepage|wp-admin|api)(\/|$)|(privacy|legal|mentions|terms|conditions|cookies?|cgv|cgu|confidentialite)/i;
const LOCALE_ROOT = /^\/[a-z]{2}(-[a-z]{2})?$/i;

/** Une page par rubrique d'abord (/tarifs, /blog, /contact…), puis les suivantes, dans l'ordre du menu. */
export const pickPages = (links: string[], url: string, max = EXTRA_PAGES): string[] => {
  const clean = (p: string) => p.replace(/\/+$/, "") || "/";
  const home = clean(new URL(url).pathname);
  const seen = new Set([home, "/"]);
  // Une page d'accueil en anglais ne doit pas mener aux pages des autres langues.
  const locale = home.match(/^\/[a-z]{2}(-[a-z]{2})?(?=\/|$)/i)?.[0] ?? "";
  const pages = links.filter((l) => {
    const path = clean(new URL(l).pathname);
    if (seen.has(path) || SKIP.test(path) || LOCALE_ROOT.test(path) || !checkUrl(l).ok) return false;
    if (locale && !path.startsWith(`${locale}/`)) return false;
    seen.add(path);
    return true;
  });
  const topics = new Set<string>();
  const first = pages.filter((l) => {
    const topic = new URL(l).pathname.slice(locale.length).split("/")[1] ?? "";
    return topics.has(topic) ? false : topics.add(topic);
  });
  return [...first, ...pages.filter((l) => !first.includes(l))].slice(0, max);
};

/** Garde la première occurrence de chaque clé, dans l'ordre. */
const uniqueBy = <T>(items: T[], key: (item: T) => string) => {
  const seen = new Set<string>();
  return items.filter((i) => !seen.has(key(i)) && seen.add(key(i)));
};

const mergeMotion = (all: RawMotion[]): RawMotion | undefined => {
  const main = all[0];
  if (!main) return undefined;
  return {
    transitions: all.flatMap((m) => m.transitions),
    animations: all.flatMap((m) => m.animations),
    keyframes: uniqueBy(all.flatMap((m) => m.keyframes), (k) => k.name),
    gradients: uniqueBy(all.flatMap((m) => m.gradients), (g) => g.value),
    stateRules: uniqueBy(all.flatMap((m) => m.stateRules), (r) => `${r.state}|${r.selector}|${r.declarations}`),
    reducedMotion: all.some((m) => m.reducedMotion),
    scripted: all.flatMap((m) => m.scripted),
    scrollBehavior: main.scrollBehavior,
  };
};

export type PageCapture = Omit<RawCapture, "responsive">;

export const mergeCaptures = (main: RawCapture, extras: PageCapture[]): RawCapture => {
  // Deux adresses du menu peuvent mener à la même page après redirection.
  const pages = uniqueBy([main, ...extras] as PageCapture[], (c) => c.url);
  const all = <T>(pick: (c: PageCapture) => T[] | undefined) => pages.flatMap((c) => pick(c) ?? []);
  return {
    ...main,
    rootVars: Object.assign({}, ...pages.map((c) => c.rootVars).reverse()),
    fonts: [...new Set(all((c) => c.fonts))],
    mediaWidths: [...new Set(all((c) => c.mediaWidths))].sort((a, b) => a - b),
    nodes: pages.flatMap((c, page) => c.nodes.map((n) => ({ ...n, page }))),
    colors: all((c) => c.colors),
    spacing: all((c) => c.spacing),
    motion: mergeMotion(pages.flatMap((c) => c.motion ?? [])),
    layers: uniqueBy(all((c) => c.layers), (l) => `${l.z}|${l.el}|${l.position}`),
    opacities: all((c) => c.opacities),
    sections: all((c) => c.sections),
    statusColors: uniqueBy(all((c) => c.statusColors), (s) => s.role),
    pages: pages.map((c) => c.url),
  };
};
