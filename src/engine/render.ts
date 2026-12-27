/**
 * Jetons → fichiers. DESIGN.md suit le format de Google
 * (github.com/google-labs-code/design.md, Apache-2.0) : jetons YAML en
 * frontmatter, puis la prose en Markdown. Les autres fichiers sont des
 * exports prêts à coller (variables CSS, thème Tailwind, jetons DTCG, contexte
 * Replica).
 */
import { renderDiagramProfile } from "./diagram-profile";
import { bezierOf } from "./motion";
import type { DesignTokens, GeneratedFiles } from "./types";

/* ---------- YAML minimal ---------- */

const PLAIN = /^[A-Za-z_][\w.-]*$/;
const scalar = (v: unknown): string => {
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  const s = String(v);
  return PLAIN.test(s) && !["true", "false", "null", "yes", "no"].includes(s.toLowerCase()) ? s : JSON.stringify(s);
};
const key = (k: string) => (PLAIN.test(k) ? k : JSON.stringify(k));

export const yaml = (value: unknown, indent = 0): string => {
  const pad = "  ".repeat(indent);
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (item && typeof item === "object") {
          const body = yaml(item, indent + 1).trimStart();
          return `${pad}- ${body}`;
        }
        return `${pad}- ${scalar(item)}`;
      })
      .join("\n");
  }
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined && v !== null && !(typeof v === "object" && Object.keys(v as object).length === 0))
      .map(([k, v]) => {
        if (v && typeof v === "object") return `${pad}${key(k)}:\n${yaml(v, indent + 1)}`;
        return `${pad}${key(k)}: ${scalar(v)}`;
      })
      .join("\n");
  }
  return `${pad}${scalar(value)}`;
};

/* ---------- Aides de prose ---------- */

const code = (s: string) => `\`${s}\``;
const table = (head: string[], rows: string[][]) =>
  [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

const overview = (t: DesignTokens) => {
  const c = t.colors;
  const bits: string[] = [];
  if (c.primary) bits.push(`a single brand accent (${code(c.primary)}) reserved for calls to action`);
  if (c.ink) bits.push(`${code(c.ink)} for headings`);
  if (c.canvas) bits.push(`a ${code(c.canvas)} canvas`);
  const fonts =
    t.fonts.display && t.fonts.body && t.fonts.display !== t.fonts.body
      ? `${t.fonts.display} for display text and ${t.fonts.body} for running text`
      : t.fonts.display || t.fonts.body
        ? `${t.fonts.display ?? t.fonts.body} throughout`
        : "the system font stack";
  const pill = t.rounded.full ? "Interactive elements are fully rounded pills." : "Interactive elements keep modest corner radii.";
  const shadow = Object.keys(t.shadows).length ? "Depth comes from soft, layered shadows." : "The interface is flat: depth comes from colour blocking, not shadows.";
  return `The visual language of ${t.name} is built on ${bits.join(", ") || "a restrained palette"}. Typography uses ${fonts}. ${pill} ${shadow}

This file was measured from the rendered page (computed styles), not guessed from a screenshot. Values are exact for the analysed page; prose is generated deterministically from those values.`;
};

const colorSection = (t: DesignTokens) =>
  Object.entries(t.colors)
    .map(([k, v]) => `- **${k}** (${code(`{colors.${k}}`)} — ${code(v)}): ${t.colorNotes[k] ?? ""}`)
    .join("\n");

const typographySection = (t: DesignTokens) => {
  const rows = Object.entries(t.typography).map(([k, v]) => [
    k,
    v.fontFamily,
    v.fontSize,
    String(v.fontWeight),
    String(v.lineHeight),
    v.letterSpacing,
  ]);
  const families = [t.fonts.display && `- **Display:** ${t.fonts.display}`, t.fonts.body && `- **Body:** ${t.fonts.body}`]
    .filter(Boolean)
    .join("\n");
  const loaded = t.fonts.loaded.length ? `\n\nWeb fonts loaded by the page: ${t.fonts.loaded.map(code).join(", ")}.` : "";
  const tracking = Object.values(t.typography).some((v) => parseFloat(v.letterSpacing) < 0)
    ? "\n\nLarge type uses negative letter-spacing: keep it, it is part of the brand voice."
    : "";
  return `${families}${loaded}\n\n${table(["Token", "Family", "Size", "Weight", "Line height", "Letter spacing"], rows)}${tracking}`;
};

const layoutSection = (t: DesignTokens) => {
  const spacing = Object.entries(t.spacing)
    .map(([k, v]) => `${code(k)} ${v}`)
    .join(" · ");
  const bp = t.breakpoints.length
    ? table(
        ["Viewport", "Container", "Side padding", "Heading", "Body", "Nav links", "Menu toggle"],
        t.breakpoints.map((b) => [
          `${b.width}px`,
          b.containerWidth ? `${b.containerWidth}px` : "full",
          b.paddingX !== null ? `${b.paddingX}px` : "—",
          b.headingPx ? `${b.headingPx}px` : "—",
          b.bodyPx ? `${b.bodyPx}px` : "—",
          String(b.navLinksVisible),
          b.menuToggleVisible ? "yes" : "no",
        ]),
      )
    : "Not sampled.";
  const media = t.mediaWidths.length ? `\n\nMedia-query widths declared in the stylesheets: ${t.mediaWidths.map((w) => `${w}px`).join(", ")}.` : "";
  return `Spacing follows a **${t.spacingBase}px** base unit. Measured scale: ${spacing || "not enough samples"}.

### Responsive behaviour

${bp}${media}`;
};

const elevationSection = (t: DesignTokens) => {
  const entries = Object.entries(t.shadows);
  if (!entries.length) return "No box-shadow was measured. Separate layers with surface colour and hairline borders.";
  return table(
    ["Level", "Value"],
    entries.map(([k, v]) => [code(`{shadows.${k}}`), code(v)]),
  );
};

const shapesSection = (t: DesignTokens) =>
  Object.entries(t.rounded)
    .map(([k, v]) => `- ${code(`{rounded.${k}}`)} = ${v}`)
    .join("\n") + (t.rounded.full ? "\n\nButtons and pills use `{rounded.full}`: never round them partially." : "");

const motionSection = (t: DesignTokens) => {
  const m = t.motion;
  if (!m) return "Motion was not measured by this engine version.";
  const parts: string[] = [];
  const durations = Object.entries(m.durations);
  const easings = Object.entries(m.easings);
  if (durations.length || easings.length) {
    parts.push(
      table(
        ["Token", "Value"],
        [...durations.map(([k, v]) => [code(`{motion.duration.${k}}`), code(v)]), ...easings.map(([k, v]) => [code(`{motion.easing.${k}}`), code(v)])],
      ),
    );
  }
  if (m.transitions.length) {
    parts.push(
      `### Transitions\n\n${table(
        ["Property", "Duration", "Easing", "Delay", "On", "Elements"],
        m.transitions.map((x) => [code(x.property), x.duration, code(x.easing), x.delay, x.on.join(", "), String(x.count)]),
      )}`,
    );
  }
  if (m.animations.length) {
    parts.push(
      `### Animations\n\n${m.animations
        .map((a) => `- ${code(a.name)}: ${a.duration} ${code(a.easing)}, ${a.iterations === "infinite" ? "loops" : `${a.iterations}×`}${a.keyframes ? `\n  ${code(a.keyframes)}` : ""}`)
        .join("\n")}`,
    );
  }
  if (m.scripted) parts.push(`${m.scripted} animation(s) were started by scripts (Web Animations API or a library) at the time of measurement.`);
  if (m.states.length) {
    parts.push(`### Interactive states\n\nRead from the CSS rules that declare them.\n\n${m.states.map((s) => `- **${s.state}** ${code(s.selector)}: ${code(s.declarations)}`).join("\n")}`);
  }
  if (m.gradients.length) parts.push(`### Gradients\n\n${m.gradients.map((g) => `- ${code(g)}`).join("\n")}`);
  parts.push(
    `Reduced motion: ${m.reducedMotion ? "a `prefers-reduced-motion` rule is declared." : "no `prefers-reduced-motion` rule was found in the readable stylesheets."} Scroll behaviour: ${code(m.scrollBehavior)}.`,
  );
  const mark = { warn: "⚠", info: "ℹ", pass: "✓" } as const;
  parts.push(
    `### Motion review\n\nDeterministic checks based on Emil Kowalski's animation standards (github.com/emilkowalski/skills, MIT).\n\n${m.review
      .map((f) => `- ${mark[f.level]} **${f.level}** — ${f.message}${f.evidence ? ` Measured: ${f.evidence}.` : ""}`)
      .join("\n")}`,
  );
  return parts.join("\n\n");
};

const componentsSection = (t: DesignTokens) =>
  Object.entries(t.components)
    .map(([name, props]) => `### ${name}\n\n${Object.entries(props).map(([k, v]) => `- ${k}: ${code(v)}`).join("\n")}`)
    .join("\n\n") || "No component could be identified.";

const dosDonts = (t: DesignTokens) => {
  const dos: string[] = [];
  const donts: string[] = [];
  if (t.colors.primary) {
    dos.push(`Use ${code("{colors.primary}")} only for the main action of a screen and brand moments.`);
    donts.push("Do not introduce another saturated accent: the palette has one call-to-action colour.");
  }
  if (t.fonts.display && t.fonts.body && t.fonts.display !== t.fonts.body) {
    dos.push(`Set headings and buttons in ${t.fonts.display}; set paragraphs in ${t.fonts.body}.`);
    donts.push(`Do not use ${t.fonts.body} for headings.`);
  }
  if (t.rounded.full) dos.push(`Keep buttons as ${code("{rounded.full}")} pills.`);
  dos.push(`Snap every spacing value to the ${t.spacingBase}px grid.`);
  if (t.colors.hairline) donts.push(`Do not use ${code("{colors.hairline}")} as a text colour.`);
  donts.push("Do not invent shadow values outside the elevation table.");
  if (t.motion) {
    const m = t.motion;
    if (m.durations.fast || m.durations.base) dos.push(`Time hover and press feedback with ${code(m.durations.fast ? "{motion.duration.fast}" : "{motion.duration.base}")}; keep interface motion under 300ms.`);
    const out = Object.entries(m.easings).find(([k]) => k.startsWith("out"));
    if (out) dos.push(`Ease entering and exiting elements with ${code(`{motion.easing.${out[0]}}`)}.`);
    donts.push("Do not use ease-in curves or `transition: all` on interface elements.");
    if (!m.reducedMotion) donts.push("Do not ship movement without a `prefers-reduced-motion` alternative.");
  }
  const failing = t.contrast.filter((c) => !c.aa && c.fg !== "primary");
  if (failing.length) donts.push(`Do not reuse failing text pairs for long copy (${failing.map((f) => f.label.toLowerCase()).join(", ")}).`);
  return `### Do\n\n${dos.map((d) => `- ${d}`).join("\n")}\n\n### Don't\n\n${donts.map((d) => `- ${d}`).join("\n")}`;
};

const a11ySection = (t: DesignTokens) =>
  t.contrast.length
    ? table(
        ["Pair", "Ratio", "AA text", "AA large", "AAA"],
        t.contrast.map((c) => [c.label, `${c.ratio}:1`, c.aa ? "pass" : "fail", c.aaLarge ? "pass" : "fail", c.aaa ? "pass" : "fail"]),
      )
    : "Not enough colours to compute contrast.";

/* ---------- DESIGN.md ---------- */

export const renderDesignMd = (t: DesignTokens) => {
  const front = {
    version: "alpha",
    name: t.name,
    description: t.description,
    source: { url: t.source.url, extractedAt: t.source.extractedAt, pagesAnalyzed: t.source.pagesAnalyzed, engine: t.source.engine },
    colors: t.colors,
    typography: t.typography,
    rounded: t.rounded,
    spacing: t.spacing,
    shadows: t.shadows,
    components: t.components,
    breakpoints: t.breakpoints,
    motion: t.motion ? { duration: t.motion.durations, easing: t.motion.easings } : undefined,
  };
  return `---
${yaml(front)}
---

# Design system: ${t.name}

## Overview

${overview(t)}

## Colors

${colorSection(t)}

## Typography

${typographySection(t)}

## Layout

${layoutSection(t)}

## Elevation & Depth

${elevationSection(t)}

## Shapes

${shapesSection(t)}

## Motion

${motionSection(t)}

## Components

${componentsSection(t)}

## Accessibility

${a11ySection(t)}

## Do's and Don'ts

${dosDonts(t)}

## Known gaps

${t.gaps.map((g) => `- ${g}`).join("\n")}
`;
};

/* ---------- Exports ---------- */

const cssName = (s: string) => s.replace(/[^a-z0-9-]/gi, "-").toLowerCase();

export const renderCss = (t: DesignTokens) => {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(t.colors)) lines.push(`  --color-${cssName(k)}: ${v};`);
  if (t.fonts.display) lines.push(`  --font-display: "${t.fonts.display}", system-ui, sans-serif;`);
  if (t.fonts.body) lines.push(`  --font-body: "${t.fonts.body}", system-ui, sans-serif;`);
  for (const [k, v] of Object.entries(t.typography)) {
    lines.push(`  --text-${cssName(k)}: ${v.fontWeight} ${v.fontSize}/${v.lineHeight} "${v.fontFamily}";`);
    if (v.letterSpacing !== "0px") lines.push(`  --tracking-${cssName(k)}: ${v.letterSpacing};`);
  }
  for (const [k, v] of Object.entries(t.rounded)) lines.push(`  --radius-${cssName(k)}: ${v};`);
  for (const [k, v] of Object.entries(t.spacing)) lines.push(`  --space-${cssName(k)}: ${v};`);
  for (const [k, v] of Object.entries(t.shadows)) lines.push(`  --shadow-${cssName(k)}: ${v};`);
  for (const [k, v] of Object.entries(t.motion?.durations ?? {})) lines.push(`  --duration-${cssName(k)}: ${v};`);
  for (const [k, v] of Object.entries(t.motion?.easings ?? {})) lines.push(`  --ease-${cssName(k)}: ${v};`);
  return `/* ${t.name} — measured by ${t.source.engine} on ${t.source.extractedAt} from ${t.source.url} */\n:root {\n${lines.join("\n")}\n}\n`;
};

export const renderTailwind = (t: DesignTokens) => {
  const theme = {
    colors: t.colors,
    fontFamily: {
      ...(t.fonts.display ? { display: [t.fonts.display, "system-ui", "sans-serif"] } : {}),
      ...(t.fonts.body ? { body: [t.fonts.body, "system-ui", "sans-serif"] } : {}),
    },
    fontSize: Object.fromEntries(
      Object.entries(t.typography).map(([k, v]) => [k, [v.fontSize, { lineHeight: String(v.lineHeight), letterSpacing: v.letterSpacing, fontWeight: String(v.fontWeight) }]]),
    ),
    borderRadius: t.rounded,
    spacing: t.spacing,
    boxShadow: t.shadows,
    ...(t.motion && Object.keys(t.motion.durations).length ? { transitionDuration: t.motion.durations } : {}),
    ...(t.motion && Object.keys(t.motion.easings).length ? { transitionTimingFunction: t.motion.easings } : {}),
  };
  return `/** ${t.name} — Tailwind theme measured from ${t.source.url}. Use it under theme.extend. */\nexport default ${JSON.stringify(theme, null, 2)};\n`;
};

/** Jetons au format W3C Design Tokens (DTCG). */
export const renderDtcg = (t: DesignTokens) => {
  const group = (type: string, entries: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, { $type: type, $value: v }]));
  const doc = {
    $description: `${t.name} — measured from ${t.source.url} on ${t.source.extractedAt}`,
    color: group("color", t.colors),
    typography: group(
      "typography",
      Object.fromEntries(
        Object.entries(t.typography).map(([k, v]) => [
          k,
          { fontFamily: v.fontFamily, fontSize: v.fontSize, fontWeight: v.fontWeight, lineHeight: v.lineHeight, letterSpacing: v.letterSpacing },
        ]),
      ),
    ),
    radius: group("dimension", t.rounded),
    spacing: group("dimension", t.spacing),
    shadow: Object.fromEntries(Object.entries(t.shadows).map(([k, v]) => [k, { $type: "shadow", $value: v, $extensions: { "css.boxShadow": v } }])),
    ...(t.motion
      ? {
          duration: Object.fromEntries(Object.entries(t.motion.durations).map(([k, v]) => [k, { $type: "duration", $value: { value: parseFloat(v), unit: "ms" } }])),
          easing: Object.fromEntries(
            Object.entries(t.motion.easings).map(([k, v]) => {
              const b = bezierOf(v);
              return [k, b ? { $type: "cubicBezier", $value: b, $extensions: { "css.easing": v } } : { $type: "string", $value: v }];
            }),
          ),
        }
      : {}),
  };
  return `${JSON.stringify(doc, null, 2)}\n`;
};

/**
 * Contexte « design system » pour un starter Replica (github.com/github/replica) :
 * à déposer dans `.agents/skills/create-prototype-from-production/references/local-context/DESIGN-SYSTEM.md`.
 */
export const renderReplica = (t: DesignTokens) => `# Design system

> Generated from ${t.source.url} on ${t.source.extractedAt} (${t.source.engine}). Observed values from the rendered page: prefer them over any third-party description. Full tokens live in DESIGN.md.

## Defaults

${t.fonts.display ? `- Headings and buttons: ${t.fonts.display}.` : "- Headings: system font stack."}
${t.fonts.body ? `- Running text: ${t.fonts.body}.` : ""}
- Page background ${t.colors.canvas ?? "#FFFFFF"}, headings ${t.colors.ink ?? "inherit"}, body text ${t.colors.body ?? "inherit"}.
${t.colors.primary ? `- One accent, ${t.colors.primary}, for the main action of each screen.` : ""}
- Spacing on a ${t.spacingBase}px grid: ${Object.values(t.spacing).join(", ")}.
- Radii: ${Object.entries(t.rounded).map(([k, v]) => `${k} ${v}`).join(", ")}.
${t.motion && Object.keys(t.motion.durations).length ? `- Motion: durations ${Object.values(t.motion.durations).join(", ")}; easings ${Object.values(t.motion.easings).join(", ")}. Keep interface transitions under 300ms, never ease-in.` : ""}

## Components

${Object.entries(t.components)
  .map(([name, props]) => `- **${name}**: ${Object.entries(props).map(([k, v]) => `${k} ${v}`).join("; ")}`)
  .join("\n")}

## Layout primitives

Compose pages from a shared header (${t.components.navigation?.height ?? "measured"} high), full-width sections and a centred container${
  t.breakpoints.find((b) => b.width >= 1280)?.containerWidth ? ` of about ${t.breakpoints.find((b) => b.width >= 1280)!.containerWidth}px` : ""
}.

## Accessibility contracts

${t.contrast.map((c) => `- ${c.label}: ${c.ratio}:1 (${c.aa ? "AA" : "below AA"})`).join("\n")}
- Keep a visible focus outline on every interactive element.
`;

export const renderAll = (t: DesignTokens): GeneratedFiles => ({
  "DESIGN.md": renderDesignMd(t),
  "tokens.css": renderCss(t),
  "tailwind.theme.js": renderTailwind(t),
  "tokens.json": renderDtcg(t),
  "DESIGN-SYSTEM.md": renderReplica(t),
  "diagram-design.md": renderDiagramProfile(t),
});
