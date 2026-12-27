/**
 * Couleurs : lecture des valeurs calculées par le navigateur (rgb, rgba,
 * color(srgb …), oklch, oklab, hex), conversion en hex, contraste WCAG.
 */
export type Rgba = { r: number; g: number; b: number; a: number };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

const oklabToRgb = (L: number, a: number, b: number, alpha: number): Rgba => {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return {
    r: Math.round(clamp01(fromLinear(r)) * 255),
    g: Math.round(clamp01(fromLinear(g)) * 255),
    b: Math.round(clamp01(fromLinear(bl)) * 255),
    a: alpha,
  };
};

/** CIELAB (D50) → sRGB, matrices de CSS Color 4 avec adaptation de Bradford incluse. */
const labToRgb = (L: number, a: number, b: number, alpha: number): Rgba => {
  const fy = (L + 16) / 116;
  const inv = (f: number) => (f ** 3 > 216 / 24389 ? f ** 3 : (116 * f - 16) / (24389 / 27));
  const x = inv(fy + a / 500) * 0.9642956764;
  const y = L > 8 ? fy ** 3 : L / (24389 / 27);
  const z = inv(fy - b / 200) * 0.8251046025;
  const channel = (v: number) => Math.round(clamp01(fromLinear(v)) * 255);
  return {
    r: channel(3.1341359569 * x - 1.6173863321 * y - 0.4906619460 * z),
    g: channel(-0.9787954765 * x + 1.9162543774 * y + 0.0334427312 * z),
    b: channel(0.0719553580 * x - 0.2289768264 * y + 1.4053860351 * z),
    a: alpha,
  };
};

const num = (s: string, percentScale = 1) => {
  const t = s.trim();
  if (t === "none") return 0;
  return t.endsWith("%") ? (parseFloat(t) / 100) * percentScale : parseFloat(t);
};

/** Découpe « a b c / d » ou « a, b, c, d ». */
const parts = (inner: string): { values: string[]; alpha: string | undefined } => {
  const [main, alpha] = inner.split("/");
  const values = main!.trim().split(/[\s,]+/).filter(Boolean);
  if (alpha === undefined && values.length === 4) return { values: values.slice(0, 3), alpha: values[3] };
  return { values, alpha: alpha?.trim() };
};

/** Renvoie `null` pour une valeur illisible, `transparent` ou un mot-clé. */
export const parseColor = (input: string | undefined | null): Rgba | null => {
  if (!input) return null;
  const s = input.trim().toLowerCase();
  if (s === "transparent" || s === "none" || s === "currentcolor" || s === "") return null;
  if (s.startsWith("#")) {
    let h = s.slice(1);
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const v = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return { r: v(0), g: v(2), b: v(4), a: h.length === 8 ? v(6) / 255 : 1 };
  }
  const m = s.match(/^([a-z]+)\((.*)\)$/);
  if (!m) return null;
  const fn = m[1]!;
  const body = m[2]!;
  if (fn === "rgb" || fn === "rgba") {
    const { values, alpha } = parts(body);
    if (values.length < 3) return null;
    const [r, g, b] = values.map((v) => num(v, 255));
    return { r: Math.round(r!), g: Math.round(g!), b: Math.round(b!), a: alpha ? num(alpha, 1) : 1 };
  }
  if (fn === "color") {
    const [space, ...rest] = body.trim().split(/\s+/);
    if (space !== "srgb") return null;
    const { values, alpha } = parts(rest.join(" "));
    const [r, g, b] = values.map((v) => num(v, 1));
    return {
      r: Math.round(clamp01(r!) * 255),
      g: Math.round(clamp01(g!) * 255),
      b: Math.round(clamp01(b!) * 255),
      a: alpha ? num(alpha, 1) : 1,
    };
  }
  if (fn === "oklch") {
    const { values, alpha } = parts(body);
    const L = num(values[0]!, 1);
    const C = num(values[1]!, 0.4);
    const H = (num(values[2]!, 1) * Math.PI) / 180;
    return oklabToRgb(L, C * Math.cos(H), C * Math.sin(H), alpha ? num(alpha, 1) : 1);
  }
  if (fn === "lch" || fn === "lab") {
    const { values, alpha } = parts(body);
    const L = num(values[0]!, 100);
    const [p, q] = [num(values[1]!, fn === "lch" ? 150 : 125), num(values[2]!, 125)];
    const [a, b] = fn === "lch" ? [p * Math.cos((q * Math.PI) / 180), p * Math.sin((q * Math.PI) / 180)] : [p, q];
    return labToRgb(L, a, b, alpha ? num(alpha, 1) : 1);
  }
  if (fn === "oklab") {
    const { values, alpha } = parts(body);
    return oklabToRgb(num(values[0]!, 1), num(values[1]!, 0.4), num(values[2]!, 0.4), alpha ? num(alpha, 1) : 1);
  }
  return null;
};

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, "0");
export const toHex = ({ r, g, b }: Rgba) => `#${hex2(r)}${hex2(g)}${hex2(b)}`.toUpperCase();

/** Pose une couleur translucide sur un fond opaque. */
export const composite = (fg: Rgba, bg: Rgba): Rgba => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});

const lin = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};

export const luminance = ({ r, g, b }: Rgba) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

export const contrast = (a: Rgba, b: Rgba) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

/** Saturation et luminosité HSL, de 0 à 1. */
export const hsl = ({ r, g, b }: Rgba) => {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
  }
  return { h: (h * 60 + 360) % 360, s, l };
};

/** Distance perceptive grossière (rouge moyen pondéré), suffisante pour regrouper. */
export const distance = (a: Rgba, b: Rgba) => {
  const rm = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
};

export const hexToRgba = (hex: string): Rgba => parseColor(hex) ?? { r: 0, g: 0, b: 0, a: 1 };

export const AA = 4.5;
export const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };
export const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };

/** `ratio` de `a`, le reste de `b`. */
export const mix = (a: Rgba, b: Rgba, ratio: number) => hexToRgba(toHex(composite({ ...a, a: ratio }, b)));

/** Fonce ou éclaircit une couleur juste assez pour atteindre `min` sur le fond. */
export const readable = (c: Rgba, bg: Rgba, min = AA) => {
  const pole = contrast(BLACK, bg) >= contrast(WHITE, bg) ? BLACK : WHITE;
  for (let r = 1; r > 0; r -= 0.02) {
    const out = mix(c, pole, r);
    if (contrast(out, bg) >= min) return out;
  }
  return pole;
};

const HUES: [number, string][] = [[12, "red"], [28, "burnt orange"], [42, "orange"], [55, "amber"], [70, "yellow"], [95, "lime"], [165, "green"], [185, "teal"], [205, "cyan"], [230, "blue"], [255, "indigo"], [290, "purple"], [330, "magenta"], [348, "rose"], [361, "red"]];

/** Nom courant d'une couleur, pour la prose : « deep blue », « pale grey ». */
export const colorName = (c: Rgba) => {
  const { h, s, l } = hsl(c);
  if (l > 0.985) return "white";
  if (l < 0.03) return "black";
  const tone = l < 0.16 ? "near-black " : l < 0.34 ? "deep " : l > 0.9 ? "pale " : l > 0.72 ? "light " : "";
  // Les teintes très claires ou très sombres affichent une saturation HSL trompeuse.
  const chroma = (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / 255;
  if (chroma < 0.04) return `${tone}grey`;
  const hue = HUES.find(([max]) => h < max)![1];
  return chroma < 0.14 || s < 0.18 ? `${tone}${hue}-grey` : `${tone}${hue}`;
};
