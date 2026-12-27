/**
 * Mesures brutes → jetons de design. Code déterministe : la même capture
 * donne toujours le même fichier.
 */
import { BLACK, composite, contrast, distance, hexToRgba, hsl, luminance, mix, parseColor, readable, toHex, WHITE, type Rgba } from "./color";
import { buildMotion } from "./motion";
import type { ContrastCheck, DesignTokens, LetterCase, NodeStates, RawCapture, RawNode, StateName, TypeToken, Voice } from "./types";

export const ENGINE_VERSION = "kayzen-kreate/0.3";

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
  const buttons = of(["button"]).filter((n) => n.zone !== "overlay");
  const primaryButton = buttons
    .map((n) => ({ n, bg: nodeColor(n, "backgroundColor") }))
    .filter((x) => x.bg && hsl(x.bg).s >= 0.2 && distance(x.bg, canvas) > 40);
  // Beaucoup de sites ont un bouton principal noir ou blanc : on le préfère à une couleur vive vue ailleurs.
  const neutralButton = buttons.filter((n) => {
    const bg = nodeColor(n, "backgroundColor");
    return n.text.length > 1 && n.s.height >= 32 && bg && contrast(bg, canvas) >= 7;
  });
  const primaryRgb =
    dominant(primaryButton.map((x) => x.n), (n) => nodeColor(n, "backgroundColor"), (n) => n.s.width * n.s.height) ??
    dominant(neutralButton, (n) => nodeColor(n, "backgroundColor")) ??
    buckets.find((b) => !isNeutral(b.rgb) && b.bg + b.text > 0)?.rgb ??
    null;

  set("primary", primaryRgb, "Main call-to-action and brand accent, measured on filled buttons.");
  if (primaryRgb) {
    const host = [...primaryButton.map((x) => x.n), ...neutralButton].find((n) => distance(nodeColor(n, "backgroundColor")!, primaryRgb) < 12);
    if (!host) notes.primary = "Most visible saturated colour. No filled button uses it, so treat it as an accent.";
    set("on-primary", host ? nodeColor(host, "color") : null, "Text and icons placed on the primary colour.");
  }
  set("canvas", canvas, "Default page background.");
  set("ink", dominant(of(["h1", "h2", "h3"]), (n) => nodeColor(n, "color"), (n) => n.text.length * px(n.s.fontSize)), "Headings and highest-emphasis text.");
  set("body", dominant(of(["body"]), (n) => nodeColor(n, "color"), (n) => n.text.length), "Running text and supporting copy.");
  const link = dominant(
    // Les liens du menu et du pied de page suivent la couleur de leur bande, pas celle du texte courant.
    of(["link"]).filter((n) => n.tag === "a" && (n.zone ?? "main") === "main"),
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

  if (inverse) {
    const onInverse = capture.colors.filter((u) => u.use === "text" && distance(parseColor(u.backdrop) ?? WHITE, inverse.rgb) < 12);
    const tally = new Map<string, number>();
    for (const u of onInverse) {
      const c = solid(u.color, u.backdrop);
      if (c) tally.set(toHex(c), (tally.get(toHex(c)) ?? 0) + u.weight);
    }
    const top = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
    set("on-inverse", top ? hexToRgba(top[0]) : null, "Most common text colour on the inverse bands.");
  }

  const taken = () => Object.values(rgb);
  let i = 1;
  for (const b of buckets) {
    if (i > 4) break;
    if (taken().some((c) => distance(c, b.rgb) < 30)) continue;
    if (b.text * 4 + b.bg + b.border < 1) continue;
    set(`accent-${i}`, b.rgb, b.bg >= b.text * 4 ? "Secondary background or decorative layer." : "Secondary text or decorative accent.");
    i += 1;
  }
  for (const s of capture.statusColors ?? []) {
    set(s.role, solid(s.color, capture.canvas), `Status colour declared by the site in \`${s.variable}\`.`);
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

/** Clé typographique d'un élément, gardée en mémoire : chaque élément est relu pour chaque jeton. */
const keyCache = new WeakMap<RawNode, string>();
const nodeTypeKey = (n: RawNode) => {
  let k = keyCache.get(n);
  if (k === undefined) keyCache.set(n, (k = typeKey(typeOf(n))));
  return k;
};

const groupTypes = (nodes: RawNode[]) => {
  const map = new Map<string, { t: TypeToken; count: number }>();
  for (const n of nodes) {
    const k = nodeTypeKey(n);
    const hit = map.get(k);
    if (hit) hit.count += 1;
    else map.set(k, { t: typeOf(n), count: 1 });
  }
  return [...map.values()];
};

const buildTypography = (nodes: RawNode[]) => {
  const out: Record<string, TypeToken> = {};
  const headings = groupTypes(nodes.filter((n) => /^h[1-6]$/.test(n.kind)))
    .sort((a, b) => px(b.t.fontSize) - px(a.t.fontSize))
    // Les tailles fluides (clamp) donnent des quasi-doublons : on garde le premier à 4 % près.
    .filter((h, i, all) => !all.slice(0, i).some((o) => o.t.fontFamily === h.t.fontFamily && o.t.fontWeight === h.t.fontWeight && px(o.t.fontSize) / px(h.t.fontSize) < 1.04))
    .slice(0, 10);
  const large = headings.filter((h) => px(h.t.fontSize) >= 40).length;
  const display = large > 3 ? ["display-2xl", "display-xl", "display-lg", "display-md", "display-sm"] : ["display-xl", "display-lg", "display-md"];
  const heading = [...(headings.length - large > 5 ? ["heading-2xl"] : []), "heading-xl", "heading-lg", "heading-md", "heading-sm", "heading-xs"];
  for (const h of headings) {
    const size = px(h.t.fontSize);
    const pool = size >= 40 && display.length ? display : heading;
    const name = pool.shift();
    if (name) out[name] = h.t;
  }
  const ranked = (keep: (n: RawNode) => boolean) => groupTypes(nodes.filter(keep)).sort((a, b) => b.count - a.count);
  const bySize = (a: { t: TypeToken }, b: { t: TypeToken }) => px(b.t.fontSize) - px(a.t.fontSize);
  const allBody = ranked((n) => n.kind === "body");
  const regular = allBody.filter((b) => b.t.fontWeight < 600);
  // Un site qui compose tout son texte en gras garde ses styles sous les noms habituels.
  const body = (regular.length ? regular : allBody)
    .filter((b, i, all) => all.findIndex((o) => o.t.fontSize === b.t.fontSize) === i)
    .slice(0, 4)
    .sort(bySize);
  const bodyNames = [["body-md"], ["body-lg", "body-md"], ["body-lg", "body-md", "body-sm"], ["body-xl", "body-lg", "body-md", "body-sm"]][body.length - 1] ?? [];
  body.forEach((b, i) => (out[bodyNames[i]!] = b.t));
  if (regular.length) {
    for (const strong of allBody.filter((b) => b.t.fontWeight >= 600).slice(0, 2)) {
      const twin = bodyNames.find((n) => out[n]!.fontSize === strong.t.fontSize);
      if (twin) out[`${twin}-strong`] ??= strong.t;
    }
  }
  const pickTop = (kind: string) => ranked((n) => n.kind === kind)[0]?.t;
  const buttons = ranked((n) => n.kind === "button" && n.text.length > 0);
  const button = buttons[0]?.t;
  if (button) {
    out.button = button;
    for (const b of buttons.slice(1)) out[px(b.t.fontSize) < px(button.fontSize) ? "button-sm" : px(b.t.fontSize) > px(button.fontSize) ? "button-lg" : "button"] ??= b.t;
  }
  const navLink = ranked((n) => n.kind === "link" && n.zone === "header")[0]?.t;
  if (navLink) out["nav-link"] = navLink;
  for (const kind of ["label", "input", "code"]) {
    const t = pickTop(kind);
    if (t) out[kind] = t;
  }
  const figure = ranked((n) => n.kind === "text" && px(n.s.fontSize) >= 24 && /\d/.test(n.text))[0]?.t;
  if (figure && !Object.values(out).some((t) => typeKey(t) === typeKey(figure))) out.figure = figure;
  const small = groupTypes(nodes.filter((n) => n.kind === "small" || n.kind === "badge")).sort((a, b) => b.count - a.count);
  const upper = small.find((s) => s.t.textTransform === "uppercase");
  const caption = small.find((s) => s.t.textTransform !== "uppercase");
  if (caption) out.caption = caption.t;
  if (caption) {
    const strong = small.find((s) => s.t.textTransform !== "uppercase" && s.t.fontSize === caption.t.fontSize && s.t.fontWeight - caption.t.fontWeight >= 200);
    if (strong) out["caption-strong"] = strong.t;
  }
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

const SPACE_NAMES = ["xxs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl"];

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

/** Retire les couches invisibles que Tailwind ajoute à chaque ombre. */
export const cleanShadow = (shadow: string) =>
  shadow
    .split(/,(?![^(]*\))/)
    .map((l) => l.trim())
    .filter((l) => {
      const color = l.match(/^(?:rgba?|oklch|oklab|color)\([^)]*\)/)?.[0];
      const sizes = l.slice(color?.length ?? 0).match(/-?[\d.]+px/g) ?? [];
      return (parseColor(color)?.a ?? 1) > 0 && sizes.some((v) => px(v) !== 0);
    })
    .join(", ");

const blurOf = (shadow: string) => {
  const nums = shadow.replace(/rgba?\([^)]*\)|oklch\([^)]*\)|color\([^)]*\)/g, "").match(/-?[\d.]+px/g) ?? [];
  return px(nums[2] ?? "0");
};

const buildShadows = (nodes: RawNode[]) => {
  const freq = new Map<string, number>();
  for (const n of nodes) {
    const s = cleanShadow(n.s.boxShadow);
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

type ColorUseName = "text" | "bg" | "border";
/** Une même valeur porte souvent plusieurs rôles (blanc : fond et texte des boutons) : on cite celui qui convient. */
const ROLE_FIRST: Record<ColorUseName, string[]> = {
  text: ["ink", "body", "on-primary", "on-inverse", "primary"],
  bg: ["primary", "canvas", "surface", "inverse"],
  border: ["hairline", "primary"],
};

const refColor = (rgb: Rgba | null, palette: Palette, use: ColorUseName) => {
  if (!rgb) return undefined;
  const rank = (k: string) => (ROLE_FIRST[use].includes(k) ? ROLE_FIRST[use].indexOf(k) : 99);
  const hit = Object.entries(palette.rgb)
    .filter(([, c]) => distance(c, rgb) < 12)
    .sort(([a], [b]) => rank(a) - rank(b))[0];
  return hit ? `{colors.${hit[0]}}` : toHex(rgb);
};

const refType = (n: RawNode, typography: Record<string, TypeToken>) => {
  const k = nodeTypeKey(n);
  const hit = Object.entries(typography).find(([, t]) => typeKey(t) === k);
  return hit ? `{typography.${hit[0]}}` : undefined;
};

const refRadius = (n: RawNode, rounded: Record<string, string>) => {
  const r = px(n.s.borderRadius);
  if (r >= 500 || (r > 0 && r >= n.s.height / 2 - 0.5 && n.kind !== "card")) return rounded.full ? "{rounded.full}" : "9999px";
  const hit = Object.entries(rounded).find(([, v]) => px(v) === Math.round(r));
  return hit ? `{rounded.${hit[0]}}` : `${Math.round(r)}px`;
};

/** « 16px 24px 16px 24px » → « 16px 24px ». */
const shortPadding = (padding: string) => {
  const [t, r, b, l] = padding.split(" ") as [string, string, string, string];
  if (t !== b || r !== l) return r === l ? `${t} ${r} ${b}` : padding;
  return t === r ? t : `${t} ${r}`;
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
  else if (n.text) {
    const f = typeOf(n);
    out.font = `${f.fontFamily} ${f.fontSize}, ${f.fontWeight}`;
  }
  const fgRef = refColor(fg, palette, "text");
  if (fgRef) out.textColor = fgRef;
  const bgRef = parseColor(n.s.backgroundColor)?.a ? refColor(bg, palette, "bg") : undefined;
  if (bgRef) out.backgroundColor = bgRef;
  if (n.s.borderStyle !== "none" && px(n.s.borderWidth) > 0 && (parseColor(n.s.borderColor)?.a ?? 0) > 0) {
    out.border = `${px(n.s.borderWidth)}px ${n.s.borderStyle} ${refColor(nodeColor(n, "borderColor"), palette, "border")}`;
  }
  out.rounded = refRadius(n, rounded);
  const shadow = cleanShadow(n.s.boxShadow);
  if (shadow && shadow !== "none") {
    const hit = Object.entries(shadows).find(([, s]) => s === shadow);
    out.boxShadow = hit ? `{shadows.${hit[0]}}` : shadow;
  }
  if (n.kind !== "header" && n.kind !== "footer") out.padding = shortPadding(n.s.padding);
  if (["button", "input", "header", "badge"].includes(n.kind)) out.height = `${n.s.height}px`;
  return out;
};

const isIcon = (n: RawNode) => n.text.length <= 1 && Math.abs(n.s.width - n.s.height) <= 4 && n.s.width <= 72;

/** Élément représentatif de chaque composant, choisi parmi les styles les plus fréquents. */
const pickComponents = (allNodes: RawNode[], palette: Palette): Record<string, RawNode> => {
  const nodes = allNodes.filter((n) => n.zone !== "overlay");
  const out: Record<string, RawNode> = {};
  const put = (name: string, n: RawNode | undefined) => {
    if (n) out[name] = n;
  };
  const primary = palette.rgb.primary;
  const isPrimary = (n: RawNode) => {
    const bg = nodeColor(n, "backgroundColor");
    return !!(bg && primary && distance(bg, primary) < 12);
  };
  const buttons = nodes.filter((n) => n.kind === "button");
  const icons = buttons.filter(isIcon);
  const text = buttons.filter((n) => !isIcon(n));
  const main = mostCommon(text.filter(isPrimary))[0];
  put("button-primary", main);
  if (main) {
    const other = mostCommon(text.filter((n) => isPrimary(n) && Math.abs(n.s.height - main.s.height) >= 6))[0];
    if (other) put(other.s.height < main.s.height ? "button-primary-sm" : "button-primary-lg", other);
  }
  const others = text.filter((n) => !isPrimary(n));
  // Les petites pastilles cliquables (filtres, étiquettes) ne sont pas le bouton secondaire.
  const full = others.filter((n) => n.s.height >= 32);
  // Au-delà, c'est une ligne cliquable (question, réglage), pas un bouton.
  const pool = (full.length ? full : others).filter((n) => n.s.width <= 480);
  const boxed = pool.filter((n) => (parseColor(n.s.backgroundColor)?.a ?? 0) > 0.05 || (n.s.borderStyle !== "none" && px(n.s.borderWidth) > 0 && (parseColor(n.s.borderColor)?.a ?? 0) > 0));
  const secondary = mostCommon(boxed);
  put("button-secondary", secondary[0]);
  put("button-tertiary", secondary[1]);
  put("button-text", mostCommon(pool.filter((n) => !boxed.includes(n)))[0]);
  if (full.length) put("chip", mostCommon(others.filter((n) => n.s.height < 32))[0]);
  put("button-icon", mostCommon(icons)[0]);

  const of = (kind: string, zone?: string) => mostCommon(nodes.filter((n) => n.kind === kind && (!zone || (n.zone ?? "main") === zone)));
  const cards = of("card");
  put("card", cards[0]);
  put("card-alt", cards[1]);
  put("input", of("input")[0]);
  put("label", of("label")[0]);
  const badges = of("badge");
  put("badge", badges[0]);
  put("badge-alt", badges[1]);
  put("navigation", of("header")[0]);
  put("nav-link", of("link", "header")[0]);
  put("link", of("link", "main")[0] ?? of("link")[0]);
  put("footer", of("footer")[0]);
  put("footer-link", of("link", "footer")[0]);
  return out;
};

const TEXT_ONLY = ["link", "nav-link", "footer-link", "label"];

const buildComponents = (picked: Record<string, RawNode>, palette: Palette, typography: Record<string, TypeToken>, rounded: Record<string, string>, shadows: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(picked).map(([name, n]) => {
      const all = describe(n, palette, typography, rounded, shadows);
      if (!TEXT_ONLY.includes(name)) return [name, all];
      const slim: Record<string, string> = {};
      if (all.typography) slim.typography = all.typography;
      if (all.font) slim.font = all.font;
      if (all.textColor) slim.textColor = all.textColor;
      if (name !== "label") slim.textDecoration = n.s.textDecorationLine || "none";
      return [name, slim];
    }),
  );

const IDENTITY = /\b(?:translate[XYZ]?|rotate|skew[XY]?)\((?:0(?:px|deg|%)?(?:,\s*)?)+\)|\bscale(?:3d|[XYZ])?\((?:1(?:,\s*)?)+\)/g;

/** États de l'élément retenu, en jetons quand la valeur en est un. */
const buildStates = (n: RawNode, nodes: RawNode[], palette: Palette, shadows: Record<string, string>): NodeStates => {
  const source = n.states ?? nodes.find((o) => o.kind === n.kind && o.zone === n.zone && styleKey(o) === styleKey(n) && o.states)?.states ?? {};
  const out: NodeStates = {};
  for (const [state, props] of Object.entries(source) as [StateName, Record<string, string>][]) {
    const kept: Record<string, string> = {};
    for (const [prop, value] of Object.entries(props)) {
      if (/color$/.test(prop)) {
        const c = parseColor(value);
        kept[prop] = c && c.a < 0.05 ? "transparent" : (refColor(solid(value, n.backdrop), palette, prop === "color" ? "text" : prop === "background-color" ? "bg" : "border") ?? value);
      } else if (prop === "box-shadow") {
        const s = cleanShadow(value) || "none";
        const hit = Object.entries(shadows).find(([, v]) => v === s);
        kept[prop] = hit ? `{shadows.${hit[0]}}` : s;
      } else {
        const v = prop === "transform" ? value.replace(IDENTITY, "").replace(/\s+/g, " ").trim() : value;
        if (v) kept[prop] = v;
      }
    }
    if (Object.keys(kept).length) out[state] = kept;
  }
  return out;
};

const buildUse = (picked: Record<string, RawNode>, nodes: RawNode[]): DesignTokens["componentUse"] =>
  Object.fromEntries(
    Object.entries(picked).map(([name, n]) => {
      const same = nodes.filter((o) => o.kind === n.kind && styleKey(o) === styleKey(n) && (!/link/.test(name) || o.zone === n.zone) && (n.kind !== "button" || Math.abs(o.s.height - n.s.height) < 6));
      return [name, { count: same.length, pages: new Set(same.map((o) => o.page ?? 0)).size, width: n.s.width, height: n.s.height }];
    }),
  );

/* ---------- Usages, calques, thème opposé, ton ---------- */

const KIND_LABEL: Record<string, string> = { button: "buttons", card: "cards", input: "fields", badge: "badges", header: "navigation", footer: "footer", link: "links" };

const topKeys = (items: string[], max: number, min = 1) => {
  const freq = new Map<string, number>();
  items.forEach((i) => freq.set(i, (freq.get(i) ?? 0) + 1));
  return [...freq.entries()].filter(([, c]) => c >= min).sort((a, b) => b[1] - a[1]).slice(0, max);
};

const buildUsage = (capture: RawCapture, typography: Record<string, TypeToken>, spacing: Record<string, string>, rounded: Record<string, string>): DesignTokens["usage"] => {
  const boxes = capture.nodes.filter((n) => KIND_LABEL[n.kind] && n.kind !== "link");
  const seen = (keep: (n: RawNode) => boolean) => topKeys(boxes.filter(keep).map((n) => KIND_LABEL[n.kind]!), 4).map(([k]) => k);
  const spacingUse = Object.fromEntries(
    Object.entries(spacing).map(([k, v]) => {
      const where = seen((n) => n.s.padding.split(" ").some((p) => Math.round(px(p)) === px(v))).map((w) => `${w} padding`);
      if (capture.sections?.includes(px(v))) where.push("section padding");
      return [k, where];
    }),
  );
  const radii = new Map(boxes.map((n) => [n, refRadius(n, rounded)]));
  const roundedUse = Object.fromEntries(Object.keys(rounded).map((k) => [k, seen((n) => radii.get(n) === `{rounded.${k}}`)]));
  const typeUse = Object.fromEntries(
    Object.entries(typography).map(([k, t]) => [k, topKeys(capture.nodes.filter((n) => nodeTypeKey(n) === typeKey(t)).map((n) => (n.kind === "button" ? "button" : n.tag)), 3).map(([tag, c]) => `${tag} ×${c}`)]),
  );
  return { spacing: spacingUse, rounded: roundedUse, typography: typeUse };
};

const buildLayers = (capture: RawCapture): DesignTokens["zIndex"] => {
  const map = new Map<number, { z: number; el: string[]; position: string[] }>();
  for (const l of capture.layers ?? []) {
    const hit = map.get(l.z) ?? { z: l.z, el: [], position: [] };
    if (!hit.el.includes(l.el) && hit.el.length < 3) hit.el.push(l.el);
    if (!hit.position.includes(l.position)) hit.position.push(l.position);
    map.set(l.z, hit);
  }
  return [...map.values()].sort((a, b) => a.z - b.z).slice(-12);
};

const buildBorders = (nodes: RawNode[]) => {
  const widths = nodes.filter((n) => n.s.borderStyle !== "none" && px(n.s.borderWidth) > 0 && (parseColor(n.s.borderColor)?.a ?? 0) > 0).map((n) => String(round(px(n.s.borderWidth), 1)));
  const names = ["thin", "medium", "thick"];
  return Object.fromEntries(
    topKeys(widths, 3)
      .map(([w]) => Number(w))
      .sort((a, b) => a - b)
      .map((w, i) => [names[i]!, `${w}px`]),
  );
};

/** Le thème que le site ne montre pas : l'encre mesurée devient le fond, puis chaque texte est ramené à 4,5:1. */
const buildTheme = (palette: Palette): DesignTokens["theme"] => {
  const { canvas = WHITE, ink, body, primary, link, inverse } = palette.rgb;
  const dark = contrast(WHITE, canvas) > contrast(BLACK, canvas);
  const paper = dark ? mix(WHITE, canvas, 0.97) : ([inverse, ink].find((c) => c && luminance(c) < 0.05) ?? hexToRgba("#1C1B19"));
  const text = readable(dark ? mix(canvas, BLACK, 0.9) : mix(WHITE, paper, 0.94), paper, 7);
  const rgb: Record<string, Rgba> = {
    canvas: paper,
    surface: mix(text, paper, 0.06),
    hairline: mix(text, paper, 0.18),
    ink: text,
    body: readable(body ? mix(text, paper, 0.72) : text, paper),
  };
  if (primary) {
    rgb.primary = primary;
    const on = palette.rgb["on-primary"];
    if (on) rgb["on-primary"] = on;
    rgb.link = readable(link ?? primary, paper);
  }
  return {
    measured: dark ? "dark" : "light",
    derived: Object.fromEntries(Object.entries(rgb).map(([k, c]) => [k, toHex(c)])),
    contrast: buildContrast({ colors: {}, notes: {}, rgb }),
  };
};

const caseOf = (label: string, transform: string): LetterCase | null => {
  const letters = label.replace(/[^\p{L}]/gu, "");
  if (transform === "uppercase" || (letters.length > 3 && letters === letters.toUpperCase() && letters !== letters.toLowerCase())) return "uppercase";
  const words = label.split(/\s+/).filter((w) => w.replace(/[^\p{L}]/gu, "").length > 3);
  if (words.length < 2) return null;
  const capital = (w: string) => /^[^\p{L}]*\p{Lu}/u.test(w);
  return words.every(capital) ? "title case" : words.slice(1).filter(capital).length * 2 < words.length ? "sentence case" : "mixed";
};

const buildVoice = (capture: RawCapture): Voice => {
  const dominantCase = (list: RawNode[]): LetterCase | null => {
    const cases = list.map((n) => caseOf(n.text, n.s.textTransform)).filter((c) => c !== null);
    const [top] = topKeys(cases, 1);
    return top ? (top[1] >= cases.length * 0.6 ? (top[0] as LetterCase) : "mixed") : null;
  };
  const nodes = capture.nodes.filter((n) => n.zone !== "overlay");
  const headings = nodes.filter((n) => /^h[1-6]$/.test(n.kind));
  const buttons = nodes.filter((n) => n.kind === "button" && n.text.length > 1);
  const headingCase = dominantCase(headings);
  const buttonCase = dominantCase(buttons);
  // Texte venu du site analysé : réduit à des caractères sans effet en Markdown.
  const labels = topKeys(
    buttons.filter((n) => (n.zone ?? "main") === "main" && n.text.length <= 32).map((n) => n.text.replace(/[^\p{L}\p{N} '’.,!?&+-]/gu, "").trim()).filter((t) => t.length > 1),
    6,
  ).map(([t]) => t);
  const words = buttons.map((n) => n.text.split(/\s+/).length).sort((a, b) => a - b);
  return {
    lang: capture.lang.replace(/[^a-z-]/gi, "").slice(0, 12),
    headings: headingCase ? { case: headingCase } : null,
    buttons: buttons.length ? { case: buttonCase ?? "mixed", words: words[Math.floor(words.length / 2)]!, labels } : null,
  };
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
    ["Text on inverse bands", "on-inverse", "inverse"],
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
  const sectionPadding = topKeys((capture.sections ?? []).map(String), 5).map(([v, count]) => ({ px: Number(v), count }));
  if (sectionPadding[0]) spacing.section = `${sectionPadding[0].px}px`;
  const picked = pickComponents(nodes, palette);
  const components = buildComponents(picked, palette, typography, rounded, shadows);
  const componentStates = Object.fromEntries(
    Object.entries(picked)
      .map(([name, n]) => [name, buildStates(n, nodes, palette, shadows)] as const)
      .filter(([, s]) => Object.keys(s).length > 0),
  );
  const pages = capture.pages ?? [capture.url];
  const contrastChecks = buildContrast(palette);
  const motion = capture.motion ? buildMotion(capture.motion) : undefined;

  const gaps: string[] = [];
  if (!palette.colors.primary) gaps.push("No saturated call-to-action colour was found; `primary` is missing.");
  if (!components["button-primary"]) gaps.push("No filled primary button was detected on the analysed page.");
  if (!Object.keys(typography).some((k) => k.startsWith("body"))) gaps.push("No paragraph text was measured; body styles are missing.");
  if (capture.mediaWidths.length === 0) gaps.push("Media queries were unreadable (cross-origin stylesheets); breakpoints come from viewport sampling only.");
  if (contrastChecks.some((c) => !c.aa && c.fg !== "primary")) gaps.push("Some text pairs fail WCAG AA (4.5:1); see the Accessibility section.");
  if (motion) {
    gaps.push("Hover, active and focus states come from the CSS rules that target each element, not from rendered states: a more specific rule may win. Disabled, error and placeholder styles are not measured.");
    gaps.push("Motion is read at rest: transitions declared only inside a hover rule, or animations started later by scripts, may be missing.");
    if (motion.review.some((f) => f.level === "warn")) gaps.push("The motion review raised warnings; see the Motion section.");
  } else {
    gaps.push("Hover, focus, disabled and error states are not measured: only the resting state of each element is read.");
  }
  if (!capture.statusColors?.length) gaps.push("No status colour (success, warning, error, info) is declared as a CSS variable: define them before building forms or alerts.");
  gaps.push(
    pages.length > 1
      ? `${pages.length} pages analysed: other templates may use additional styles. Responsive measurements come from the first page only.`
      : "Single page analysed: other templates of the site may use additional styles.",
  );

  return {
    name: siteName(capture),
    description: capture.description || capture.title,
    source: {
      url: capture.url,
      title: capture.title,
      extractedAt: now.toISOString().slice(0, 10),
      pagesAnalyzed: pages.length,
      pages,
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
    borderWidths: buildBorders(nodes),
    opacity: topKeys((capture.opacities ?? []).map(String), 6, 2).map(([o]) => Number(o)).sort((a, b) => a - b),
    zIndex: buildLayers(capture),
    theme: buildTheme(palette),
    componentStates,
    componentUse: buildUse(picked, nodes),
    usage: buildUsage(capture, typography, spacing, rounded),
    fontStacks: Object.fromEntries(
      [...new Set(nodes.map((n) => n.s.fontFamily))].map((f) => [firstFamily(f), f.replace(/["'`|]/g, "")] as const).filter(([f]) => Object.values(typography).some((t) => t.fontFamily === f)),
    ),
    sectionPadding,
    voice: buildVoice(capture),
    coverage: Object.fromEntries(topKeys(nodes.map((n) => n.kind), 20)),
    gaps,
  };
};
