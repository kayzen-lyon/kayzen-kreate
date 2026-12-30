/**
 * Liens vers www.kayzen-lyon.com et les autres applications du groupe.
 *
 * Source unique pour le bandeau haut, l'onglet « KAYZEN » du méga-menu, le
 * panneau mobile et le pied de page. Les adresses des applications reprennent
 * `ecosystem.json` de www (https://www.kayzen-lyon.com/ecosystem.json) ; le
 * paramètre `ref=kreate` identifie le site d'origine du visiteur.
 */

export const WWW = "https://www.kayzen-lyon.com";

export const GROUP_LINKS = {
  services: `${WWW}/services`,
  products: `${WWW}/produits`,
  pricing: `${WWW}/tarifs`,
  portfolio: `${WWW}/portfolio`,
  method: `${WWW}/expertise`,
  contact: `${WWW}/contact`,
  /** « Réserver un échange de 30 min ». */
  appointment: `${WWW}/rendez-vous`,
  /** « Obtenir mon devis ». */
  quote: `${WWW}/#devis`,
} as const;

/** Même remise et même date de fin que www (src/data/promo.ts de kayzen-cf). */
export const PROMO = { percent: 30, endsOn: "2026-12-31" } as const;

/** Premier instant où l'offre n'est plus valable (heure de Paris). */
const PROMO_END = Date.parse("2027-01-01T00:00:00+01:00");

export const isPromoActive = (now: number = Date.now()): boolean => now < PROMO_END;

const REF = "kreate";
const withRef = (url: string): string => `${url}?ref=${REF}`;

export type GroupAppId = "email" | "uptosell" | "juris" | "crm" | "inbox" | "kleaner" | "zip" | "kayz" | "kloud";

export type GroupApp = {
  id: GroupAppId;
  name: string;
  href: string;
  /** Vignette 400 × 225 servie par ce site (CSP : `img-src 'self'`). */
  thumb: string;
};

/** Les neuf applications phares, dans l'ordre du pied de page de www. */
export const FEATURED_APPS: readonly GroupApp[] = [
  { id: "email", name: "Em@il by KAYZEN", href: withRef("https://email.kayzen-lyon.com/"), thumb: "/apps/email.webp" },
  { id: "uptosell", name: "UptoSell", href: withRef("https://uptosell.kayzen-lyon.com/"), thumb: "/apps/uptosell.webp" },
  { id: "juris", name: "JURIS LIMEN", href: withRef("https://juris.kayzen-lyon.com/"), thumb: "/apps/juris.webp" },
  { id: "crm", name: "KAYZEN CRM", href: withRef("https://crm.kayzen-lyon.com/"), thumb: "/apps/crm.webp" },
  { id: "inbox", name: "KAYZEN Inbox", href: withRef(`${WWW}/portfolio/kayzen-inbox`), thumb: "/apps/inbox.webp" },
  { id: "kleaner", name: "Kleaner by KAYZEN", href: withRef("https://kleaner.kayzen-lyon.com/"), thumb: "/apps/kleaner.webp" },
  { id: "zip", name: "K. Zip", href: withRef("https://zip.kayzen-lyon.com/"), thumb: "/apps/zip.webp" },
  { id: "kayz", name: "KAYZ", href: withRef("https://assistant.kayzen-lyon.com/"), thumb: "/apps/kayz.webp" },
  { id: "kloud", name: "Kayzen Kloud", href: withRef("https://kloud.kayzen-lyon.com/"), thumb: "/apps/kloud.webp" },
];
