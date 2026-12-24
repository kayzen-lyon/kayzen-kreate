/**
 * Langues du site. Le français est servi à la racine, les autres sous un
 * préfixe (/en, /es, /de) : une adresse par langue, indexable et partageable.
 */
export const LOCALES = [
  { code: "fr", prefix: "", hreflang: "fr", og: "fr_FR", endonym: "Français", flag: "fr" },
  { code: "en", prefix: "/en", hreflang: "en", og: "en_GB", endonym: "English", flag: "gb" },
  { code: "es", prefix: "/es", hreflang: "es", og: "es_ES", endonym: "Español", flag: "es" },
  { code: "de", prefix: "/de", hreflang: "de", og: "de_DE", endonym: "Deutsch", flag: "de" },
] as const;

export type Locale = (typeof LOCALES)[number];
export type LocaleCode = Locale["code"];

export const DEFAULT_LOCALE: Locale = LOCALES[0];

/** Pages du site, communes à toutes les langues (chemin sans préfixe). */
export const PAGES = ["/", "/formats", "/methode", "/api", "/comparatif", "/faq", "/open-source", "/galerie", "/mentions-legales", "/confidentialite", "/accessibilite"] as const;
export type PagePath = (typeof PAGES)[number];

/** Textes légaux : publiés en français seulement. */
export const LEGAL_PAGES: readonly string[] = ["/mentions-legales", "/confidentialite", "/accessibilite"];

/** Sépare le préfixe de langue du reste du chemin. */
export const splitPath = (pathname: string): { locale: Locale; page: string } => {
  const clean = pathname.replace(/\/+$/, "") || "/";
  for (const l of LOCALES) {
    if (!l.prefix) continue;
    if (clean === l.prefix) return { locale: l, page: "/" };
    if (clean.startsWith(`${l.prefix}/`)) return { locale: l, page: clean.slice(l.prefix.length) };
  }
  return { locale: DEFAULT_LOCALE, page: clean };
};

/** Chemin d'une page dans une langue. */
export const pathFor = (locale: Locale, page: string) => {
  const [base, hash] = page.split("#");
  const p = base === "/" || base === "" ? locale.prefix || "/" : `${locale.prefix}${base}`;
  return hash ? `${p}#${hash}` : p;
};
