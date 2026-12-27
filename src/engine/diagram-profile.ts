/**
 * Profil de marque pour diagram-design (github.com/cathrynlavery/diagram-design) :
 * les couleurs et polices mesurées, ramenées aux rôles de la compétence. Elle exige
 * un thème clair et un thème sombre, et 4,5:1 pour toute couleur de texte : le thème
 * non mesuré est calculé, les couleurs trop faibles sont corrigées, et le fichier le dit.
 */
import { composite, contrast, distance, hexToRgba, hsl, luminance, parseColor, toHex, type Rgba } from "./color";
import { DIAGRAM_TEMPLATE } from "./diagram-template";
import type { DesignTokens } from "./types";

const AA = 4.5;
const BLACK = hexToRgba("#000000");
const WHITE = hexToRgba("#FFFFFF");
/** Gris par défaut de la compétence, quand le site ne donne pas de couleur utilisable. */
const DARK = hexToRgba("#1C1B19");
const LIGHT = hexToRgba("#FAFAF7");
const LINK = hexToRgba("#2E5AA8");
const SERIES = ["#7C8F6F", "#5E7A9B", "#B8915A", "#9C6B50", "#6E6479"].map(hexToRgba);

/** Familles présentes sur Google Fonts en graisses 400 à 700 (vérifié le 27 décembre 2026). */
const GOOGLE_FONTS = [
  "Albert Sans", "Archivo", "Assistant", "Atkinson Hyperlegible Next", "Barlow", "Be Vietnam Pro", "Bitter", "Bricolage Grotesque",
  "Cabin", "Cormorant Garamond", "Crimson Pro", "DM Sans", "EB Garamond", "Epilogue", "Exo 2", "Figtree",
  "Fraunces", "Geist", "Google Sans", "Hanken Grotesk", "Heebo", "IBM Plex Sans", "IBM Plex Serif", "Instrument Sans",
  "Inter", "Inter Tight", "Josefin Sans", "Jost", "Karla", "Kumbh Sans", "Lato", "Lexend",
  "Libre Baskerville", "Libre Franklin", "Lora", "Manrope", "Merriweather", "Montserrat", "Mulish", "Newsreader",
  "Noto Sans", "Noto Serif", "Nunito", "Nunito Sans", "Onest", "Open Sans", "Oswald", "Outfit",
  "Playfair Display", "Plus Jakarta Sans", "Poppins", "Public Sans", "Quicksand", "Raleway", "Red Hat Display", "Red Hat Text",
  "Roboto", "Roboto Condensed", "Roboto Slab", "Rubik", "Schibsted Grotesk", "Sora", "Source Sans 3", "Source Serif 4",
  "Space Grotesk", "Syne", "Ubuntu", "Unbounded", "Urbanist", "Work Sans",
];

/** Rapproche « Inter Variable », « InterVariable » ou « __Inter_a1b2c3 » (next/font) de « Inter ». */
const fontKey = (f: string) =>
  f
    .replace(/^__|_[0-9a-f]{6}$/g, "")
    .replace(/[\s_-]*(variable|vf)$/i, "")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase()
    .replace(/^geistsans$/, "geist");
const googleFont = (f: string | null) => (f ? GOOGLE_FONTS.find((g) => fontKey(g) === fontKey(f)) : undefined);

/** `ratio` de `a`, le reste de `b`. */
const mix = (a: Rgba, b: Rgba, ratio: number) => hexToRgba(toHex(composite({ ...a, a: ratio }, b)));

/** Fonce ou éclaircit une couleur juste assez pour atteindre `min` sur le fond. */
const readable = (c: Rgba, bg: Rgba, min = AA) => {
  const pole = contrast(BLACK, bg) >= contrast(WHITE, bg) ? BLACK : WHITE;
  for (let r = 1; r > 0; r -= 0.02) {
    const out = mix(c, pole, r);
    if (contrast(out, bg) >= min) return out;
  }
  return pole;
};

const rgba = (c: Rgba, a: string) => `rgba(${c.r},${c.g},${c.b},${a})`;
const hex = (c: Rgba) => toHex(c).toLowerCase();

type Brand = { ink: Rgba; muted: Rgba; accent: Rgba; link: Rgba; surface?: Rgba; hairline?: Rgba };

const buildSkin = (paper: Rgba, b: Brand, tint: string) => {
  const ink = readable(b.ink, paper);
  const muted = readable(b.muted, paper);
  const accent = readable(b.accent, paper);
  const fill = composite({ ...accent, a: 0.85 }, paper);
  const roles: Record<string, string> = {
    paper: hex(paper),
    "paper-2": hex(b.surface ?? mix(ink, paper, 0.06)),
    ink: hex(ink),
    "ink-strong": hex([hexToRgba("#111111"), WHITE, BLACK].find((c) => contrast(c, fill) >= AA) ?? BLACK),
    muted: hex(muted),
    soft: hex(readable(mix(muted, paper, 0.85), paper)),
    rule: rgba(ink, "0.12"),
    "rule-solid": hex(b.hairline ?? mix(ink, paper, 0.25)),
    accent: hex(accent),
    "accent-tint": rgba(accent, tint),
    link: hex(readable(b.link, paper)),
  };
  return { paper, ink, accent, roles, series: SERIES.map((c) => hex(readable(c, paper, 3))) };
};

const PURPOSE: Record<string, string> = {
  paper: "Page background, default node fill",
  "paper-2": "Diagram container bg, secondary fill",
  ink: "Primary text, primary stroke",
  "ink-strong": "High-contrast text on accent fills",
  muted: "Secondary text, default arrow stroke",
  soft: "Sublabels, boundary labels",
  rule: "Hairline borders",
  "rule-solid": "Stronger borders, baselines",
  accent: "Focal / 1–2 max per diagram",
  "accent-tint": "Fill for accent-bordered boxes",
  link: "HTTP/API calls, external arrows",
};

/** Nom de profil accepté par la compétence : le fichier doit porter ce nom. */
export const diagramSlug = (host: string) =>
  host
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 64)
    .replace(/^-|-$/g, "");

export const renderDiagramProfile = (t: DesignTokens) => {
  const c = (k: string) => parseColor(t.colors[k]) ?? undefined;
  const host = new URL(t.source.url).hostname.replace(/^www\./, "");
  const slug = diagramSlug(host);
  const date = t.source.extractedAt.slice(0, 10);
  const saturated = Object.keys(t.colors).filter((k) => k.startsWith("accent-") && hsl(c(k)!).s >= 0.2);

  const canvas = c("canvas") ?? WHITE;
  const darkSite = contrast(WHITE, canvas) > contrast(BLACK, canvas);
  const paper = Math.min(canvas.r, canvas.g, canvas.b) >= 253 ? LIGHT : canvas;
  const legible = (keys: string[]) => keys.find((k) => c(k) && contrast(c(k)!, paper) >= AA);
  const inkKey = legible(["ink", "body", "inverse"]);
  const ink = inkKey ? c(inkKey)! : darkSite ? LIGHT : DARK;
  const body = c("body");
  const mutedKey = body && distance(body, ink) > 30 && contrast(body, paper) >= AA ? "body" : undefined;
  const accentKey = ["primary", "link", ...saturated].find((k) => c(k));
  const accent = accentKey ? c(accentKey)! : ink;
  const measuredLink = c("link");
  const linkKey = measuredLink && hsl(measuredLink).s >= 0.2 && distance(measuredLink, accent) > 30 ? "link" : undefined;
  const link = linkKey ? c(linkKey)! : LINK;

  const measured = buildSkin(
    paper,
    { ink, muted: mutedKey ? body! : mix(ink, paper, 0.75), accent, link, surface: c("surface"), hairline: c("hairline") },
    darkSite ? "0.10" : "0.08",
  );
  // Thème opposé : l'encre mesurée devient le fond si elle est assez tranchée.
  const opposite = darkSite ? (luminance(ink) > 0.8 && luminance(ink) < 0.98 ? ink : LIGHT) : ([c("inverse"), ink].find((x) => x && luminance(x) < 0.05) ?? DARK);
  const derived = buildSkin(opposite, { ink: paper, muted: mix(paper, opposite, 0.75), accent, link }, darkSite ? "0.08" : "0.10");
  const [light, dark] = darkSite ? [derived, measured] : [measured, derived];

  const display = googleFont(t.fonts.display);
  const text = googleFont(t.fonts.body);
  const title = display ?? "Instrument Serif";
  const label = text ?? "Geist";
  const measuredWeight = Object.values(t.typography)[0]?.fontWeight ?? 400;
  const weight = display ? Math.min(700, Math.max(400, Math.round(measuredWeight / 100) * 100)) : 400;
  const families = [
    ...[...new Set([display, text])].filter((f) => f && !["Geist", "Noto Serif"].includes(f)).map((f) => `${f!.replace(/ /g, "+")}:wght@400;500;600;700`),
    "Instrument+Serif:ital@0;1",
    "Geist:wght@400;500;600;700",
    "Geist+Mono:wght@400;500;600",
    "Noto+Serif:ital,wght@0,400;0,700;1,400",
    "Noto+Sans+KR:wght@400;500;600",
    "Noto+Serif+KR:wght@400",
    "Noto+Sans+TC:wght@400;500;600",
    "Noto+Serif+TC:wght@400",
  ];

  const skin = darkSite ? "dark" : "light";
  const receiptColor = (role: string, key: string | undefined) => {
    if (!key) return `> - \`${role}\`: no distinct value measured, derived.`;
    const [from, to] = [hex(c(key)!), measured.roles[role]!];
    const why = role === "paper" ? "pure white is avoided" : "adjusted to reach 4.5:1";
    return `> - \`${role}\`: measured \`${from}\` (\`${key}\` in DESIGN.md)${from === to ? ", unchanged" : `, ${why}: \`${to}\``}.`;
  };
  const receiptFont = (role: string, family: string | null, match: string | undefined, fallback: string) => {
    // Nom venu du site analysé : réduit à des caractères sans effet en Markdown.
    const seen = family?.replace(/[^\p{L}\p{N} _.-]/gu, "").slice(0, 60);
    if (match) return `> - ${role} font: ${match}, exact.`;
    return `> - ${role} font: fallback ${fallback} (${seen ? `${seen} is not in this tool's Google Fonts list` : "none measured"}).`;
  };
  const ratio = (s: typeof light, k: string) => `\`${k}\` ${(Math.floor(contrast(hexToRgba(s.roles[k]!), s.paper) * 100) / 100).toFixed(2)}:1`;
  const ratios = (s: typeof light) => `${["ink", "muted", "soft", "accent", "link"].map((k) => ratio(s, k)).join(", ")} on \`${s.roles.paper}\``;

  const slots: Record<string, string> = {
    intro: `This is the skin of ${host}, measured by Kreate on ${date}. The ${skin} skin comes from the site; the ${darkSite ? "light" : "dark"} skin is computed from it. Check both before publishing a diagram.`,
    roles: Object.keys(PURPOSE)
      .map((r) => `| \`${r}\` | ${PURPOSE[r]} | \`${light.roles[r]}\` | \`${dark.roles[r]}\` |`)
      .join("\n"),
    receipt: [
      "> **Brand palette source:** what was measured, and what was changed.",
      ">",
      receiptColor("paper", "canvas"),
      receiptColor("ink", inkKey),
      receiptColor("muted", mutedKey),
      receiptColor("accent", accentKey),
      receiptColor("link", linkKey),
      receiptFont("Title", t.fonts.display, display, title),
      receiptFont("Label", t.fonts.body, text, label),
    ].join("\n"),
    ratios: `- **Current values:** light ${ratios(light)}; dark ${ratios(dark)}.`,
    inversion: `Any \`${rgba(light.ink, " X")}\` in light becomes \`${rgba(dark.ink, " X")}\` in dark. Same opacities, RGB flipped.`,
    series: light.series.map((s, i) => `| \`series-${i + 1}\` | \`${s}\` | \`${dark.series[i]}\` | Non-focal series |`).join("\n"),
    title: `| \`title\` | ${title} | 1.75rem | ${weight} | Page H1 |`,
    node: `| \`node-name\` | ${label} | 12px | 600 | Human-readable labels |`,
    callout: `| \`callout\` | ${title} *italic* | 14px | 400 | Editorial asides only |`,
    fontlink: `<link href="https://fonts.googleapis.com/css2?family=${families.join("&family=")}&display=swap" rel="stylesheet">`,
  };
  const guide = DIAGRAM_TEMPLATE.replace(/\{\{([a-z]+)\}\}/g, (_, k: string) => slots[k]!);

  // La compétence interdit « -- » dans cet en-tête (fin de commentaire HTML), d'où le cas des domaines xn--.
  const safe = host.replace(/-{2,}/g, "-");
  return `<!-- diagram-design-profile
name: ${safe}
slug: ${slug}
source-url: ${safe === host ? `${new URL(t.source.url).origin}/` : "none"}
created: ${date}
updated: ${date}
notes: Measured by Kreate (https://kreate.kayzen-lyon.com)
-->
${guide}`;
};
