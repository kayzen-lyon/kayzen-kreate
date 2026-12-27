/** Données brutes relevées dans la page, puis jetons produits par l'analyse. */

export type NodeKind =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "body"
  | "small"
  | "link"
  | "button"
  | "input"
  | "card"
  | "badge"
  | "header"
  | "footer";

export type RawStyle = {
  color: string;
  backgroundColor: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  letterSpacing: string;
  textTransform: string;
  textDecorationLine: string;
  borderRadius: string;
  borderWidth: string;
  borderColor: string;
  borderStyle: string;
  boxShadow: string;
  padding: string;
  width: number;
  height: number;
};

export type RawNode = {
  kind: NodeKind;
  tag: string;
  text: string;
  /** Fond effectivement visible derrière l'élément (premier ancêtre opaque). */
  backdrop: string;
  s: RawStyle;
};

export type ColorUse = { color: string; weight: number; use: "text" | "bg" | "border"; backdrop: string };

export type ResponsiveSample = {
  width: number;
  headingPx: number | null;
  bodyPx: number | null;
  containerWidth: number | null;
  paddingX: number | null;
  navLinksVisible: number;
  menuToggleVisible: boolean;
};

/** Rôle de l'élément qui porte une transition ou une animation. */
export type MotionTarget = "button" | "link" | "input" | "other";

/** Transitions, animations et dégradés relevés dans la page (regroupés sur place). */
export type RawMotion = {
  /** Une ligne par combinaison propriété × durée × courbe × délai. */
  transitions: { property: string; durationMs: number; delayMs: number; easing: string; target: MotionTarget; count: number }[];
  animations: { name: string; durationMs: number; easing: string; iterations: string; target: MotionTarget; count: number }[];
  /** Règles @keyframes réellement utilisées (texte CSS tronqué). */
  keyframes: { name: string; css: string }[];
  gradients: { value: string; count: number }[];
  /** Règles CSS qui ciblent :hover, :active ou :focus-visible. */
  stateRules: { state: "hover" | "active" | "focus-visible"; selector: string; declarations: string }[];
  /** Une règle @media (prefers-reduced-motion) existe dans les feuilles lisibles. */
  reducedMotion: boolean;
  /** Animations lancées par script (Web Animations API, bibliothèques) au moment de la mesure. */
  scripted: { durationMs: number; easing: string; iterations: string }[];
  scrollBehavior: string;
};

export type RawCapture = {
  url: string;
  title: string;
  description: string;
  lang: string;
  viewport: { width: number; height: number };
  canvas: string;
  rootVars: Record<string, string>;
  fonts: string[];
  mediaWidths: number[];
  nodes: RawNode[];
  colors: ColorUse[];
  spacing: number[];
  responsive: ResponsiveSample[];
  /** Absent des captures antérieures à la version 0.2 du moteur. */
  motion?: RawMotion;
};

export type TypeToken = {
  fontFamily: string;
  fontSize: string;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: string;
  textTransform?: string;
};

export type ContrastCheck = { label: string; fg: string; bg: string; ratio: number; aa: boolean; aaLarge: boolean; aaa: boolean };

export type MotionFinding = {
  id: string;
  /** warn : écart à corriger ; info : à savoir ; pass : contrôle réussi. */
  level: "warn" | "info" | "pass";
  message: string;
  evidence?: string;
};

export type MotionTokens = {
  durations: Record<string, string>;
  easings: Record<string, string>;
  transitions: { property: string; duration: string; delay: string; easing: string; on: MotionTarget[]; count: number }[];
  animations: { name: string; duration: string; easing: string; iterations: string; keyframes?: string }[];
  gradients: string[];
  states: { state: "hover" | "active" | "focus-visible"; selector: string; declarations: string }[];
  reducedMotion: boolean;
  scripted: number;
  scrollBehavior: string;
  review: MotionFinding[];
};

export type DesignTokens = {
  name: string;
  description: string;
  source: { url: string; title: string; extractedAt: string; pagesAnalyzed: number; engine: string };
  colors: Record<string, string>;
  colorNotes: Record<string, string>;
  typography: Record<string, TypeToken>;
  fonts: { display: string | null; body: string | null; loaded: string[] };
  rounded: Record<string, string>;
  spacing: Record<string, string>;
  spacingBase: number;
  shadows: Record<string, string>;
  components: Record<string, Record<string, string>>;
  breakpoints: ResponsiveSample[];
  mediaWidths: number[];
  rootVars: Record<string, string>;
  contrast: ContrastCheck[];
  /** Absent des résultats antérieurs à la version 0.2 du moteur. */
  motion?: MotionTokens;
  gaps: string[];
};

export type GeneratedFiles = {
  "DESIGN.md": string;
  "tokens.css": string;
  "tailwind.theme.js": string;
  "tokens.json": string;
  "DESIGN-SYSTEM.md": string;
  "diagram-design.md": string;
};

export type ExtractResult = { tokens: DesignTokens; files: GeneratedFiles; cached: boolean };
