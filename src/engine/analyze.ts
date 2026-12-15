/**
 * Mesures brutes → jetons de design. Code déterministe : la même capture
 * donne toujours le même fichier.
 */
import { composite, contrast, distance, hsl, parseColor, toHex, type Rgba } from "./color";
import { buildMotion } from "./motion";
import type { ContrastCheck, DesignTokens, RawCapture, RawNode, TypeToken } from "./types";

export const ENGINE_VERSION = "kayzen-kreate/0.2";

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };
const px = (v: string) => parseFloat(v) || 0;
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/* ---------- Couleurs ---------- */

type Bucket = { rgb: Rgba; hex: string; text: number; bg: number; border: number };

/** Couleur opaque telle qu'on la voit : une teinte translucide est posée sur son fond. */
const solid = (value: string, backdrop: string): Rgba | null => {
  const c = parseColor(value);
  if (!c || c.a < 0.05) return null;
  if (c.a >= 0.98) return { ...c, a: 1 };
  return composite(c, parseColor(backdrop) ?? WHITE);
};

const bucketColors = (capture: RawCapture) => {
  const buckets: Bucket[] = [];
  const add = (rgb: Rgba, use: "text" | "bg" | "border", weight: number) => {
    let b = buckets.find((x) => distance(x.rgb, rgb) < 12);
    if (!b) {
      b = { rgb, hex: toHex(rgb), text: 0, bg: 0, border: 0 };
      buckets.push(b);
    }
    b[use] += weight;
  };
  for (const u of capture.colors) {
    const rgb = solid(u.color, u.backdrop);
    if (rgb) add(rgb, u.use, u.weight);
  }
  const total = (b: Bucket) => b.text * 4 + b.bg + b.border;
  return buckets.sort((a, b) => total(b) - total(a));
};

const nodeColor = (n: RawNode, prop: "color" | "backgroundColor" | "borderColor") =>
  solid(n.s[prop], prop === "color" ? (solid(n.s.backgroundColor, n.backdrop) ? n.s.backgroundColor : n.backdrop) : n.backdrop);

/** La couleur la plus « pesante » parmi des nœuds. */
const dominant = (nodes: RawNode[], pick: (n: RawNode) => Rgba | null, weigh: (n: RawNode) => number = () => 1) => {
  const tally: { rgb: Rgba; w: number }[] = [];
  for (const n of nodes) {
    const rgb = pick(n);
    if (!rgb) continue;
    const t = tally.find((x) => distance(x.rgb, rgb) < 12);
    if (t) t.w += weigh(n);
    else tally.push({ rgb, w: weigh(n) });
  }
  tally.sort((a, b) => b.w - a.w);
  return tally[0]?.rgb ?? null;
};

const isNeutral = (c: Rgba) => hsl(c).s < 0.15 || hsl(c).l < 0.08 || hsl(c).l > 0.95;

type Palette = { colors: Record<string, string>; notes: Record<string, string>; rgb: Record<string, Rgba> };

const buildPalette = (capture: RawCapture, nodes: RawNode[]): Palette => {
  const rgb: Record<string, Rgba> = {};
  const notes: Record<string, string> = {};
  const set = (key: string, c: Rgba | null, note: string) => {
    if (!c) return;
    rgb[key] = c;
    notes[key] = note;
  };
  const of = (kinds: string[]) => nodes.filter((n) => kinds.includes(n.kind));
  const buckets = bucketColors(capture);

  const canvas = parseColor(capture.canvas) ?? WHITE;
  const buttons = of(["button"]);
  const primaryButton = buttons
    .map((n) => ({ n, bg: nodeColor(n, "backgroundColor") }))
    .filter((x) => x.bg && hsl(x.bg).s >= 0.2 && distance(x.bg, canvas) > 40);
  const primaryRgb =
    dominant(primaryButton.map((x) => x.n), (n) => nodeColor(n, "backgroundColor"), (n) => n.s.width * n.s.height) ??
    buckets.find((b) => !isNeutral(b.rgb) && b.bg + b.text > 0)?.rgb ??
    null;

  set("primary", primaryRgb, "Main call-to-action and brand accent, measured on filled buttons.");
  if (primaryRgb) {
    const host = primaryButton.find((x) => x.bg && distance(x.bg, primaryRgb) < 12)?.n;
    set("on-primary", host ? nodeColor(host, "color") : null, "Text and icons placed on the primary colour.");
  }
  set("canvas", canvas, "Default page background.");
  set("ink", dominant(of(["h1", "h2", "h3"]), (n) => nodeColor(n, "color"), (n) => n.text.length), "Headings and highest-emphasis text.");
  set("body", dominant(of(["body"]), (n) => nodeColor(n, "color"), (n) => n.text.length), "Running text and supporting copy.");
  const link = dominant(
    of(["link"]).filter((n) => n.tag === "a"),
    (n) => nodeColor(n, "color"),
    (n) => n.text.length,
  );
  if (link && (!rgb.body || distance(link, rgb.body) > 12) && (!rgb.ink || distance(link, rgb.ink) > 12)) {
    set("link", link, "Inline links.");
  }
  const surface = buckets.find((b) => b.bg > 0 && distance(b.rgb, canvas) > 4 && Math.abs(hsl(b.rgb).l - hsl(canvas).l) < 0.1);
  set("surface", surface?.rgb ?? null, "Cards, panels and alternating sections, one step off the canvas.");
  const hairline = buckets.filter((b) => b.border > 0).sort((a, b) => b.border - a.border)[0];
  set("hairline", hairline?.rgb ?? null, "1px borders and dividers.");
  const inverse = buckets.find((b) => b.bg > 0 && contrast(b.rgb, canvas) >= 7);
  set("inverse", inverse?.rgb ?? null, "Large high-contrast bands (hero, stats, footer).");

  const taken = () => Object.values(rgb);
  let i = 1;
  for (const b of buckets) {
    if (i > 4) break;
    if (taken().some((c) => distance(c, b.rgb) < 30)) continue;
    if (b.text * 4 + b.bg + b.border < 1) continue;
    set(`accent-${i}`, b.rgb, b.bg >= b.text * 4 ? "Secondary background or decorative layer." : "Secondary text or decorative accent.");
    i += 1;
  }

  const colors: Record<string, string> = {};
  for (const [k, v] of Object.entries(rgb)) colors[k] = toHex(v);
  return { colors, notes, rgb };
};

/* ---------- Typographie ---------- */

const firstFamily = (f: string) => f.split(",")[0]!.replace(/["']/g, "").trim();

const typeOf = (n: RawNode): TypeToken => {
  const size = px(n.s.fontSize);
  const lh = n.s.lineHeight === "normal" ? 1.2 : round(px(n.s.lineHeight) / (size || 16));
  const ls = n.s.letterSpacing === "normal" ? 0 : round(px(n.s.letterSpacing));
  const t: TypeToken = {
    fontFamily: firstFamily(n.s.fontFamily),
    fontSize: `${round(size, 1)}px`,
    fontWeight: parseInt(n.s.fontWeight, 10) || 400,
    lineHeight: lh,
    letterSpacing: `${ls}px`,
  };
  if (n.s.textTransform && n.s.textTransform !== "none") t.textTransform = n.s.textTransform;
  return t;
};

const typeKey = (t: TypeToken) => `${t.fontFamily}|${t.fontSize}|${t.fontWeight}|${t.textTransform ?? ""}`;

const groupTypes = (nodes: RawNode[]) => {
  const map = new Map<string, { t: TypeToken; count: number }>();
  for (const n of nodes) {
    const t = typeOf(n);
    const k = typeKey(t);
    const hit = map.get(k);
    if (hit) hit.count += 1;
    else map.set(k, { t, count: 1 });
  }
  return [...map.values()];
};

const buildTypography = (nodes: RawNode[]) => {
  const out: Record<string, TypeToken> = {};
  const headings = groupTypes(nodes.filter((n) => /^h[1-6]$/.test(n.kind)))
    .sort((a, b) => px(b.t.fontSize) - px(a.t.fontSize))
    // Les tailles fluides (clamp) donnent des quasi-doublons : on garde le premier à 4 % près.
    .filter((h, i, all) => !all.slice(0, i).some((o) => o.t.fontFamily === h.t.fontFamily && o.t.fontWeight === h.t.fontWeight && px(o.t.fontSize) / px(h.t.fontSize) < 1.04))
    .slice(0, 8);
  const display = ["display-xl", "display-lg", "display-md"];
  const heading = ["heading-xl", "heading-lg", "heading-md", "heading-sm", "heading-xs"];
  for (const h of headings) {
    const size = px(h.t.fontSize);
    const pool = size >= 40 && display.length ? display : heading.length ? heading : display;
    const name = pool.shift();
    if (name) out[name] = h.t;
  }
  const body = groupTypes(nodes.filter((n) => n.kind === "body"))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .sort((a, b) => px(b.t.fontSize) - px(a.t.fontSize));
  const bodyNames = body.length === 1 ? ["body-md"] : body.length === 2 ? ["body-lg", "body-md"] : ["body-lg", "body-md", "body-sm"];
  body.forEach((b, i) => (out[bodyNames[i]!] = b.t));
  const pickTop = (kind: string) => groupTypes(nodes.filter((n) => n.kind === kind)).sort((a, b) => b.count - a.count)[0]?.t;
  const button = pickTop("button");
  if (button) out.button = button;
  const small = groupTypes(nodes.filter((n) => n.kind === "small" || n.kind === "badge")).sort((a, b) => b.count - a.count);
  const upper = small.find((s) => s.t.textTransform === "uppercase");
  const caption = small.find((s) => s.t.textTransform !== "uppercase");
  if (caption) out.caption = caption.t;
  if (upper) out["label-uppercase"] = upper.t;
  return out;
};

const buildFonts = (typography: Record<string, TypeToken>, loaded: string[]) => {
  const headingKeys = Object.keys(typography).filter((k) => k.startsWith("display") || k.startsWith("heading"));
  const bodyKeys = Object.keys(typography).filter((k) => k.startsWith("body"));
  const most = (keys: string[]) => {
    const c = new Map<string, number>();
    keys.forEach((k) => c.set(typography[k]!.fontFamily, (c.get(typography[k]!.fontFamily) ?? 0) + 1));
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  };
  return { display: most(headingKeys), body: most(bodyKeys), loaded };
};

/* ---------- Formes, espacements, ombres ---------- */

const NAMES = ["xs", "sm", "md", "lg", "xl", "2xl"];

const buildRounded = (nodes: RawNode[]) => {
  const values = new Map<number, number>();
  let full = false;
  for (const n of nodes) {
    const r = px(n.s.borderRadius);
    if (r <= 0) continue;
    if (r >= 500 || (n.s.height > 0 && r >= n.s.height / 2 - 0.5 && n.kind !== "card")) {
      full = true;
      continue;
    }
    const k = Math.round(r);
    values.set(k, (values.get(k) ?? 0) + 1);
  }
  const kept = [...values.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, NAMES.length)
    .map(([v]) => v)
    .sort((a, b) => a - b);
  const out: Record<string, string> = { none: "0px" };
  kept.forEach((v, i) => (out[NAMES[i]!] = `${v}px`));
  if (full) out.full = "9999px";
  return out;
};

const SPACE_NAMES = ["xxs", "xs", "sm", "md", "lg", "xl", "xxl", "xxxl", "section", "band"];

const buildSpacing = (samples: number[]) => {
  const freq = new Map<number, number>();
  samples.forEach((v) => freq.set(v, (freq.get(v) ?? 0) + 1));
  const kept = [...freq.entries()]
    .filter(([v, c]) => c >= 3 && v >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, SPACE_NAMES.length)
    .map(([v]) => v)
    .sort((a, b) => a - b);
  const out: Record<string, string> = {};
  kept.forEach((v, i) => (out[SPACE_NAMES[i]!] = `${v}px`));
  const on = (b: number) => samples.filter((v) => v % b === 0).length / Math.max(1, samples.length);
  const base = on(8) >= 0.6 ? 8 : on(4) >= 0.6 ? 4 : 2;
  return { spacing: out, base };
};

const blurOf = (shadow: string) => {
  const nums = shadow.replace(/rgba?\([^)]*\)|oklch\([^)]*\)|color\([^)]*\)/g, "").match(/-?[\d.]+px/g) ?? [];
  return px(nums[2] ?? "0");
};

const buildShadows = (nodes: RawNode[]) => {
  const freq = new Map<string, number>();
  for (const n of nodes) {
    const s = n.s.boxShadow;
    if (!s || s === "none") continue;
    freq.set(s, (freq.get(s) ?? 0) + 1);
  }
  const kept = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([s]) => s)
    .sort((a, b) => blurOf(a) - blurOf(b));
  const names = ["sm", "md", "lg", "xl"];
  return Object.fromEntries(kept.map((s, i) => [names[i]!, s]));
};

/* ---------- Composants ---------- */

const refColor = (rgb: Rgba | null, palette: Palette) => {
  if (!rgb) return undefined;
  const hit = Object.entries(palette.rgb).find(([, c]) => distance(c, rgb) < 12);
  return hit ? `{colors.${hit[0]}}` : toHex(rgb);
};

const refType = (n: RawNode, typography: Record<string, TypeToken>) => {
  const k = typeKey(typeOf(n));
  const hit = Object.entries(typography).find(([, t]) => typeKey(t) === k);
  return hit ? `{typography.${hit[0]}}` : undefined;
};

const refRadius = (n: RawNode, rounded: Record<string, string>) => {
  const r = px(n.s.borderRadius);
  if (r >= 500 || (r > 0 && r >= n.s.height / 2 - 0.5 && n.kind !== "card")) return rounded.full ? "{rounded.full}" : "9999px";
  const hit = Object.entries(rounded).find(([, v]) => px(v) === Math.round(r));
  return hit ? `{rounded.${hit[0]}}` : `${Math.round(r)}px`;
};

const styleKey = (n: RawNode) => `${n.s.backgroundColor}|${n.s.color}|${n.s.borderRadius}|${n.s.borderWidth}`;

const mostCommon = (nodes: RawNode[]) => {
  const c = new Map<string, { n: RawNode; count: number }>();
  for (const n of nodes) {
    const k = styleKey(n);
    const hit = c.get(k);
    if (hit) hit.count += 1;
    else c.set(k, { n, count: 1 });
  }
  return [...c.values()].sort((a, b) => b.count - a.count).map((x) => x.n);
};

const describe = (n: RawNode, palette: Palette, typography: Record<string, TypeToken>, rounded: Record<string, string>, shadows: Record<string, string>) => {
  const out: Record<string, string> = {};
  const bg = nodeColor(n, "backgroundColor");
  const fg = nodeColor(n, "color");
  const typo = refType(n, typography);
  if (typo) out.typography = typo;
  const fgRef = refColor(fg, palette);
  if (fgRef) out.textColor = fgRef;
  const bgRef = parseColor(n.s.backgroundColor)?.a ? refColor(bg, palette) : undefined;
  if (bgRef) out.backgroundColor = bgRef;
  if (n.s.borderStyle !== "none" && px(n.s.borderWidth) > 0 && (parseColor(n.s.borderColor)?.a ?? 0) > 0) {
    out.border = `${px(n.s.borderWidth)}px ${n.s.borderStyle} ${refColor(nodeColor(n, "borderColor"), palette)}`;
  }
  out.rounded = refRadius(n, rounded);
  if (n.s.boxShadow && n.s.boxShadow !== "none") {
    const hit = Object.entries(shadows).find(([, s]) => s === n.s.boxShadow);
    out.boxShadow = hit ? `{shadows.${hit[0]}}` : n.s.boxShadow;
  }
  if (n.kind !== "header" && n.kind !== "footer") out.padding = n.s.padding;
  if (["button", "input", "header", "badge"].includes(n.kind)) out.height = `${n.s.height}px`;
  return out;
};

const buildComponents = (nodes: RawNode[], palette: Palette, typography: Record<string, TypeToken>, rounded: Record<string, string>, shadows: Record<string, string>) => {
  const out: Record<string, Record<string, string>> = {};
  const d = (n: RawNode) => describe(n, palette, typography, rounded, shadows);
  const buttons = mostCommon(nodes.filter((n) => n.kind === "button"));
  const primary = palette.rgb.primary;
  const isPrimary = (n: RawNode) => {
    const bg = nodeColor(n, "backgroundColor");
    return !!(bg && primary && distance(bg, primary) < 12);
  };
  const p = buttons.find(isPrimary);
  if (p) out["button-primary"] = d(p);
  const secondary = buttons.filter((n) => !isPrimary(n));
  if (secondary[0]) out["button-secondary"] = d(secondary[0]);
  if (secondary[1]) out["button-tertiary"] = d(secondary[1]);
  const first = (kind: string) => mostCommon(nodes.filter((n) => n.kind === kind))[0];
  for (const [kind, name] of [
    ["card", "card"],
    ["input", "input"],
    ["badge", "badge"],
    ["header", "navigation"],
    ["footer", "footer"],
  ] as const) {
    const n = first(kind);
    if (n) out[name] = d(n);
  }
  const link = mostCommon(nodes.filter((n) => n.kind === "link"))[0];
  if (link) {
    const l = d(link);
    out.link = { textColor: l.textColor ?? "", textDecoration: link.s.textDecorationLine || "none" };
  }
  return out;
};

/* ---------- Accessibilité ---------- */

const buildContrast = (palette: Palette): ContrastCheck[] => {
  const pairs: [string, string, string][] = [
    ["Headings on canvas", "ink", "canvas"],
    ["Body text on canvas", "body", "canvas"],
    ["Text on primary", "on-primary", "primary"],
    ["Links on canvas", "link", "canvas"],
    ["Primary as text on canvas", "primary", "canvas"],
    ["Body text on surface", "body", "surface"],
  ];
  return pairs
    .filter(([, f, b]) => palette.rgb[f] && palette.rgb[b])
    .map(([label, f, b]) => {
      const ratio = round(contrast(palette.rgb[f]!, palette.rgb[b]!));
      return { label, fg: f, bg: b, ratio, aa: ratio >= 4.5, aaLarge: ratio >= 3, aaa: ratio >= 7 };
    });
};

/* ---------- Assemblage ---------- */

const siteName = (capture: RawCapture) => {
  const host = new URL(capture.url).hostname.replace(/^www\./, "");
  return host;
};

export const analyze = (capture: RawCapture, now = new Date()): DesignTokens => {
  const nodes = capture.nodes;
  const palette = buildPalette(capture, nodes);
  const typography = buildTypography(nodes);
  const rounded = buildRounded(nodes);
  const { spacing, base } = buildSpacing(capture.spacing);
  const shadows = buildShadows(nodes);
  const components = buildComponents(nodes, palette, typography, rounded, shadows);
  const contrastChecks = buildContrast(palette);
  const motion = capture.motion ? buildMotion(capture.motion) : undefined;

  const gaps: string[] = [];
  if (!palette.colors.primary) gaps.push("No saturated call-to-action colour was found; `primary` is missing.");
  if (!components["button-primary"]) gaps.push("No filled primary button was detected on the analysed page.");
  if (!Object.keys(typography).some((k) => k.startsWith("body"))) gaps.push("No paragraph text was measured; body styles are missing.");
  if (capture.mediaWidths.length === 0) gaps.push("Media queries were unreadable (cross-origin stylesheets); breakpoints come from viewport sampling only.");
  if (contrastChecks.some((c) => !c.aa && c.fg !== "primary")) gaps.push("Some text pairs fail WCAG AA (4.5:1); see the Accessibility section.");
  if (motion) {
    gaps.push("Hover, active and focus states come from the CSS rules that declare them, not from rendered states; disabled and error states are not measured.");
    gaps.push("Motion is read at rest: transitions declared only inside a hover rule, or animations started later by scripts, may be missing.");
    if (motion.review.some((f) => f.level === "warn")) gaps.push("The motion review raised warnings; see the Motion section.");
  } else {
    gaps.push("Hover, focus, disabled and error states are not measured: only the resting state of each element is read.");
  }
  gaps.push("Single page analysed: other templates of the site may use additional styles.");

  return {
    name: siteName(capture),
    description: capture.description || capture.title,
    source: {
      url: capture.url,
      title: capture.title,
      extractedAt: now.toISOString().slice(0, 10),
      pagesAnalyzed: 1,
      engine: ENGINE_VERSION,
    },
    colors: palette.colors,
    colorNotes: palette.notes,
    typography,
    fonts: buildFonts(typography, capture.fonts),
    rounded,
    spacing,
    spacingBase: base,
    shadows,
    components,
    breakpoints: capture.responsive,
    mediaWidths: capture.mediaWidths,
    rootVars: capture.rootVars,
    contrast: contrastChecks,
    motion,
    gaps,
  };
};
