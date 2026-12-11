import { describe, expect, it } from "vitest";
import { analyze } from "../src/engine/analyze";
import { contrast, parseColor, toHex } from "../src/engine/color";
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
  it("produit des exports valides", () => {
    expect(files["tokens.css"]).toContain("--color-primary: #B7481F;");
    expect(() => JSON.parse(files["tokens.json"])).not.toThrow();
    expect(files["DESIGN-SYSTEM.md"]).toContain("# Design system");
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
