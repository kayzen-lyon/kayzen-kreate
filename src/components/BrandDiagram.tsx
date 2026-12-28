import { useI18n } from "@/i18n";

/** Couleurs du profil diagram-design de kayzen-lyon.com, telles que l'outil les écrit. */
const SKINS = {
  light: { paper: "#fafaf7", ink: "#1f3b61", muted: "#586474", accent: "#b7481f", tint: "rgba(183,72,31,0.08)", node: "#ffffff" },
  dark: { paper: "#132944", ink: "#fafaf7", muted: "#c0c6ca", accent: "#cb7b5e", tint: "rgba(203,123,94,0.10)", node: "rgba(250,250,247,0.05)" },
};

/** x, y, largeur ; tous les blocs font 56 de haut. Le troisième porte l'accent. */
const BOXES = [
  [72, 16, 216],
  [40, 104, 280],
  [40, 192, 280],
  [12, 296, 160],
  [188, 296, 160],
  [12, 384, 160],
  [188, 384, 160],
] as const;

/** Tracé, puis x et y de la pointe. */
const LINKS = [
  ["M180 72V98", 180, 98],
  ["M180 160V186", 180, 186],
  ["M132 248V264Q132 272 124 272H100Q92 272 92 280V290", 92, 290],
  ["M228 248V264Q228 272 236 272H260Q268 272 268 280V290", 268, 290],
  ["M92 352V378", 92, 378],
  ["M268 352V378", 268, 378],
] as const;

/** Schéma du trajet d'une adresse, dessiné dans un des deux thèmes du profil. */
export const BrandDiagram = ({ skin }: { skin: keyof typeof SKINS }) => {
  const d = useI18n().t.home.diagram;
  const c = SKINS[skin];
  return (
    <figure className="grid content-start gap-3">
      <svg viewBox="0 0 360 456" className="h-auto w-full rounded-2xl border border-border" role="img" aria-label={`${d.alt} ${d.skins[skin]}.`}>
        {/* Un attribut style serait bloqué par la politique de sécurité dans la page prérendue. */}
        <rect width="360" height="456" fill={c.paper} />
        {LINKS.map(([path, x, y]) => (
          <g key={path}>
            <path d={path} fill="none" stroke={c.muted} strokeWidth="1.2" />
            <path d={`M${x - 4} ${y - 1}h8l-4 7z`} fill={c.muted} />
          </g>
        ))}
        {BOXES.map(([x, y, w], i) => (
          <g key={i} textAnchor="middle">
            <rect x={x} y={y} width={w} height="56" rx="8" fill={i === 2 ? c.tint : c.node} stroke={i === 2 ? c.accent : c.ink} />
            <text x={x + w / 2} y={y + 25} fill={c.ink} className="font-kz-display" fontSize="15" fontWeight="600">
              {d.nodes[i]![0]}
            </text>
            <text x={x + w / 2} y={y + 43} fill={c.muted} fontSize="12">
              {d.nodes[i]![1]}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="text-sm text-kz-muted">{d.skins[skin]}</figcaption>
    </figure>
  );
};
