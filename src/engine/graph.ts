/**
 * Quels jetons mesurés alimentent quels composants. Sert au schéma Mermaid du
 * DESIGN.md et au dessin de la page de résultat, pour qu'ils disent la même chose.
 */
import { BLACK, contrast, hexToRgba, WHITE } from "./color";
import type { DesignTokens } from "./types";

export type GraphNode = { id: string; name: string; detail?: string[]; fill: string; text: string };
export type TokenGraph = {
  colors: GraphNode[];
  types: GraphNode[];
  components: GraphNode[];
  links: { from: string; to: string; kind: "color" | "type" }[];
  canvas: string;
  line: string;
};

/** Composants dessinés, par ordre d'intérêt ; au-delà de cinq, le schéma devient illisible. */
const SHOWN = ["button-primary", "button-secondary", "card", "input", "navigation", "footer", "badge"];

export const tokenGraph = (t: DesignTokens): TokenGraph => {
  const tokenOf = (value: string | undefined, group: string) => value?.match(new RegExp(`^\\{${group}\\.([\\w-]+)\\}$`))?.[1];
  const hex = (value: string | undefined) => {
    const v = t.colors[tokenOf(value, "colors") ?? ""] ?? value ?? "";
    return /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
  };
  const id = (prefix: string, k: string) => `${prefix}_${k.replace(/\W/g, "_")}`;
  const canvas = hex("{colors.canvas}") ?? "#FFFFFF";
  const ink = hex("{colors.ink}") ?? "#111111";
  const colors = new Set<string>();
  const types = new Set<string>();
  const links: TokenGraph["links"] = [];
  const components = SHOWN.filter((n) => t.components[n])
    .slice(0, 5)
    .map((name) => {
      const c = t.components[name]!;
      const to = id("ui", name);
      const color = tokenOf(c.backgroundColor, "colors") ?? tokenOf(c.textColor, "colors");
      if (color && t.colors[color]) {
        colors.add(color);
        links.push({ from: id("color", color), to, kind: "color" });
      }
      const type = tokenOf(c.typography, "typography");
      if (type && t.typography[type]) {
        types.add(type);
        links.push({ from: id("type", type), to, kind: "type" });
      }
      const fill = hex(c.backgroundColor) ?? canvas;
      const text = hex(c.textColor) ?? ink;
      // Sans fond mesuré, un texte clair prévu pour une bande sombre disparaîtrait sur le fond de page.
      const lost = !hex(c.backgroundColor) && contrast(hexToRgba(text), hexToRgba(fill)) < 3;
      return { id: to, name, fill, text: lost ? ink : text };
    });
  return {
    colors: [...colors].map((k) => {
      const fill = hex(`{colors.${k}}`) ?? canvas;
      const bg = hexToRgba(fill);
      return { id: id("color", k), name: k, detail: [fill], fill, text: contrast(WHITE, bg) >= contrast(BLACK, bg) ? "#FFFFFF" : "#000000" };
    }),
    types: [...types].map((k) => ({ id: id("type", k), name: k, detail: [t.typography[k]!.fontFamily, t.typography[k]!.fontSize], fill: canvas, text: ink })),
    components,
    links,
    canvas,
    line: hex("{colors.body}") ?? ink,
  };
};
