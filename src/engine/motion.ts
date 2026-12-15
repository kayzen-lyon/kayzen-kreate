/**
 * Mouvement mesuré → jetons de durée et de courbe, puis une revue
 * déterministe. Les seuils de la revue reprennent les standards d'animation
 * d'Emil Kowalski (github.com/emilkowalski/skills, MIT) : voir NOTICE.md.
 */
import type { MotionFinding, MotionTarget, MotionTokens, RawMotion } from "./types";

/* ---------- Courbes ---------- */

const KEYWORDS: Record<string, [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1],
};

/** Points de contrôle d'une courbe, ou null pour steps() et linear(…). */
export const bezierOf = (easing: string): [number, number, number, number] | null => {
  const e = easing.trim();
  if (KEYWORDS[e]) return KEYWORDS[e]!;
  const m = e.match(/^cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)$/);
  return m ? [parseFloat(m[1]!), parseFloat(m[2]!), parseFloat(m[3]!), parseFloat(m[4]!)] : null;
};

export type EasingClass = "linear" | "out" | "in" | "in-out" | "overshoot" | "steps" | "custom";

/** Forme d'une courbe : départ rapide ou lent, arrivée rapide ou lente. */
export const classifyEasing = (easing: string): EasingClass => {
  if (/^steps|^step-/.test(easing.trim())) return "steps";
  const b = bezierOf(easing);
  if (!b) return easing.trim().startsWith("linear") ? "linear" : "custom";
  const [x1, y1, x2, y2] = b;
  if (x1 === y1 && x2 === y2) return "linear";
  if (y1 > 1 || y2 > 1 || y1 < 0 || y2 < 0) return "overshoot";
  // Pente au départ et à l'arrivée ; un point de contrôle confondu avec l'extrémité passe la main au suivant.
  const slope = (dy: number, dx: number) => (dx === 0 ? (dy === 0 ? 1 : Infinity) : dy / dx);
  const start = x1 === 0 && y1 === 0 ? slope(y2, x2) : slope(y1, x1);
  const end = x2 === 1 && y2 === 1 ? slope(1 - y1, 1 - x1) : slope(1 - y2, 1 - x2);
  const startFast = start > 1;
  const endFast = end > 1;
  if (startFast && !endFast) return "out";
  if (!startFast && endFast) return "in";
  if (!startFast && !endFast) return "in-out";
  return "custom";
};

const KEYWORD_NAMES: Record<string, string> = { ease: "default", "ease-in": "in", "ease-out": "out", "ease-in-out": "in-out", linear: "linear" };

/* ---------- Jetons ---------- */

const DURATION_NAMES: Record<number, string[]> = {
  1: ["base"],
  2: ["fast", "slow"],
  3: ["fast", "base", "slow"],
  4: ["fast", "base", "slow", "slower"],
  5: ["instant", "fast", "base", "slow", "slower"],
};

const msText = (n: number) => `${n}ms`;
const INTERACTIVE: MotionTarget[] = ["button", "link", "input"];
const LAYOUT_PROPS = /^(width|height|min-|max-|top|left|right|bottom|inset|margin|padding)/;

const tally = <T extends string | number>(entries: [T, number][]) => {
  const m = new Map<T, number>();
  for (const [k, w] of entries) m.set(k, (m.get(k) ?? 0) + w);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

const buildDurations = (raw: RawMotion) => {
  const kept = tally<number>([
    ...raw.transitions.filter((t) => t.durationMs <= 2000).map((t) => [t.durationMs, t.count] as [number, number]),
    ...raw.animations.filter((a) => a.durationMs > 0 && a.durationMs <= 2000 && a.iterations !== "infinite").map((a) => [a.durationMs, a.count] as [number, number]),
  ])
    .slice(0, 5)
    .map(([v]) => v)
    .sort((a, b) => a - b);
  const names = DURATION_NAMES[kept.length] ?? [];
  return Object.fromEntries(kept.map((v, i) => [names[i]!, msText(v)]));
};

const buildEasings = (raw: RawMotion) => {
  const kept = tally<string>([
    ...raw.transitions.map((t) => [t.easing, t.count] as [string, number]),
    ...raw.animations.map((a) => [a.easing, a.count] as [string, number]),
  ])
    .filter(([e]) => !/^steps|^step-/.test(e))
    .slice(0, 4)
    .map(([e]) => e);
  const out: Record<string, string> = {};
  for (const e of kept) {
    const base = KEYWORD_NAMES[e] ?? classifyEasing(e);
    let name = base;
    for (let i = 2; out[name]; i += 1) name = `${base}-${i}`;
    out[name] = e;
  }
  return out;
};

const buildTransitions = (raw: RawMotion) => {
  const groups = new Map<string, MotionTokens["transitions"][number]>();
  for (const t of raw.transitions) {
    const k = `${t.property}|${t.durationMs}|${t.easing}|${t.delayMs}`;
    const hit = groups.get(k);
    if (hit) {
      hit.count += t.count;
      if (!hit.on.includes(t.target)) hit.on.push(t.target);
    } else groups.set(k, { property: t.property, duration: msText(t.durationMs), delay: msText(t.delayMs), easing: t.easing, on: [t.target], count: t.count });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 10);
};

/* ---------- Revue (standards d'Emil Kowalski) ---------- */

const list = (items: string[], max = 4) => {
  const uniq = [...new Set(items)];
  return uniq.slice(0, max).join(", ") + (uniq.length > max ? ` (+${uniq.length - max})` : "");
};

export const reviewMotion = (raw: RawMotion): MotionFinding[] => {
  const out: MotionFinding[] = [];
  const hasMotion = raw.transitions.length > 0 || raw.animations.length > 0 || raw.scripted.length > 0;
  if (!hasMotion) {
    out.push({ id: "no-motion", level: "info", message: "No CSS transition, CSS animation or script-driven animation was measured on this page at rest." });
    return out;
  }

  const easeIn = raw.transitions.filter((t) => classifyEasing(t.easing) === "in");
  if (easeIn.length) {
    out.push({
      id: "ease-in",
      level: "warn",
      message: "Avoid ease-in curves on interface motion: they start slowly and delay the moment the user is watching. Use an ease-out curve for entering and exiting, ease-in-out for movement on screen.",
      evidence: list(easeIn.map((t) => `${t.property} ${t.durationMs}ms ${t.easing}`)),
    });
  } else if (raw.transitions.length) {
    out.push({ id: "ease-in", level: "pass", message: "No transition uses an ease-in curve." });
  }

  const interactive = raw.transitions.filter((t) => INTERACTIVE.includes(t.target));
  const slow = interactive.filter((t) => t.durationMs > 300);
  if (slow.length) {
    out.push({
      id: "ui-duration",
      level: "warn",
      message: "Keep interface transitions under 300 ms (button press 100–160 ms, tooltips 125–200 ms, dropdowns 150–250 ms). Only modals and drawers go up to 500 ms.",
      evidence: list(slow.map((t) => `${t.target} ${t.property} ${t.durationMs}ms`)),
    });
  } else if (interactive.length) {
    out.push({ id: "ui-duration", level: "pass", message: "Transitions on buttons, links and fields stay at or under 300 ms." });
  }

  const all = raw.transitions.filter((t) => t.property === "all");
  if (all.length) {
    out.push({
      id: "transition-all",
      level: "warn",
      message: "`transition: all` animates every property that changes, layout ones included. List the properties instead (transform, opacity, colours).",
      evidence: list(all.map((t) => `${t.target} ${t.durationMs}ms`)),
    });
  }

  const layout = raw.transitions.filter((t) => LAYOUT_PROPS.test(t.property));
  if (layout.length) {
    out.push({
      id: "layout-properties",
      level: "warn",
      message: "Prefer transform and opacity: width, height, margin, padding and position properties trigger layout and paint on every frame. Measured height for accordions is the usual exception.",
      evidence: list(layout.map((t) => `${t.property} ${t.durationMs}ms`)),
    });
  }

  const scaleZero = raw.keyframes.filter((k) => /scale\(\s*0\s*[,)]|scale[XY]?\(\s*0\s*\)/.test(k.css));
  if (scaleZero.length) {
    out.push({
      id: "scale-zero",
      level: "warn",
      message: "Never animate from scale(0): start from scale(0.9–0.97) with opacity 0, nothing in the real world appears from nothing.",
      evidence: list(scaleZero.map((k) => `@keyframes ${k.name}`)),
    });
  }

  const infinite = [...raw.animations.filter((a) => a.iterations === "infinite").map((a) => a.name), ...raw.scripted.filter((s) => s.iterations === "infinite").map(() => "script")];
  if (raw.reducedMotion) {
    out.push({ id: "reduced-motion", level: "pass", message: "A `prefers-reduced-motion` media query exists in the readable stylesheets." });
  } else {
    out.push({
      id: "reduced-motion",
      level: "warn",
      message: "No `prefers-reduced-motion` rule was found in the readable stylesheets. Reduced motion means fewer and gentler animations: keep opacity and colour, drop movement.",
      evidence: infinite.length ? `looping animations: ${list(infinite)}` : undefined,
    });
  }
  if (infinite.length && raw.reducedMotion) {
    out.push({ id: "looping", level: "info", message: "Looping animations run on this page: check that the reduced-motion rule stops them.", evidence: list(infinite) });
  }

  const easings = [...raw.transitions.map((t) => t.easing), ...raw.animations.map((a) => a.easing)];
  if (easings.length && easings.every((e) => KEYWORDS[e.trim()])) {
    out.push({
      id: "builtin-easing",
      level: "info",
      message: "Only built-in CSS curves are used. They are weak; a stronger ease-out such as `cubic-bezier(0.23, 1, 0.32, 1)` makes the same duration feel faster.",
      evidence: list(easings),
    });
  }

  const press = raw.stateRules.filter((r) => r.state === "active" && /transform|scale/.test(r.declarations));
  out.push(
    press.length
      ? { id: "press-feedback", level: "pass", message: "Pressable elements give feedback on `:active` with a transform.", evidence: list(press.map((r) => r.selector), 3) }
      : { id: "press-feedback", level: "info", message: "No `:active` rule with a transform was found: buttons may give no press feedback. A subtle `scale(0.97)` over 160 ms is a common choice." },
  );

  const longDelays = raw.transitions.filter((t) => t.delayMs > 200 && INTERACTIVE.includes(t.target));
  if (longDelays.length) {
    out.push({ id: "delay", level: "warn", message: "Interactive elements wait more than 200 ms before responding: feedback should start at once.", evidence: list(longDelays.map((t) => `${t.target} ${t.property} delay ${t.delayMs}ms`)) });
  }

  return out;
};

export const buildMotion = (raw: RawMotion): MotionTokens => {
  const keyframes = new Map(raw.keyframes.map((k) => [k.name, k.css]));
  const animations = tally<string>(raw.animations.map((a) => [`${a.name}|${a.durationMs}|${a.easing}|${a.iterations}`, a.count]))
    .slice(0, 6)
    .map(([k]) => {
      const [name, d, easing, iterations] = k.split("|");
      return { name: name!, duration: msText(Number(d)), easing: easing!, iterations: iterations!, keyframes: keyframes.get(name!) };
    });
  return {
    durations: buildDurations(raw),
    easings: buildEasings(raw),
    transitions: buildTransitions(raw),
    animations,
    gradients: raw.gradients.slice(0, 4).map((g) => g.value),
    states: (["hover", "active", "focus-visible"] as const).flatMap((s) => raw.stateRules.filter((r) => r.state === s).slice(0, 4)),
    reducedMotion: raw.reducedMotion,
    scripted: raw.scripted.length,
    scrollBehavior: raw.scrollBehavior,
    review: reviewMotion(raw),
  };
};
