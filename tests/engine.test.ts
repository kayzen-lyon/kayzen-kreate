import { describe, expect, it } from "vitest";
import { analyze, cleanShadow } from "../src/engine/analyze";
import { contrast, parseColor, toHex } from "../src/engine/color";
import { diagramSlug, renderDiagramProfile } from "../src/engine/diagram-profile";
import { classifyEasing, reviewMotion } from "../src/engine/motion";
import { mergeCaptures, pickPages } from "../src/engine/pages";
import { renderAll } from "../src/engine/render";
import type { RawCapture, RawNode, RawStyle } from "../src/engine/types";
import { checkUrl } from "../src/engine/validate-url";

const style = (o: Partial<RawStyle>): RawStyle => ({
  color: "rgb(31, 41, 55)",
  backgroundColor: "rgba(0, 0, 0, 0)",
  fontFamily: "Outfit, sans-serif",
  fontSize: "16px",
  fontWeight: "400",
  lineHeight: "26.4px",
  letterSpacing: "normal",
  textTransform: "none",
  textDecorationLine: "none",
  borderRadius: "0px",
  borderWidth: "0px",
  borderColor: "rgb(0, 0, 0)",
  borderStyle: "none",
  boxShadow: "none",
  padding: "0px 0px 0px 0px",
  width: 300,
  height: 40,
  ...o,
});
const node = (kind: RawNode["kind"], s: Partial<RawStyle>, text = "Lorem ipsum dolor"): RawNode => ({ kind, tag: kind.startsWith("h") ? kind : "p", text, backdrop: "rgb(255, 255, 255)", s: style(s) });

const capture: RawCapture = {
  url: "https://www.exemple.fr/",
  title: "Exemple",
  description: "Site d'exemple",
  lang: "fr",
  viewport: { width: 1440, height: 900 },
  canvas: "rgb(255, 255, 255)",
  rootVars: { "--brand": "#b7481f" },
  fonts: ["Outfit"],
  mediaWidths: [768, 1024],
  nodes: [
    node("h1", { fontSize: "68px", fontWeight: "800", lineHeight: "72px", letterSpacing: "-1.9px" }, "Titre principal"),
    node("h2", { fontSize: "36px", fontWeight: "700", lineHeight: "40px" }, "Section"),
    node("body", { color: "rgb(88, 100, 116)", fontFamily: "\"Plus Jakarta Sans\", sans-serif" }, "Un long paragraphe de texte courant"),
    node("body", { color: "rgb(88, 100, 116)", fontFamily: "\"Plus Jakarta Sans\", sans-serif" }, "Un autre paragraphe"),
    node("button", { backgroundColor: "rgb(183, 72, 31)", color: "rgb(255, 255, 255)", borderRadius: "9999px", height: 56, fontWeight: "600" }, "Lancer"),
    node("card", { backgroundColor: "rgb(242, 245, 247)", borderRadius: "12px", width: 400, height: 300 }, ""),
  ],
  colors: [
    { color: "rgb(255, 255, 255)", weight: 5000, use: "bg", backdrop: "rgb(255, 255, 255)" },
    { color: "rgb(31, 41, 55)", weight: 200, use: "text", backdrop: "rgb(255, 255, 255)" },
    { color: "rgb(88, 100, 116)", weight: 400, use: "text", backdrop: "rgb(255, 255, 255)" },
    { color: "rgb(183, 72, 31)", weight: 300, use: "bg", backdrop: "rgb(255, 255, 255)" },
    { color: "rgb(242, 245, 247)", weight: 900, use: "bg", backdrop: "rgb(255, 255, 255)" },
    { color: "rgb(224, 229, 235)", weight: 80, use: "border", backdrop: "rgb(255, 255, 255)" },
  ],
  spacing: [4, 8, 8, 16, 16, 16, 24, 24, 24, 32, 32, 32, 8, 4, 4, 12, 12, 12, 20, 20, 20],
  responsive: [{ width: 375, headingPx: 36, bodyPx: 16, containerWidth: 343, paddingX: 16, navLinksVisible: 1, menuToggleVisible: true }],
};

describe("couleurs", () => {
  it("lit rgb, rgba, hex et oklch", () => {
    expect(toHex(parseColor("rgb(183, 72, 31)")!)).toBe("#B7481F");
    expect(parseColor("rgba(0, 0, 0, 0)")!.a).toBe(0);
    expect(toHex(parseColor("#fff")!)).toBe("#FFFFFF");
    expect(toHex(parseColor("oklch(1 0 0)")!)).toBe("#FFFFFF");
    expect(parseColor("transparent")).toBeNull();
    expect(toHex(parseColor("lch(100 0 0)")!)).toBe("#FFFFFF");
    expect(toHex(parseColor("lab(54.29 80.81 69.89)")!)).toBe("#FF0000");
  });
  it("calcule le contraste WCAG", () => {
    expect(Math.round(contrast(parseColor("#000")!, parseColor("#fff")!))).toBe(21);
  });
});

describe("analyse", () => {
  const t = analyze(capture, new Date("2026-12-03"));
  it("nomme les rôles de couleur", () => {
    expect(t.colors.primary).toBe("#B7481F");
    expect(t.colors["on-primary"]).toBe("#FFFFFF");
    expect(t.colors.canvas).toBe("#FFFFFF");
    expect(t.colors.ink).toBe("#1F2937");
    expect(t.colors.body).toBe("#586474");
    expect(t.colors.surface).toBe("#F2F5F7");
    expect(t.colors.hairline).toBe("#E0E5EB");
  });
  it("construit l'échelle typographique", () => {
    expect(t.typography["display-xl"]).toMatchObject({ fontFamily: "Outfit", fontSize: "68px", fontWeight: 800, letterSpacing: "-1.9px" });
    expect(t.typography["heading-xl"]?.fontSize).toBe("36px");
    expect(t.fonts).toMatchObject({ display: "Outfit", body: "Plus Jakarta Sans" });
  });
  it("relie le bouton principal aux jetons", () => {
    expect(t.components["button-primary"]).toMatchObject({ backgroundColor: "{colors.primary}", textColor: "{colors.on-primary}", rounded: "{rounded.full}" });
    expect(t.rounded).toMatchObject({ none: "0px", full: "9999px" });
  });
  it("détecte la base d'espacement", () => {
    expect(t.spacingBase).toBe(4);
    expect(t.spacing.xxs).toBe("4px");
  });
});

describe("rendu", () => {
  const files = renderAll(analyze(capture, new Date("2026-12-03")));
  it("écrit un DESIGN.md au format Google", () => {
    const md = files["DESIGN.md"];
    expect(md.startsWith("---\nversion: alpha\nname: exemple.fr\n")).toBe(true);
    expect(md).toContain('  primary: "#B7481F"');
    expect(md).toContain("## Colors");
    expect(md).toContain("## Do's and Don'ts");
  });
  it("dessine les jetons et les composants mesurés", () => {
    const md = files["DESIGN.md"];
    const diagram = md.match(/## Diagram[\s\S]*?```mermaid\n([\s\S]*?)\n```/)![1]!;
    expect(diagram).toContain('color_primary["primary<br/>#B7481F"]');
    expect(diagram).toContain("color_primary --> ui_button_primary");
    expect(diagram).toContain("style ui_button_primary fill:#B7481F,color:#FFFFFF");
  });
  it("ne laisse pas un nom de police casser le schéma", () => {
    const t = analyze(capture);
    for (const f of Object.values(t.typography)) f.fontFamily = 'X"]\n```\n<script>';
    const diagram = renderAll(t)["DESIGN.md"].match(/```mermaid\n([\s\S]*?)\n```/)![1]!;
    expect(diagram).toMatch(/\["[\w-]+<br\/>Xscript \d+px"\]/);
  });
  it("produit des exports valides", () => {
    expect(files["tokens.css"]).toContain("--color-primary: #B7481F;");
    expect(() => JSON.parse(files["tokens.json"])).not.toThrow();
    expect(files["DESIGN-SYSTEM.md"]).toContain("# Design system");
  });
});

describe("plusieurs pages", () => {
  const at = (paths: string[]) => paths.map((p) => `https://www.exemple.fr${p}`);
  it("prend une page par rubrique et écarte les doublons, les comptes et les fichiers", () => {
    const links = at(["/", "/home", "/blog/a", "/blog/b", "/login", "/cgv", "/plaquette.pdf", "/tarifs/", "/tarifs", "/contact"]);
    expect(pickPages(links, "https://www.exemple.fr/")).toEqual(at(["/blog/a", "/tarifs/", "/contact"]));
  });
  it("reste dans la langue de la page demandée", () => {
    expect(pickPages(at(["/fr", "/pricing", "/en/pricing"]), "https://www.exemple.fr/en")).toEqual(at(["/en/pricing"]));
  });
  it("réunit les éléments et garde la page demandée comme référence", () => {
    const { responsive: _, ...extra } = capture;
    const m = mergeCaptures(capture, [{ ...extra, url: "https://www.exemple.fr/tarifs", title: "Tarifs", canvas: "rgb(0, 0, 0)" }, { ...extra }]);
    expect(m.pages).toEqual(at(["/", "/tarifs"]));
    expect(m).toMatchObject({ title: "Exemple", canvas: "rgb(255, 255, 255)" });
    expect(analyze(m).componentUse["button-primary"]).toMatchObject({ count: 2, pages: 2 });
  });
});

describe("composants, états et thème déduit", () => {
  const blue = (zone: RawNode["zone"], color: string, text: string): RawNode => ({ ...node("link", { color }, text), tag: "a", zone });
  const button = capture.nodes.find((n) => n.kind === "button")!;
  const cookie: RawNode = { ...node("button", { backgroundColor: "rgb(0, 128, 0)", color: "rgb(255, 255, 255)", height: 60, width: 900 }, "Tout accepter"), zone: "overlay" };
  const t = analyze({
    ...capture,
    nodes: [
      ...capture.nodes.filter((n) => n !== button),
      { ...button, states: { hover: { "background-color": "rgb(150, 50, 20)" } } },
      cookie,
      cookie,
      blue("footer", "rgb(200, 200, 200)", "Mentions du pied de page"),
      blue("footer", "rgb(200, 200, 200)", "Plan du site"),
      blue("main", "rgb(0, 90, 200)", "Lire"),
    ],
  });
  it("prend la couleur des liens dans le contenu et ignore le bandeau de cookies", () => {
    expect(t.colors.link).toBe("#005AC8");
    expect(t.colors.primary).toBe("#B7481F");
    expect(t.voice.buttons?.labels).not.toContain("Tout accepter");
  });
  it("garde l'état survol du bouton", () => {
    expect(t.componentStates["button-primary"]?.hover?.["background-color"]).toBe("#963214");
    expect(renderAll(t)["DESIGN.md"]).toContain("button-primary-hover:");
  });
  it("prend un bouton noir comme action principale plutôt qu'une couleur vue ailleurs", () => {
    const black = { ...button, s: { ...button.s, backgroundColor: "rgb(10, 10, 10)" } };
    expect(analyze({ ...capture, nodes: capture.nodes.map((n) => (n === button ? black : n)) }).colors.primary).toBe("#0A0A0A");
  });
  it("déduit un thème opposé lisible", () => {
    expect(t.theme.measured).toBe("light");
    const c = (k: string) => parseColor(t.theme.derived[k]!)!;
    for (const k of ["ink", "body", "link"]) expect(contrast(c(k), c("canvas")), k).toBeGreaterThanOrEqual(4.5);
  });
  it("retire les couches d'ombre transparentes", () => {
    expect(cleanShadow("rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 4px 8px 0px")).toBe("rgba(0, 0, 0, 0.1) 0px 4px 8px 0px");
  });
  it("n'écrit que des références de jetons qui existent dans l'en-tête", () => {
    const front = renderAll(t)["DESIGN.md"].split("\n---\n")[0]!;
    const refs = [...front.matchAll(/\{([a-z]+)\.([a-z0-9-]+)\}/gi)];
    expect(refs.length).toBeGreaterThan(5);
    for (const [ref, group, key] of refs) expect(front, ref).toMatch(new RegExp(`\\n${group}:\\n(?: .*\\n)*? {2}"?${key}"?:`));
  });
});

describe("profil diagram-design", () => {
  const tokens = analyze(capture, new Date("2026-12-03"));
  const roles = (md: string) =>
    Object.fromEntries([...md.matchAll(/^\| `([a-z0-9-]+)` \| [^|]+ \| `([^`]+)` \| `([^`]+)` \|$/gm)].map((m) => [m[1]!, { light: m[2]!, dark: m[3]! }]));
  const cases: [string, Record<string, string>][] = [
    ["site clair", tokens.colors],
    ["site sombre", { primary: "#5E6AD2", canvas: "#08090A", ink: "#F7F8F8", body: "#8A8F98" }],
    ["accent trop pâle", { primary: "#FFE600", canvas: "#FFFFFF", ink: "#000000" }],
    ["fond moyen", { primary: "#808080", canvas: "#777777", ink: "#7A7A7A" }],
    ["titres illisibles sur le fond", { canvas: "#FFFFFF", ink: "#FFFFFF", inverse: "#0D1738" }],
    ["fond seul", { canvas: "#FFFFFF" }],
  ];
  it.each(cases)("%s : tout texte atteint 4,5:1 dans les deux thèmes", (_, colors) => {
    const md = renderDiagramProfile({ ...tokens, colors });
    const r = roles(md);
    expect(md).not.toMatch(/\{\{|undefined|NaN/);
    for (const skin of ["light", "dark"] as const)
      for (const k of ["ink", "muted", "soft", "accent", "link"]) expect(contrast(parseColor(r[k]![skin])!, parseColor(r.paper![skin])!), `${skin} ${k}`).toBeGreaterThanOrEqual(4.5);
  });
  it("garde les valeurs mesurées et signale les corrections", () => {
    const md = renderDiagramProfile(tokens);
    expect(md.startsWith("<!-- diagram-design-profile\nname: exemple.fr\nslug: exemple-fr\nsource-url: https://www.exemple.fr/\n")).toBe(true);
    expect(roles(md)).toMatchObject({ accent: { light: "#b7481f" }, paper: { light: "#fafaf7" }, ink: { light: "#1f2937" } });
    expect(md).toContain("pure white is avoided");
  });
  it("met la couleur d'un site sombre dans le thème sombre", () => {
    expect(roles(renderDiagramProfile({ ...tokens, colors: cases[1]![1] })).paper!.dark).toBe("#08090a");
  });
  it("reprend les polices Google et remplace les autres", () => {
    const md = renderDiagramProfile({ ...tokens, fonts: { display: "sohne-var", body: "__Inter_a1b2c3", loaded: [] } });
    expect(md).toContain("| `title` | Instrument Serif |");
    expect(md).toContain("| `node-name` | Inter |");
    expect(md).toContain("family=Inter:wght@400;500;600;700");
    expect(md).toContain("use the families in the Typography table for every role");
    expect(md).not.toContain("retain Instrument Serif");
  });
  it("ne laisse pas un nom de police ou de domaine casser le fichier", () => {
    const md = renderDiagramProfile({ ...tokens, source: { ...tokens.source, url: "https://xn--caf-dma.fr/" }, fonts: { display: "A`\n| x | --> <b>", body: null, loaded: [] } });
    expect(md.match(/-->/g)).toHaveLength(1);
    expect(md).not.toContain("<b>");
    expect(diagramSlug("xn--caf-dma.fr")).toMatch(/^[a-z0-9][a-z0-9-]{0,63}$/);
  });
});

describe("validation d'URL", () => {
  it("accepte un domaine public et ajoute https", () => {
    expect(checkUrl("exemple.fr")).toEqual({ ok: true, url: "https://exemple.fr/" });
  });
  it.each(["http://localhost:3000", "http://127.0.0.1", "http://192.168.1.10", "file:///etc/passwd", "http://[::1]/", "http://intranet", "https://exemple.fr:8080", "http://0x7f.1", "http://203.0.113.5", "http://user:pw@exemple.fr"])("refuse %s", (u) => {
    expect(checkUrl(u).ok).toBe(false);
  });
});

describe("mouvement", () => {
  const motion: NonNullable<RawCapture["motion"]> = {
    transitions: [
      { property: "background-color", durationMs: 150, delayMs: 0, easing: "ease", target: "button", count: 6 },
      { property: "transform", durationMs: 200, delayMs: 0, easing: "cubic-bezier(0.23, 1, 0.32, 1)", target: "button", count: 4 },
      { property: "all", durationMs: 500, delayMs: 0, easing: "ease-in", target: "link", count: 3 },
      { property: "height", durationMs: 300, delayMs: 0, easing: "ease-in-out", target: "other", count: 1 },
    ],
    animations: [{ name: "pop", durationMs: 400, easing: "ease-out", iterations: "infinite", target: "other", count: 1 }],
    keyframes: [{ name: "pop", css: "@keyframes pop { 0% { transform: scale(0); } 100% { transform: scale(1); } }" }],
    gradients: [{ value: "linear-gradient(90deg, rgb(255, 0, 0), rgb(0, 0, 255))", count: 2 }],
    stateRules: [{ state: "hover", selector: ".btn:hover", declarations: "background-color: red;" }],
    reducedMotion: false,
    scripted: [],
    scrollBehavior: "smooth",
  };
  const t = analyze({ ...capture, motion }, new Date("2026-12-03"));

  it("classe les courbes", () => {
    expect(classifyEasing("ease-out")).toBe("out");
    expect(classifyEasing("ease-in")).toBe("in");
    expect(classifyEasing("cubic-bezier(0.23, 1, 0.32, 1)")).toBe("out");
    expect(classifyEasing("cubic-bezier(0.77, 0, 0.175, 1)")).toBe("in-out");
    expect(classifyEasing("linear")).toBe("linear");
    expect(classifyEasing("steps(4, end)")).toBe("steps");
    expect(classifyEasing("cubic-bezier(0.34, 1.56, 0.64, 1)")).toBe("overshoot");
  });

  it("produit des jetons de durée et de courbe", () => {
    expect(Object.values(t.motion!.durations)).toEqual(["150ms", "200ms", "300ms", "500ms"]);
    expect(t.motion!.easings.default).toBe("ease");
    expect(t.motion!.easings.out).toBe("cubic-bezier(0.23, 1, 0.32, 1)");
  });

  it("signale les écarts aux standards", () => {
    const ids = (level: string) => t.motion!.review.filter((f) => f.level === level).map((f) => f.id);
    expect(ids("warn")).toEqual(expect.arrayContaining(["ease-in", "ui-duration", "transition-all", "layout-properties", "scale-zero", "reduced-motion"]));
    expect(ids("info")).toContain("press-feedback");
  });

  it("reconnaît une page propre", () => {
    const clean = reviewMotion({ ...motion, transitions: motion.transitions.slice(0, 2), keyframes: [], animations: [], reducedMotion: true, stateRules: [{ state: "active", selector: ".btn:active", declarations: "transform: scale(0.97);" }] });
    expect(clean.every((f) => f.level !== "warn")).toBe(true);
    expect(clean.map((f) => f.id)).toEqual(expect.arrayContaining(["ease-in", "ui-duration", "reduced-motion", "press-feedback"]));
  });

  it("écrit le mouvement dans tous les fichiers", () => {
    const files = renderAll(t);
    expect(files["DESIGN.md"]).toContain("## Motion");
    expect(files["DESIGN.md"]).toContain("### Motion review");
    expect(files["DESIGN.md"]).toMatch(/\nmotion:\n {2}button-state:\n {4}duration: "150ms"\n {4}delay: "0ms"\n {4}timingFunction: ease\n/);
    expect(files["tokens.css"]).toContain("--duration-fast: 150ms;");
    expect(files["tokens.css"]).toContain("--ease-out: cubic-bezier(0.23, 1, 0.32, 1);");
    expect(files["tailwind.theme.js"]).toContain("transitionTimingFunction");
    const dtcg = JSON.parse(files["tokens.json"]);
    expect(dtcg.easing.out).toMatchObject({ $type: "cubicBezier", $value: [0.23, 1, 0.32, 1] });
    expect(dtcg.duration.fast.$value).toEqual({ value: 150, unit: "ms" });
  });

  it("reste compatible avec une capture sans mouvement", () => {
    expect(analyze(capture).motion).toBeUndefined();
    expect(renderAll(analyze(capture))["DESIGN.md"]).toContain("Motion was not measured");
  });
});
