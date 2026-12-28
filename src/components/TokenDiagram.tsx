import { useRef } from "react";
import { Image } from "lucide-react";
import { tokenGraph, type GraphNode } from "@/engine/graph";
import type { DesignTokens } from "@/engine/types";
import { useT } from "@/i18n";
import { KzButton } from "./kz";

const W = 320;
const H = 44;
const GAP = 12;
const PAD = 6;
const LEFT = 132;
const RIGHT = 114;
const FONT = "system-ui, sans-serif";

const cut = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

/**
 * Le dessin est repris tel quel dans un canvas : la politique de sécurité du
 * site (img-src 'self') interdit de passer par une image data: ou blob:.
 */
const downloadPng = (svg: SVGSVGElement, name: string) => {
  const { width, height } = svg.viewBox.baseVal;
  const canvas = document.createElement("canvas");
  canvas.width = width * 4;
  canvas.height = height * 4;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(4, 4);
  ctx.textAlign = "center";
  svg.querySelectorAll<SVGElement>("rect, path, text").forEach((el) => {
    const a = (k: string) => el.getAttribute(k) ?? "";
    ctx.fillStyle = a("fill");
    if (el.tagName === "text") {
      ctx.font = `${a("font-weight") || 400} ${a("font-size")}px ${FONT}`;
      ctx.fillText(el.textContent ?? "", +a("x"), +a("y"));
      return;
    }
    const path = new Path2D(el.tagName === "path" ? a("d") : undefined);
    if (el.tagName === "rect") path.roundRect(+a("x"), +a("y"), +a("width"), +a("height"), +a("rx"));
    if (a("fill") !== "none") ctx.fill(path);
    if (a("stroke")) {
      ctx.strokeStyle = a("stroke");
      ctx.setLineDash(a("stroke-dasharray").split(" ").filter(Boolean).map(Number));
      ctx.stroke(path);
    }
  });
  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }, "image/png");
};

/** Le schéma « Diagram » du DESIGN.md, dessiné sans charger Mermaid. */
export const TokenDiagram = ({ tokens }: { tokens: DesignTokens }) => {
  const r = useT().gen.result;
  const ref = useRef<SVGSVGElement>(null);
  const g = tokenGraph(tokens);
  if (!g.components.length) return null;

  const left = [...g.colors, ...g.types];
  const rows = Math.max(left.length, g.components.length);
  const height = PAD * 2 + rows * H + (rows - 1) * GAP;
  const place = (nodes: GraphNode[]) => {
    const step = (height - PAD * 2) / nodes.length;
    return new Map(nodes.map((n, i) => [n.id, PAD + step * i + (step - H) / 2]));
  };
  const leftY = place(left);
  const rightY = place(g.components);
  /** Chaque flèche a son propre point d'attache sur le bord du bloc. */
  const port = (side: "from" | "to", i: number) => {
    const node = g.links[i]![side];
    const same = g.links.flatMap((l, j) => (l[side] === node ? [j] : []));
    return (side === "from" ? leftY : rightY).get(node)! + (H * (same.indexOf(i) + 1)) / (same.length + 1);
  };

  const box = (n: GraphNode, x: number, y: number, w: number) => {
    const detail = n.detail && cut(n.detail.length > 1 ? `${cut(n.detail[0]!, 17)} ${n.detail[1]}` : n.detail[0]!, 24);
    return (
      <g key={n.id} textAnchor="middle" fontFamily={FONT}>
        <rect x={x} y={y} width={w} height={H} rx="8" fill={n.fill} stroke={g.line} />
        <text x={x + w / 2} y={y + (detail ? 19 : 26)} fill={n.text} fontSize="12" fontWeight="600">
          {cut(n.name, 18)}
        </text>
        {detail && (
          <text x={x + w / 2} y={y + 34} fill={n.text} fontSize="11">
            {detail}
          </text>
        )}
      </g>
    );
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-kz-mono text-kz-label text-kz-muted">{r.diagram}</h3>
        <KzButton variant="ghost" size="sm" onClick={() => ref.current && downloadPng(ref.current, `diagram-${tokens.name}.png`)}>
          <Image className="h-4 w-4" aria-hidden="true" /> {r.diagramPng}
        </KzButton>
      </div>
      <svg ref={ref} viewBox={`0 0 ${W} ${height}`} className="mx-auto h-auto w-full max-w-[560px] rounded-xl border border-border" role="img" aria-label={r.diagramAlt(g.links.map((l) => `${left.find((n) => n.id === l.from)!.name} → ${g.components.find((n) => n.id === l.to)!.name}`).join(", "))}>
        <rect x="0" y="0" width={W} height={height} fill={g.canvas} />
        {g.links.map((l, i) => {
          const y1 = port("from", i);
          const y2 = port("to", i);
          const x1 = PAD + LEFT;
          const x2 = W - PAD - RIGHT;
          const mid = (x1 + x2) / 2;
          return (
            <g key={`${l.from}-${l.to}`}>
              <path d={`M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2 - 6} ${y2}`} fill="none" stroke={g.line} strokeDasharray={l.kind === "type" ? "3 3" : undefined} />
              <path d={`M${x2 - 7} ${y2 - 4}v8l7 -4z`} fill={g.line} />
            </g>
          );
        })}
        {left.map((n) => box(n, PAD, leftY.get(n.id)!, LEFT))}
        {g.components.map((n) => box(n, W - PAD - RIGHT, rightY.get(n.id)!, RIGHT))}
      </svg>
      <p className="mx-auto mt-3 max-w-[560px] text-sm text-kz-muted">{r.diagramNote}</p>
    </div>
  );
};
