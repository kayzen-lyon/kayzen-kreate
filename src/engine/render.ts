/**
 * Jetons → fichiers. DESIGN.md suit le format de Google
 * (github.com/google-labs-code/design.md, Apache-2.0) : jetons YAML en
 * frontmatter, puis la prose en Markdown. Les autres fichiers sont des
 * exports prêts à coller (variables CSS, thème Tailwind, jetons DTCG, contexte
 * Replica).
 */
import { renderDiagramProfile } from "./diagram-profile";
import { BLACK, colorName, contrast, hexToRgba, hsl, WHITE } from "./color";
import { bezierOf } from "./motion";
import type { DesignTokens, GeneratedFiles, NodeStates } from "./types";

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
const ref = (group: string, k: string) => code(`{${group}.${k}}`);
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;
const num = (v: string | undefined) => parseFloat(v ?? "") || 0;
const list = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? ""));
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const article = (s: string) => `${/^[aeiou]/.test(s) ? "an" : "a"} ${s}`;
const swatch = (t: DesignTokens, k: string) => `${ref("colors", k)} (${code(t.colors[k]!)})`;
const isPrimaryPill = (t: DesignTokens) => t.components["button-primary"]?.rounded === "{rounded.full}";
const table = (head: string[], rows: string[][]) =>
  [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

const overview = (t: DesignTokens) => {
  const c = t.colors;
  const name = (k: string) => colorName(hexToRgba(c[k]!));
  const types = Object.entries(t.typography);
  const biggest = types[0]?.[1];
  const mood: string[] = [];
  if (c.primary) {
    const { h, s } = hsl(hexToRgba(c.primary));
    mood.push(s < 0.15 ? "neutral" : h < 75 || h > 330 ? "warm" : h > 165 && h < 265 ? "cool" : "vivid");
  }
  const section = t.sectionPadding[0]?.px ?? 0;
  if (section) mood.push(section >= 80 ? "spacious" : section <= 40 ? "compact" : "evenly paced");
  if ((biggest?.fontWeight ?? 400) >= 700) mood.push("bold");
  else if ((biggest?.fontWeight ?? 400) <= 400) mood.push("light-handed");
  const fonts =
    t.fonts.display && t.fonts.body && t.fonts.display !== t.fonts.body
      ? `${t.fonts.display} for headings, ${t.fonts.body} for running text`
      : t.fonts.display || t.fonts.body
        ? `${t.fonts.display ?? t.fonts.body} throughout`
        : "the system font stack";
  const palette = [
    c.canvas && `${article(name("canvas"))} canvas`,
    c.ink && `${name("ink")} headings`,
    c.primary && `${article(name("primary"))} accent`,
    c.inverse && `${name("inverse")} bands`,
  ].filter((x): x is string => !!x);

  const traits: string[] = [];
  if (c.primary) traits.push(`**${capital(name("primary"))} accent** ${swatch(t, "primary")}: ${t.colorNotes.primary?.startsWith("Main") ? "the colour of the main call to action" : "the most visible saturated colour"}`);
  if (biggest) {
    const tight = num(biggest.letterSpacing) < 0 ? `, tightened by ${code(biggest.letterSpacing)}` : "";
    traits.push(`**Largest type** ${ref("typography", types[0]![0])}: ${biggest.fontFamily} ${biggest.fontSize}, weight ${biggest.fontWeight}${tight}`);
  }
  if (t.fonts.display && t.fonts.body && t.fonts.display !== t.fonts.body) traits.push(`**Two families**: ${t.fonts.display} for headings, ${t.fonts.body} for text`);
  if (isPrimaryPill(t)) traits.push(`**Pill buttons**: ${ref("rounded", "full")}`);
  else if (t.components["button-primary"]?.rounded) traits.push(`**Button corners**: ${code(t.components["button-primary"].rounded)}`);
  if (t.components.card?.rounded) traits.push(`**Card corners**: ${code(t.components.card.rounded)}${t.components.card.border ? `, with a ${code(t.components.card.border)} border` : ""}`);
  traits.push(Object.keys(t.shadows).length ? `**Depth**: ${plural(Object.keys(t.shadows).length, "shadow level")}, listed under Elevation` : "**Flat surfaces**: no shadow was measured");
  if (c.inverse) traits.push(`**Contrast bands**: ${swatch(t, "inverse")} sections break the ${name("canvas")} page`);
  if (section) traits.push(`**Vertical rhythm**: sections are most often padded by ${code(`${section}px`)}`);

  return `${t.name} reads as ${list(mood) || "restrained"}: ${list(palette) || "a restrained palette"}. Type: ${fonts}. ${isPrimaryPill(t) ? "Main buttons are fully rounded pills. " : ""}${Object.keys(t.shadows).length ? "Depth comes from shadows." : "The interface is flat: no shadow was measured."}

### Key characteristics

${traits.map((x) => `- ${x}`).join("\n")}

### How to read this file

Values were measured on the rendered pages (computed styles), not guessed from a screenshot. The prose is generated by fixed rules from those values, without a language model. Anything calculated rather than measured is labelled as derived.

Pages measured:

${t.source.pages.map((p) => `- ${p}`).join("\n")}

Elements measured: ${Object.entries(t.coverage).map(([k, n]) => `${n} ${k}`).join(", ")}.`;
};

const COLOR_GROUPS: [string, (k: string) => boolean][] = [
  ["Brand and actions", (k) => ["primary", "on-primary", "link"].includes(k)],
  ["Text", (k) => ["ink", "body", "on-inverse"].includes(k)],
  ["Surfaces and borders", (k) => ["canvas", "surface", "inverse", "hairline"].includes(k)],
  ["Status", (k) => ["success", "warning", "error", "info"].includes(k)],
  ["Accents without a fixed role", (k) => k.startsWith("accent-")],
];

const contrastTable = (rows: DesignTokens["contrast"]) =>
  table(
    ["Pair", "Ratio", "AA text", "AA large", "AAA"],
    rows.map((c) => [c.label, `${c.ratio}:1`, c.aa ? "pass" : "fail", c.aaLarge ? "pass" : "fail", c.aaa ? "pass" : "fail"]),
  );

const colorSection = (t: DesignTokens) => {
  const groups = COLOR_GROUPS.map(([title, keep]) => {
    const keys = Object.keys(t.colors).filter(keep);
    if (!keys.length) return "";
    return `### ${title}\n\n${keys.map((k) => `- **${k}** (${ref("colors", k)} — ${code(t.colors[k]!)}, ${colorName(hexToRgba(t.colors[k]!))}): ${t.colorNotes[k] ?? ""}`).join("\n")}`;
  }).filter(Boolean);
  const other = t.theme.measured === "light" ? "dark" : "light";
  const theme = `### ${other === "dark" ? "Dark" : "Light"} theme (derived)

The measured palette is ${t.theme.measured}. This ${other} counterpart is calculated from it, not measured: check it before shipping.

${table(["Role", "Measured", "Derived"], Object.entries(t.theme.derived).map(([k, v]) => [code(k), t.colors[k] ? code(t.colors[k]) : "—", code(v)]))}

${contrastTable(t.theme.contrast)}`;
  return [...groups, theme].join("\n\n");
};

const TYPE_ROLE: [RegExp, string][] = [
  [/^display/, "Hero and page titles"],
  [/^heading/, "Section and card titles"],
  [/^body.*strong/, "Emphasised running text"],
  [/^body/, "Running text"],
  [/^button/, "Button labels"],
  [/^nav/, "Main navigation"],
  [/^label-upper/, "Uppercase eyebrows and tags"],
  [/^label/, "Form labels"],
  [/^input/, "Form fields"],
  [/^caption/, "Small print and metadata"],
  [/^code/, "Code"],
  [/^figure/, "Figures and prices"],
];

const typographySection = (t: DesignTokens) => {
  const entries = Object.entries(t.typography);
  const rows = entries.map(([k, v]) => [
    ref("typography", k),
    v.fontFamily,
    v.fontSize,
    String(v.fontWeight),
    String(v.lineHeight),
    v.letterSpacing,
    v.textTransform ?? "—",
    `${TYPE_ROLE.find(([p]) => p.test(k))?.[1] ?? ""}${t.usage.typography[k]?.length ? ` (${t.usage.typography[k].join(", ")})` : ""}`,
  ]);
  const families = Object.entries(t.fontStacks).map(([family, stack]) => {
    const roles = [...new Set(entries.filter(([, v]) => v.fontFamily === family).map(([k]) => k.split("-")[0]!))];
    return `- **${family}**: ${list(roles)}. Declared stack: ${code(stack)}`;
  });
  const loaded = t.fonts.loaded.length ? `\n\nWeb fonts loaded: ${t.fonts.loaded.map(code).join(", ")}.` : "";

  const rules: string[] = [];
  const titles = entries.filter(([k]) => /^(display|heading)/.test(k)).map(([, v]) => v);
  const texts = entries.filter(([k]) => /^body-(?!.*strong)/.test(k)).map(([, v]) => v);
  const range = (values: number[], unit = "") => (Math.min(...values) === Math.max(...values) ? `${values[0]}${unit}` : `${Math.min(...values)}${unit} to ${Math.max(...values)}${unit}`);
  const tight = titles.filter((v) => num(v.letterSpacing) < 0);
  if (tight.length) rules.push(`Large type is tightened: letter-spacing runs from ${range(tight.map((v) => num(v.letterSpacing)), "px")}. Keep it.`);
  if (titles.length) rules.push(`Titles use weight ${range(titles.map((v) => v.fontWeight))} with a line height of ${range(titles.map((v) => v.lineHeight))}.`);
  if (texts.length) rules.push(`Running text uses weight ${range(texts.map((v) => v.fontWeight))} with a line height of ${range(texts.map((v) => v.lineHeight))}.`);
  const upper = entries.find(([, v]) => v.textTransform === "uppercase");
  if (upper) rules.push(`Uppercase is reserved for ${ref("typography", upper[0])}, tracked at ${code(upper[1].letterSpacing)}.`);
  const first = titles[0];
  const text = t.typography["body-md"];
  if (first && text) rules.push(`The largest title is ${Math.round((num(first.fontSize) / num(text.fontSize)) * 10) / 10} times the size of running text.`);

  return `### Families

${families.join("\n") || "- System font stack"}${loaded}

### Scale

${table(["Token", "Family", "Size", "Weight", "Line height", "Letter spacing", "Case", "Used for (elements seen)"], rows)}

### Principles

${rules.map((x) => `- ${x}`).join("\n") || "- Not enough text was measured."}`;
};

const layoutSection = (t: DesignTokens) => {
  const spacing = Object.entries(t.spacing).map(([k, v]) => [ref("spacing", k), v, t.usage.spacing[k]?.join(", ") || "gaps and margins"]);
  const b = t.breakpoints;
  const bp = b.length
    ? table(
        ["Viewport", "Container", "Side padding", "Grid columns", "Heading", "Body", "Nav links", "Menu toggle"],
        b.map((x) => [
          `${x.width}px`,
          x.containerWidth ? `${x.containerWidth}px` : "full",
          x.paddingX !== null ? `${x.paddingX}px` : "—",
          x.gridColumns ? String(x.gridColumns) : "—",
          x.headingPx ? `${x.headingPx}px` : "—",
          x.bodyPx ? `${x.bodyPx}px` : "—",
          String(x.navLinksVisible),
          x.menuToggleVisible ? "yes" : "no",
        ]),
      )
    : "Not sampled.";
  const media = t.mediaWidths.length ? `\n\nMedia-query widths declared in the stylesheets: ${t.mediaWidths.map((w) => `${w}px`).join(", ")}.` : "";

  const collapse: string[] = [];
  const [small, wide] = [b[0], b.at(-1)];
  if (small && wide && small !== wide) {
    const full = b.find((x) => x.navLinksVisible > small.navLinksVisible + 2);
    if (full) collapse.push(`Navigation: ${full.navLinksVisible} links are visible from ${full.width}px; below, ${small.menuToggleVisible ? "they sit behind a menu button" : `only ${small.navLinksVisible} remain`}.`);
    if (small.gridColumns && wide.gridColumns && small.gridColumns !== wide.gridColumns) {
      collapse.push(`Grids: ${b.filter((x) => x.gridColumns).map((x) => `${plural(x.gridColumns!, "column")} at ${x.width}px`).join(", ")}.`);
    }
    if (small.headingPx && wide.headingPx && small.headingPx !== wide.headingPx) collapse.push(`Main heading: ${small.headingPx}px on mobile, ${wide.headingPx}px on desktop.`);
    if (small.paddingX !== null && wide.paddingX !== null) collapse.push(`Side padding: ${small.paddingX}px on mobile, ${wide.paddingX}px on desktop.`);
  }
  const targets = small?.targets;
  const touch = targets?.total
    ? `\n\n### Touch targets\n\nAt ${small!.width}px, ${targets.total - targets.under44} of ${targets.total} buttons and fields reach 44px on their shortest side${targets.under24 ? `; ${targets.under24} under 24px, the minimum WCAG 2.2 AA asks for, with exceptions` : ""}. Aim for 44px on anything new.`
    : "";
  const rhythm = t.sectionPadding.length ? `\n\nVertical padding of full-width sections, most frequent first: ${t.sectionPadding.map((x) => `${x.px}px (×${x.count})`).join(", ")}.` : "";

  return `### Spacing scale

Spacing follows a **${t.spacingBase}px** base unit.

${spacing.length ? table(["Token", "Value", "Seen in"], spacing) : "Not enough samples."}${rhythm}

### Responsive behaviour

${bp}${media}${collapse.length ? `\n\n### Collapsing strategy\n\n${collapse.map((x) => `- ${x}`).join("\n")}` : ""}${touch}`;
};

const elevationSection = (t: DesignTokens) => {
  const entries = Object.entries(t.shadows);
  const users = (k: string) => Object.entries(t.components).filter(([, p]) => p.boxShadow === `{shadows.${k}}`).map(([n]) => n);
  const parts = [
    entries.length
      ? table(["Level", "Value", "Used by"], entries.map(([k, v]) => [ref("shadows", k), code(v), users(k).join(", ") || "other elements"]))
      : "No box-shadow was measured. Separate layers with surface colour and hairline borders.",
  ];
  if (t.zIndex.length) {
    parts.push(`### Stacking order\n\nz-index values in use on visible elements. Closed dialogs and menus are not visible, so they are not listed.\n\n${table(["z-index", "Element", "Position"], t.zIndex.map((z) => [String(z.z), z.el.join(", "), z.position.join(", ")]))}`);
  }
  if (t.opacity.length) parts.push(`Opacity levels in use: ${t.opacity.map(String).join(", ")}.`);
  return parts.join("\n\n");
};

const shapesSection = (t: DesignTokens) => {
  const borders = Object.entries(t.borderWidths);
  return `${table(["Token", "Value", "Seen on"], Object.entries(t.rounded).map(([k, v]) => [ref("rounded", k), v, t.usage.rounded[k]?.join(", ") || "—"]))}${
    borders.length ? `\n\nBorder widths: ${borders.map(([k, v]) => `${ref("borderWidths", k)} ${v}`).join(", ")}.` : ""
  }${isPrimaryPill(t) ? "\n\nMain buttons use `{rounded.full}`: never round them partially." : ""}`;
};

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
        [...durations.map(([k, v]) => [code(`{durations.${k}}`), code(v)]), ...easings.map(([k, v]) => [code(`{easings.${k}}`), code(v)])],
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

const COMPONENT_NOTE: Record<string, string> = {
  "button-primary": "The main action of a screen.",
  "button-primary-sm": "The same action in tighter places such as the navigation.",
  "button-primary-lg": "The same action given more room.",
  "button-secondary": "The most frequent filled or outlined button that does not use the primary colour.",
  "button-tertiary": "The next most frequent button style.",
  "button-text": "Button without fill or border.",
  "button-icon": "Square button that holds an icon only.",
  chip: "Small clickable tag or filter.",
  card: "The most frequent container.",
  "card-alt": "The second most frequent container.",
  input: "Text field at rest.",
  label: "Label of a form field.",
  badge: "Small non-clickable tag.",
  "badge-alt": "The second most frequent tag.",
  navigation: "Header bar. The height is that of the row that holds the menu.",
  "nav-link": "Link in the header.",
  link: "Link in the page content.",
  footer: "Page footer.",
  "footer-link": "Link in the footer.",
};
const PROP_LABEL: Record<string, string> = { typography: "Type", font: "Type", textColor: "Text", backgroundColor: "Background", border: "Border", rounded: "Corners", boxShadow: "Shadow", padding: "Padding", height: "Height", textDecoration: "Decoration" };

/** « {colors.primary} » suivi de sa valeur, pour lire la fiche sans remonter au YAML. */
const resolved = (t: DesignTokens, value: string) => {
  const parts = [...value.matchAll(/\{(\w+)\.([\w-]+)\}/g)].map(([, group, k]) => {
    if (group === "typography") {
      const f = t.typography[k!];
      return f ? `${f.fontFamily} ${f.fontSize}, ${f.fontWeight}` : "";
    }
    const v = (t as unknown as Record<string, Record<string, string>>)[group!]?.[k!] ?? "";
    return v.length > 40 ? "" : v;
  });
  const known = parts.filter(Boolean).join(", ");
  return known ? `${code(value)} (${known})` : code(value);
};

const stateLines = (t: DesignTokens, states: NodeStates | undefined) =>
  (["hover", "active", "focus"] as const)
    .filter((s) => states?.[s])
    .map((s) => `- **${s[0]!.toUpperCase()}${s.slice(1)}:** ${Object.entries(states![s]!).map(([p, v]) => `${p} ${resolved(t, v)}`).join("; ")}`);

const componentsSection = (t: DesignTokens) =>
  Object.entries(t.components)
    .map(([name, props]) => {
      const use = t.componentUse[name];
      const seen = use ? ` Seen ${use.count === 1 ? "once" : `${use.count} times`} on ${plural(use.pages, "page")}; the measured one is ${use.width} × ${use.height}px.` : "";
      return [`### ${name}`, "", `${COMPONENT_NOTE[name] ?? ""}${seen}`, "", ...Object.entries(props).map(([k, v]) => `- **${PROP_LABEL[k] ?? k}:** ${resolved(t, v)}`), ...stateLines(t, t.componentStates[name])].join("\n");
    })
    .join("\n\n") || "No component could be identified.";

const voiceSection = (t: DesignTokens) => {
  const v = t.voice;
  const lines = [v.lang && `- **Language:** ${code(v.lang)}`, v.headings && `- **Headings:** ${v.headings.case}`];
  if (v.buttons) {
    lines.push(`- **Buttons:** ${v.buttons.case}, ${plural(v.buttons.words, "word")} in the median label`);
    if (v.buttons.labels.length) lines.push(`- **Labels seen:** ${v.buttons.labels.map(code).join(", ")}`);
  }
  return `Only what can be counted on the page is listed: tone and terminology need a human reading.\n\n${lines.filter(Boolean).join("\n") || "- Not enough text was measured."}`;
};

const agentSection = (t: DesignTokens) => {
  const c = t.colors;
  const quick = ([
    ["Page background", "canvas"],
    ["Alternate surface", "surface"],
    ["Contrast band", "inverse"],
    ["Headings", "ink"],
    ["Running text", "body"],
    ["Main action", "primary"],
    ["Text on the main action", "on-primary"],
    ["Links", "link"],
    ["Borders", "hairline"],
  ] as const).filter(([, k]) => c[k]);
  const title = Object.keys(t.typography)[0];
  const body = t.typography["body-md"] ? "body-md" : Object.keys(t.typography).find((k) => k.startsWith("body"));
  const describe = (name: string) => Object.entries(t.components[name] ?? {}).map(([k, v]) => `${(PROP_LABEL[k] ?? k).toLowerCase()} ${v}`).join(", ");
  const prompts: string[] = [];
  if (title && body && c.canvas) {
    prompts.push(`Build a hero on {colors.canvas}: title in {typography.${title}}${c.ink ? " and {colors.ink}" : ""}, one paragraph in {typography.${body}}${c.body ? " and {colors.body}" : ""}${t.components["button-primary"] ? ", then one button-primary" : ""}.`);
  }
  if (t.components.card) prompts.push(`Build a card: ${describe("card")}.`);
  if (t.components["button-primary"]) prompts.push(`Build the main button: ${describe("button-primary")}${t.componentStates["button-primary"]?.hover ? ". Add the hover state listed under Components" : ""}.`);
  if (t.components.input) prompts.push(`Build a text field: ${describe("input")}. Keep a visible focus style.`);
  return `### Quick colour reference

${quick.map(([label, k]) => `- ${label}: ${swatch(t, k)}`).join("\n")}

### Example prompts

${prompts.map((p) => `- ${code(p)}`).join("\n") || "- Not enough components were measured."}

### Working rules

1. Change one component at a time and name it as it is named here.
2. Use the token reference, not the raw value, so that a palette change reaches every screen.
3. When a value is missing, take the nearest token from the scale; do not add a new one.
4. Check every new text and background pair at 4.5:1 or more.
5. Compare the result at ${t.breakpoints.length ? list(t.breakpoints.map((b) => `${b.width}px`)) : "mobile and desktop widths"}.`;
};

const dosDonts = (t: DesignTokens) => {
  const dos: string[] = [];
  const donts: string[] = [];
  if (t.colors.primary) {
    dos.push(`Use ${code("{colors.primary}")} only for the main action of a screen and brand moments.`);
    donts.push("Do not introduce another saturated accent: the palette has one call-to-action colour.");
    if (t.colors["on-primary"]) dos.push(`Pair ${ref("colors", "primary")} fills with ${ref("colors", "on-primary")} text.`);
  }
  if (t.fonts.display && t.fonts.body && t.fonts.display !== t.fonts.body) {
    dos.push(`Set headings and buttons in ${t.fonts.display}; set paragraphs in ${t.fonts.body}.`);
    donts.push(`Do not use ${t.fonts.body} for headings.`);
  }
  if (isPrimaryPill(t)) dos.push(`Keep main buttons as ${code("{rounded.full}")} pills.`);
  dos.push(`Snap every spacing value to the ${t.spacingBase}px grid.`);
  if (t.colors.inverse && t.colors["on-inverse"]) dos.push(`On ${ref("colors", "inverse")} bands, set text in ${ref("colors", "on-inverse")}.`);
  if (t.sectionPadding[0]) dos.push(`Pad full-width sections by ${t.sectionPadding[0].px}px unless the section is part of a denser group.`);
  if (t.voice.buttons && t.voice.buttons.case !== "mixed") dos.push(`Write button labels in ${t.voice.buttons.case}, about ${plural(t.voice.buttons.words, "word")} long.`);
  const weights = [...new Set(Object.values(t.typography).map((v) => v.fontWeight))].sort((a, b) => a - b);
  if (weights.length) donts.push(`Do not use font weights other than ${list(weights.map(String))}.`);
  if (["success", "warning", "error", "info"].every((k) => !t.colors[k])) donts.push("Do not reuse the accent colour for errors or success: no status colour was found, so define them first.");
  if (t.colors.primary && t.colors.canvas && contrast(hexToRgba(t.colors.primary), hexToRgba(t.colors.canvas)) < 4.5) donts.push(`Do not set small text in ${ref("colors", "primary")} on ${ref("colors", "canvas")}: it stays under 4.5:1.`);
  if (t.colors.hairline) donts.push(`Do not use ${code("{colors.hairline}")} as a text colour.`);
  donts.push("Do not invent shadow values outside the elevation table.");
  if (t.motion) {
    const m = t.motion;
    if (m.durations.fast || m.durations.base) dos.push(`Time hover and press feedback with ${code(m.durations.fast ? "{durations.fast}" : "{durations.base}")}; keep interface motion under 300ms.`);
    const out = Object.entries(m.easings).find(([k]) => k.startsWith("out"));
    if (out) dos.push(`Ease entering and exiting elements with ${code(`{easings.${out[0]}}`)}.`);
    donts.push("Do not use ease-in curves or `transition: all` on interface elements.");
    if (!m.reducedMotion) donts.push("Do not ship movement without a `prefers-reduced-motion` alternative.");
  }
  const failing = t.contrast.filter((c) => !c.aa && c.fg !== "primary");
  if (failing.length) donts.push(`Do not reuse failing text pairs for long copy (${failing.map((f) => f.label.toLowerCase()).join(", ")}).`);
  return `### Do\n\n${dos.map((d) => `- ${d}`).join("\n")}\n\n### Don't\n\n${donts.map((d) => `- ${d}`).join("\n")}`;
};

const a11ySection = (t: DesignTokens) => (t.contrast.length ? contrastTable(t.contrast) : "Not enough colours to compute contrast.");

/* ---------- Schéma Mermaid ---------- */

/** Composants dessinés, par ordre d'intérêt ; au-delà de cinq, le schéma devient illisible. */
const DIAGRAM_COMPONENTS = ["button-primary", "button-secondary", "card", "input", "navigation", "footer", "badge"];

/** Quels jetons alimentent quels composants, chaque bloc étant peint avec ses couleurs mesurées. */
const diagramSection = (t: DesignTokens) => {
  const names = DIAGRAM_COMPONENTS.filter((n) => t.components[n]).slice(0, 5);
  if (!names.length) return "No component could be identified, so there is nothing to draw.";
  const tokenOf = (value: string | undefined, group: string) => value?.match(new RegExp(`^\\{${group}\\.([\\w-]+)\\}$`))?.[1];
  const hex = (value: string | undefined, fallback: string) => {
    const v = t.colors[tokenOf(value, "colors") ?? ""] ?? value ?? "";
    return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
  };
  const id = (prefix: string, k: string) => `${prefix}_${k.replace(/\W/g, "_")}`;
  const canvas = hex("{colors.canvas}", "#FFFFFF");
  const ink = hex("{colors.ink}", "#111111");
  const line = hex("{colors.body}", ink);
  const colors = new Set<string>();
  const types = new Set<string>();
  const nodes: string[] = [];
  const links: string[] = [];
  const styles: string[] = [];
  const paint = (node: string, fill: string, text: string) => styles.push(`  style ${node} fill:${fill},color:${text},stroke:${line}`);
  for (const name of names) {
    const c = t.components[name]!;
    const node = id("ui", name);
    nodes.push(`    ${node}["${name}"]`);
    paint(node, hex(c.backgroundColor, canvas), hex(c.textColor, ink));
    const color = tokenOf(c.backgroundColor, "colors") ?? tokenOf(c.textColor, "colors");
    if (color && t.colors[color]) {
      colors.add(color);
      links.push(`  ${id("color", color)} --> ${node}`);
    }
    const type = tokenOf(c.typography, "typography");
    if (type && t.typography[type]) {
      types.add(type);
      links.push(`  ${id("type", type)} -.-> ${node}`);
    }
  }
  const colorNodes = [...colors].map((k) => {
    const fill = hex(`{colors.${k}}`, canvas);
    const bg = hexToRgba(fill);
    paint(id("color", k), fill, contrast(WHITE, bg) >= contrast(BLACK, bg) ? "#FFFFFF" : "#000000");
    return `    ${id("color", k)}["${k}<br/>${fill}"]`;
  });
  const typeNodes = [...types].map((k) => {
    const f = t.typography[k]!;
    paint(id("type", k), canvas, ink);
    // Le nom de police vient du site analysé : rien qui puisse fermer le libellé ou le bloc.
    return `    ${id("type", k)}["${k}<br/>${`${f.fontFamily} ${f.fontSize}`.replace(/[^\p{L}\p{N} .,_-]/gu, "")}"]`;
  });
  const group = (key: string, title: string, items: string[]) => (items.length ? [`  subgraph ${key}["${title}"]`, ...items, "  end", `  style ${key} fill:transparent,stroke:${line}`] : []);
  return [
    "How the measured tokens feed the main components. Each block is painted with its measured colours. Solid arrow: colour (the background, or the text when there is no background token). Dashed arrow: typography.",
    "",
    "```mermaid",
    "flowchart LR",
    ...group("colors", "Colors", colorNodes),
    ...group("typography", "Typography", typeNodes),
    ...group("components", "Components", nodes),
    ...links,
    ...styles,
    "```",
    "",
    "The drawing appears on GitHub, GitLab and in any editor that supports Mermaid; elsewhere, paste the block into mermaid.live.",
  ].join("\n");
};

/* ---------- DESIGN.md ---------- */

/** Propriétés de composant admises par le format ; le reste (bordure, ombre, états) vit dans la section Components. */
const COMPONENT_TOKENS = ["backgroundColor", "textColor", "typography", "rounded", "padding", "height"];

const frontComponents = (t: DesignTokens) => {
  const out: Record<string, Record<string, string>> = {};
  for (const [name, props] of Object.entries(t.components)) {
    out[name] = Object.fromEntries(Object.entries(props).filter(([k]) => COMPONENT_TOKENS.includes(k)));
    // Le format décrit un état comme une variante : button-primary-hover.
    for (const [state, s] of Object.entries(t.componentStates[name] ?? {})) {
      const variant = { ...(s["background-color"] ? { backgroundColor: s["background-color"] } : {}), ...(s.color ? { textColor: s.color } : {}) };
      if (Object.keys(variant).length) out[`${name}-${state}`] = variant;
    }
  }
  return out;
};

/** Un jeton de mouvement par usage, d'après la transition la plus fréquente sur ce type d'élément. */
const frontMotion = (t: DesignTokens) => {
  const uses = { "button-state": "button", "link-state": "link", "field-state": "input", "surface-change": "other" } as const;
  return Object.fromEntries(
    Object.entries(uses).flatMap(([name, target]) => {
      const m = t.motion?.transitions.find((x) => x.on.includes(target));
      return m ? [[name, { duration: m.duration, delay: m.delay, timingFunction: m.easing }]] : [];
    }),
  );
};

export const renderDesignMd = (t: DesignTokens) => {
  const front = {
    version: "alpha",
    name: t.name,
    description: t.description,
    source: { url: t.source.url, extractedAt: t.source.extractedAt, pagesAnalyzed: t.source.pagesAnalyzed, pages: t.source.pages, engine: t.source.engine },
    colors: t.colors,
    typography: Object.fromEntries(Object.entries(t.typography).map(([k, { textTransform: _, ...v }]) => [k, v])),
    rounded: t.rounded,
    spacing: t.spacing,
    shadows: t.shadows,
    borderWidths: t.borderWidths,
    opacity: t.opacity,
    zIndex: t.zIndex.map((z) => ({ value: z.z, elements: z.el })),
    themes: { measured: t.theme.measured, [t.theme.measured === "light" ? "dark-derived" : "light-derived"]: t.theme.derived },
    motion: frontMotion(t),
    durations: t.motion?.durations,
    easings: t.motion?.easings,
    components: frontComponents(t),
    breakpoints: t.breakpoints,
  };
  return `---
${yaml(front)}
---

# Design system: ${t.name}

## Overview

${overview(t)}

## Diagram

${diagramSection(t)}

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

## Voice & Content Strategy

${voiceSection(t)}

## Components

${componentsSection(t)}

## Accessibility

${a11ySection(t)}

## Do's and Don'ts

${dosDonts(t)}

## Agent Prompt Guide

${agentSection(t)}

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
