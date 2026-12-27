/**
 * Fonctions exécutées DANS la page analysée (navigateur distant).
 *
 * Elles sont sérialisées par Puppeteer (`page.evaluate(fn)`) : aucune
 * dépendance extérieure, aucune variable du module. Tout ce dont elles ont
 * besoin est déclaré à l'intérieur. Wrangler doit construire le Worker avec
 * `keep_names: false`, sinon esbuild y glisse des appels `__name` introuvables
 * côté page.
 */
import type { ColorUse, MotionTarget, NodeKind, RawCapture, RawMotion, RawNode, ResponsiveSample, StateName } from "./types";

/** Fait défiler la page jusqu'en bas puis remonte, pour réveiller le contenu paresseux. */
export async function prepareInPage(): Promise<void> {
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const step = Math.max(400, Math.floor(window.innerHeight * 0.8));
  const max = Math.min(document.documentElement.scrollHeight, 20000);
  for (let y = 0; y < max; y += step) {
    window.scrollTo(0, y);
    await wait(120);
  }
  window.scrollTo(0, 0);
  await Promise.race([document.fonts.ready, wait(3000)]);
  const imgs = Array.from(document.images).slice(0, 80);
  await Promise.race([
    Promise.all(imgs.map((img) => (img.complete ? null : new Promise((r) => img.addEventListener("load", r, { once: true }))))),
    wait(3000),
  ]);
  await wait(300);
}

/**
 * `doc` vaut `document` dans le navigateur distant ; en mode local, c'est le
 * document d'une iframe de même origine, lu depuis la page parente.
 */
export function collectInPage(doc: Document = document): Omit<RawCapture, "responsive" | "url"> {
  const MAX_ELEMENTS = 5000;
  const PER_KIND = 60;
  const win = doc.defaultView as Window;
  const getComputedStyle = (el: Element) => win.getComputedStyle(el);
  const vw = win.innerWidth;
  const vh = win.innerHeight;

  const alphaOf = (c: string): number => {
    if (!c || c === "transparent") return 0;
    const slash = c.match(/\/\s*([\d.]+)(%?)\s*\)$/);
    if (slash) return slash[2] ? parseFloat(slash[1]!) / 100 : parseFloat(slash[1]!);
    const rgba = c.match(/^rgba\((?:[^,]+,){3}\s*([\d.]+)\s*\)$/);
    if (rgba) return parseFloat(rgba[1]!);
    return 1;
  };

  const backdropCache = new WeakMap<Element, string>();
  const rootBg = (() => {
    const b = getComputedStyle(doc.body).backgroundColor;
    if (alphaOf(b) > 0.5) return b;
    const h = getComputedStyle(doc.documentElement).backgroundColor;
    return alphaOf(h) > 0.5 ? h : "rgb(255, 255, 255)";
  })();
  const backdropOf = (el: Element | null): string => {
    if (!el || el === doc.documentElement) return rootBg;
    const hit = backdropCache.get(el);
    if (hit) return hit;
    const bg = getComputedStyle(el).backgroundColor;
    const v = alphaOf(bg) > 0.5 ? bg : backdropOf(el.parentElement);
    backdropCache.set(el, v);
    return v;
  };

  const directText = (el: Element) => {
    let t = "";
    el.childNodes.forEach((n) => {
      if (n.nodeType === 3) t += n.textContent ?? "";
    });
    return t.replace(/\s+/g, " ").trim();
  };

  const px = (v: string) => parseFloat(v) || 0;

  /* Mouvement : listes CSS séparées par des virgules hors parenthèses (cubic-bezier(a, b, c, d)). */
  const splitList = (v: string) => (v || "").split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean);
  const ms = (v: string | undefined) => {
    if (!v) return 0;
    const n = parseFloat(v) || 0;
    return /ms$/.test(v.trim()) ? n : n * 1000;
  };
  const transMap = new Map<string, RawMotion["transitions"][number]>();
  const animMap = new Map<string, RawMotion["animations"][number]>();
  const gradMap = new Map<string, number>();
  const usedAnims = new Set<string>();

  /** Fond visible : certains sites laissent <body> blanc et peignent un cadre qui couvre toute la page. */
  const pageHeight = doc.documentElement.scrollHeight;
  let canvas = rootBg;

  const nodes: RawNode[] = [];
  const perKind: Record<string, number> = {};
  const colors = new Map<string, ColorUse>();
  const addColor = (color: string, weight: number, use: ColorUse["use"], backdrop: string) => {
    const k = `${use}|${color}|${backdrop}`;
    const hit = colors.get(k);
    if (hit) hit.weight += weight;
    else colors.set(k, { color, weight, use, backdrop });
  };
  const spacing: number[] = [];
  const OVERLAY = "dialog, [role=dialog], [role=alertdialog], [aria-modal=true], [id*=cookie i], [class*=cookie i], [id*=consent i], [class*=consent i]";
  /** Éléments mesurés, dans le même ordre que `nodes` : sert à relier les règles d'état. */
  const els: Element[] = [];
  const layers = new Map<string, NonNullable<RawCapture["layers"]>[number]>();
  const opacities: number[] = [];
  const sections: number[] = [];

  /**
   * Hauteur de la rangée du menu : un <header> empile parfois un bandeau
   * d'annonce au-dessus de la navigation. On ne descend que dans ce cas.
   */
  const navRowHeight = (header: Element): number => {
    const nav = header.matches("nav") ? header : header.querySelector("nav");
    let row = header;
    for (let depth = 0; nav && row !== nav && depth < 6; depth += 1) {
      const kids = Array.from(row.children).filter((c) => c.getBoundingClientRect().height > 0 && !/absolute|fixed/.test(getComputedStyle(c).position));
      const next = kids.find((c) => c.contains(nav));
      if (!next) break;
      const r = next.getBoundingClientRect();
      const stacked = kids.some((c) => c !== next && (c.getBoundingClientRect().bottom <= r.top + 1 || c.getBoundingClientRect().top >= r.bottom - 1));
      if (!stacked && Math.abs(r.height - row.getBoundingClientRect().height) > 2) break;
      row = next;
    }
    return Math.round(row.getBoundingClientRect().height);
  };

  const push = (kind: NodeKind, el: Element, cs: CSSStyleDeclaration, rect: DOMRect, text: string) => {
    if ((perKind[kind] ?? 0) >= PER_KIND) return;
    perKind[kind] = (perKind[kind] ?? 0) + 1;
    els.push(el);
    nodes.push({
      kind,
      tag: el.tagName.toLowerCase(),
      text: text.slice(0, 48),
      backdrop: backdropOf(el.parentElement),
      zone: el.closest(OVERLAY) ? "overlay" : el.closest("footer") ? "footer" : el.closest("header, nav") && !el.closest("main, article") ? "header" : "main",
      s: {
        color: cs.color,
        backgroundColor: cs.backgroundColor,
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        fontWeight: cs.fontWeight,
        lineHeight: cs.lineHeight,
        letterSpacing: cs.letterSpacing,
        textTransform: cs.textTransform,
        textDecorationLine: cs.textDecorationLine,
        borderRadius: cs.borderTopLeftRadius,
        borderWidth: cs.borderTopWidth,
        borderColor: cs.borderTopColor,
        borderStyle: cs.borderTopStyle,
        boxShadow: cs.boxShadow,
        padding: `${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`,
        width: Math.round(rect.width),
        height: kind === "header" ? navRowHeight(el) : Math.round(rect.height),
      },
    });
  };

  const all = Array.from(doc.body.querySelectorAll("*")).slice(0, MAX_ELEMENTS);
  for (const el of all) {
    const tag = el.tagName.toLowerCase();
    if (["script", "style", "noscript", "template", "svg", "path", "meta", "link", "br", "iframe"].includes(tag)) continue;
    if (el.closest("svg")) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    // Au-dessus de la page : lien d'évitement en attente du clavier.
    if (rect.bottom + win.scrollY <= 0) continue;
    if (el.getAttribute("aria-hidden") === "true") continue;

    const text = directText(el);
    const area = Math.min(rect.width * rect.height, vw * vh);
    const bgAlpha = alphaOf(cs.backgroundColor);
    const hasBorder = cs.borderTopStyle !== "none" && px(cs.borderTopWidth) > 0 && alphaOf(cs.borderTopColor) > 0;
    const backdrop = backdropOf(el.parentElement);

    if (bgAlpha > 0.98 && rect.width >= vw * 0.98 && rect.height >= pageHeight * 0.95 && !/absolute|fixed/.test(cs.position)) canvas = cs.backgroundColor;
    if (text.length > 0) addColor(cs.color, Math.min(text.length, 400), "text", bgAlpha > 0.5 ? cs.backgroundColor : backdrop);
    if (bgAlpha > 0.05) addColor(cs.backgroundColor, area / 100, "bg", backdrop);
    if (hasBorder) addColor(cs.borderTopColor, (rect.width + rect.height) / 10, "border", backdrop);

    for (const v of [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft, cs.rowGap, cs.columnGap, cs.marginBottom]) {
      const n = Math.round(px(v));
      if (n > 0 && n <= 160) spacing.push(n);
    }

    const z = parseInt(cs.zIndex, 10);
    if (cs.position !== "static" && Number.isFinite(z) && layers.size < 60) {
      const landmark = el.closest("dialog, [role=dialog], header, nav, footer, aside, main");
      const name = landmark ? (landmark.getAttribute("role") ?? landmark.tagName.toLowerCase()) : "page";
      const label = landmark === el ? name : `${tag} in ${name}`;
      layers.set(`${z}|${label}|${cs.position}`, { z, el: label, position: cs.position });
    }
    const opacity = parseFloat(cs.opacity);
    if (opacity < 1 && opacities.length < 500) opacities.push(Math.round(opacity * 100) / 100);
    if (tag === "section" && rect.width >= vw * 0.9 && sections.length < 100) {
      for (const v of [cs.paddingTop, cs.paddingBottom]) if (px(v) >= 16) sections.push(Math.round(px(v)));
    }

    const radius = px(cs.borderTopLeftRadius);
    const isFormField =
      tag === "textarea" ||
      tag === "select" ||
      (tag === "input" && !["submit", "button", "checkbox", "radio", "hidden", "range", "color", "file", "image", "reset"].includes((el as HTMLInputElement).type));
    const looksLikeButton =
      tag === "button" ||
      el.getAttribute("role") === "button" ||
      (tag === "input" && ["submit", "button"].includes((el as HTMLInputElement).type)) ||
      (tag === "a" &&
        (bgAlpha > 0.5 || hasBorder) &&
        px(cs.paddingLeft) >= 8 &&
        rect.height >= 24 &&
        rect.height <= 80 &&
        /flex|block|grid/.test(cs.display));

    const target: MotionTarget = looksLikeButton ? "button" : isFormField ? "input" : tag === "a" ? "link" : "other";
    const tDurs = splitList(cs.transitionDuration);
    if (tDurs.some((d) => ms(d) > 0) && transMap.size < 200) {
      const props = splitList(cs.transitionProperty);
      const eases = splitList(cs.transitionTimingFunction);
      const delays = splitList(cs.transitionDelay);
      props.forEach((prop, i) => {
        const durationMs = Math.round(ms(tDurs[i % tDurs.length]));
        if (durationMs <= 0) return;
        const easing = eases[i % Math.max(1, eases.length)] ?? "ease";
        const delayMs = Math.round(ms(delays[i % Math.max(1, delays.length)]));
        const k = `${prop}|${durationMs}|${easing}|${delayMs}|${target}`;
        const hit = transMap.get(k);
        if (hit) hit.count += 1;
        else transMap.set(k, { property: prop, durationMs, delayMs, easing, target, count: 1 });
      });
    }
    if (cs.animationName && cs.animationName !== "none" && animMap.size < 100) {
      const names = splitList(cs.animationName);
      const aDurs = splitList(cs.animationDuration);
      const aEases = splitList(cs.animationTimingFunction);
      const iters = splitList(cs.animationIterationCount);
      names.forEach((name, i) => {
        if (name === "none") return;
        usedAnims.add(name);
        const durationMs = Math.round(ms(aDurs[i % Math.max(1, aDurs.length)]));
        const easing = aEases[i % Math.max(1, aEases.length)] ?? "ease";
        const iterations = iters[i % Math.max(1, iters.length)] ?? "1";
        const k = `${name}|${durationMs}|${easing}|${iterations}|${target}`;
        const hit = animMap.get(k);
        if (hit) hit.count += 1;
        else animMap.set(k, { name, durationMs, easing, iterations, target, count: 1 });
      });
    }
    if (cs.backgroundImage.includes("gradient(") && gradMap.size < 60) {
      const g = cs.backgroundImage.slice(0, 200);
      gradMap.set(g, (gradMap.get(g) ?? 0) + 1);
    }

    if (/^h[1-6]$/.test(tag)) {
      const t = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      if (t) push(tag as NodeKind, el, cs, rect, t);
    } else if (looksLikeButton) {
      const t = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      if (t || (el as HTMLInputElement).value || el.querySelector("svg, img")) push("button", el, cs, rect, t || (el as HTMLInputElement).value || "");
    } else if (isFormField) {
      push("input", el, cs, rect, (el as HTMLInputElement).placeholder ?? "");
    } else if (tag === "a" && text) {
      push("link", el, cs, rect, text);
    } else if (tag === "header" || (tag === "nav" && !el.closest("header"))) {
      if (!el.closest("footer, article")) push("header", el, cs, rect, "");
    } else if (tag === "footer") {
      push("footer", el, cs, rect, "");
    } else if (tag === "label" && text) {
      push("label", el, cs, rect, text);
    } else if (["code", "pre", "samp"].includes(tag) && text) {
      push("code", el, cs, rect, text);
    } else if (["p", "li", "dd", "blockquote", "td", "figcaption", "span"].includes(tag) && text.length > 2) {
      const size = px(cs.fontSize);
      const pill = radius >= rect.height / 2 - 1 && rect.height <= 36 && text.length <= 24 && (bgAlpha > 0.05 || hasBorder);
      if (pill) push("badge", el, cs, rect, text);
      else if (tag === "span") push(size < 13.5 ? "small" : "text", el, cs, rect, text);
      else push(size < 13.5 ? "small" : "body", el, cs, rect, text);
    } else if (
      ["div", "article", "li", "section", "aside", "figure", "a"].includes(tag) &&
      radius >= 4 &&
      rect.width >= 140 &&
      rect.height >= 80 &&
      rect.width < vw * 0.95 &&
      ((bgAlpha > 0.5 && cs.backgroundColor !== backdrop) || cs.boxShadow !== "none" || hasBorder)
    ) {
      push("card", el, cs, rect, "");
    } else if (tag === "div" && text.length > 2) {
      push("text", el, cs, rect, text);
    }
  }

  const rootVars: Record<string, string> = {};
  const mediaWidths = new Set<number>();
  const rootStyle = getComputedStyle(doc.documentElement);
  const toPx = (v: number, unit: string) => (unit === "px" ? v : v * 16);
  const stateRules: RawMotion["stateRules"] = [];
  const keyframeText = new Map<string, string>();
  let reducedMotion = false;

  /* États : chaque règle :hover, :active ou :focus est rattachée aux éléments mesurés qu'elle vise. */
  const PSEUDO = /(?<!\\):(hover|active|focus-visible|focus-within|focus)(?![\w-])/;
  const stateTargets: { state: StateName; base: string; style: CSSStyleDeclaration }[] = [];
  const recordState = (selectorList: string, style: CSSStyleDeclaration) => {
    if (!style.length || !PSEUDO.test(selectorList)) return;
    for (const sel of selectorList.split(/,(?![^(]*\))/)) {
      // `.group:hover .enfant` décrit l'enfant quand le parent est survolé : hors sujet ici.
      const last = sel.trim().split(/\s*(?<!\\)[\s>+~]\s*(?![^(]*\))/).pop() ?? "";
      const state = last.replace(/:not\([^)]*\)/g, "").match(PSEUDO)?.[1];
      if (!state || state === "focus-within" || stateTargets.length >= 1500) continue;
      const base = sel.replace(new RegExp(PSEUDO.source, "g"), "").trim();
      if (!base || /[>+~]$/.test(base) || base.includes(":not()")) continue;
      stateTargets.push({ state: state.startsWith("focus") ? "focus" : (state as StateName), base, style });
    }
  };

  const walk = (rules: CSSRuleList, parent = "", live = true) => {
    for (const rule of Array.from(rules)) {
      const own = rule.type === 1 ? (rule as CSSStyleRule).selectorText : "";
      const full = !parent || !own ? own || parent : own.includes("&") ? own.replace(/&/g, `:is(${parent})`) : `:is(${parent}) ${own}`;
      // Une règle imbriquée dans @media laisse ses déclarations dans un bloc sans sélecteur.
      if (live && full && "style" in rule && rule.type !== 7) recordState(full, (rule as CSSStyleRule).style);
      if (rule.type === 1 && stateRules.length < 80) {
        const sel = full;
        const bare = sel.replace(/:not\([^)]*\)/g, "");
        const state = /:focus-visible/.test(bare) ? "focus-visible" : /:active/.test(bare) ? "active" : /:hover/.test(bare) ? "hover" : null;
        const decl = (rule as CSSStyleRule).style.cssText;
        if (state && decl) stateRules.push({ state, selector: sel.slice(0, 100), declarations: decl.slice(0, 200) });
      }
      if (rule.type === 7) {
        const name = (rule as CSSKeyframesRule).name;
        if (!keyframeText.has(name) && keyframeText.size < 200) keyframeText.set(name, rule.cssText.replace(/\s+/g, " ").slice(0, 300));
        continue;
      }
      if (rule.type === 4 && /prefers-reduced-motion/.test((rule as CSSMediaRule).conditionText)) reducedMotion = true;
      if (rule.type === 1 && /^(:root|html)$/.test((rule as CSSStyleRule).selectorText.trim())) {
        for (const prop of Array.from((rule as CSSStyleRule).style)) {
          if (prop.startsWith("--") && Object.keys(rootVars).length < 300) {
            const v = rootStyle.getPropertyValue(prop).trim();
            if (v && v.length < 200) rootVars[prop] = v;
          }
        }
      } else if (rule.type === 4) {
        for (const m of (rule as CSSMediaRule).conditionText.matchAll(/(?:min|max)-width\s*:\s*([\d.]+)(px|em|rem)/g)) {
          mediaWidths.add(Math.round(toPx(parseFloat(m[1]!), m[2]!)));
        }
        const cond = (rule as CSSMediaRule).conditionText;
        // (hover: hover) dépend de l'appareil qui mesure : on garde la règle.
        const on = win.matchMedia(cond).matches || (/hover|pointer/.test(cond) && !/width|height|prefers|print/.test(cond));
        walk((rule as CSSMediaRule).cssRules, full, live && on);
      } else if ("cssRules" in rule && (rule as CSSGroupingRule).cssRules) {
        walk((rule as CSSGroupingRule).cssRules, full, live);
      }
    }
  };
  for (const sheet of Array.from(doc.styleSheets)) {
    try {
      walk(sheet.cssRules);
    } catch {
      /* feuille d'une autre origine : illisible, on l'ignore */
    }
  }

  /* Un élément témoin traduit une valeur CSS (variables, hsl, oklch…) en valeur calculée. */
  const probe = doc.createElement("div");
  doc.body.appendChild(probe);
  const computed = (prop: string, value: string): string => {
    probe.style.cssText = "position:absolute;visibility:hidden;transition:none!important";
    probe.style.setProperty(prop, value, "important");
    return probe.style.getPropertyValue(prop) ? getComputedStyle(probe).getPropertyValue(prop) : "";
  };
  const resolveVars = (value: string, style: CSSStyleDeclaration, cs: CSSStyleDeclaration): string => {
    let out = value;
    for (let i = 0; i < 12 && out.includes("var("); i += 1) {
      out = out.replace(/var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/g, (_, name: string, fallback?: string) => (style.getPropertyValue(name) || cs.getPropertyValue(name) || fallback || "").trim());
    }
    return out.trim();
  };
  const STATE_PROPS = ["background-color", "background", "color", "border-color", "box-shadow", "outline", "outline-color", "transform", "scale", "translate", "opacity", "text-decoration-line", "text-decoration", "filter"];
  const COMPUTED: Record<string, string> = { "background-color": "background-color", background: "background-color", color: "color", "border-color": "border-top-color", "box-shadow": "box-shadow", "outline-color": "outline-color" };
  nodes.forEach((node, i) => {
    if (!["button", "link", "input", "card", "badge"].includes(node.kind)) return;
    const el = els[i]!;
    const cs = getComputedStyle(el);
    for (const { state, base, style } of stateTargets) {
      try {
        if (!el.matches(base)) continue;
      } catch {
        continue;
      }
      for (const prop of STATE_PROPS) {
        const raw = style.getPropertyValue(prop);
        if (!raw) continue;
        const plain = resolveVars(raw, style, cs);
        const target = COMPUTED[prop];
        let value = plain;
        if (target) {
          value = computed(target, plain);
          if (prop === "background" && !value) continue;
        }
        if (!value || value.length > 200) continue;
        node.states ??= {};
        (node.states[state] ??= {})[prop === "background" ? "background-color" : prop] = value;
      }
    }
  });

  const statusColors: NonNullable<RawCapture["statusColors"]> = [];
  const STATUS: [string, RegExp][] = [
    ["success", /^--(?:color-|colors-)?(?:success|positive)(?:-(?:500|600|default|base))?$/i],
    ["warning", /^--(?:color-|colors-)?(?:warning|caution)(?:-(?:500|600|default|base))?$/i],
    ["error", /^--(?:color-|colors-)?(?:error|danger|destructive|negative)(?:-(?:500|600|default|base))?$/i],
    ["info", /^--(?:color-|colors-)?info(?:-(?:500|600|default|base))?$/i],
  ];
  for (const [role, pattern] of STATUS) {
    const variable = Object.keys(rootVars).find((k) => pattern.test(k));
    if (!variable) continue;
    // shadcn range les composantes seules (« 0 72% 41% ») : on essaie aussi hsl(…) et rgb(…).
    const v = rootVars[variable]!;
    const color = [v, `hsl(${v})`, `rgb(${v})`].map((c) => computed("color", c)).find(Boolean);
    if (color) statusColors.push({ role, variable, color });
  }
  probe.remove();

  /* Pages internes : le menu d'abord, puis l'ordre du document. */
  const base = doc.querySelector("base")?.href ?? doc.location.href;
  const origin = new URL(base).origin;
  const links = new Set<string>();
  for (const scope of ["header a[href], nav a[href]", "a[href]"]) {
    for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>(scope))) {
      if (links.size >= 200) break;
      try {
        const u = new URL(a.getAttribute("href")!, base);
        if (u.origin === origin) links.add(u.origin + u.pathname);
      } catch {
        /* adresse illisible */
      }
    }
  }

  const scripted: RawMotion["scripted"] = [];
  try {
    for (const a of (doc.getAnimations?.() ?? []).slice(0, 200)) {
      const kind = a.constructor?.name ?? "";
      if (kind === "CSSAnimation" || kind === "CSSTransition") continue;
      const timing = a.effect?.getTiming?.();
      if (!timing || scripted.length >= 30) continue;
      scripted.push({
        durationMs: typeof timing.duration === "number" ? Math.round(timing.duration) : 0,
        easing: timing.easing ?? "linear",
        iterations: timing.iterations === Infinity ? "infinite" : String(timing.iterations ?? 1),
      });
    }
  } catch {
    /* getAnimations absent ou refusé : rien à relever */
  }

  const motion: RawMotion = {
    transitions: Array.from(transMap.values()).sort((a, b) => b.count - a.count),
    animations: Array.from(animMap.values()).sort((a, b) => b.count - a.count),
    keyframes: Array.from(usedAnims)
      .filter((n) => keyframeText.has(n))
      .slice(0, 12)
      .map((name) => ({ name, css: keyframeText.get(name)! })),
    gradients: Array.from(gradMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([value, count]) => ({ value, count })),
    stateRules,
    reducedMotion,
    scripted,
    scrollBehavior: getComputedStyle(doc.documentElement).scrollBehavior || "auto",
  };

  const fonts = Array.from(new Set(Array.from(doc.fonts).filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, ""))));

  return {
    title: doc.title,
    description: doc.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
    lang: doc.documentElement.lang || "",
    viewport: { width: vw, height: vh },
    canvas,
    rootVars,
    fonts,
    mediaWidths: Array.from(mediaWidths).filter((w) => w >= 240 && w <= 2560).sort((a, b) => a - b),
    nodes,
    colors: Array.from(colors.values()),
    spacing,
    motion,
    links: Array.from(links),
    layers: Array.from(layers.values()),
    opacities,
    sections,
    statusColors,
  };
}

/** Mesures légères relevées à chaque largeur d'écran. */
export function sampleResponsiveInPage(doc: Document = document): ResponsiveSample {
  const win = doc.defaultView as Window;
  const getComputedStyle = (el: Element) => win.getComputedStyle(el);
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden";
  };
  const h = Array.from(doc.querySelectorAll("h1, h2")).find(visible) ?? null;
  const p = Array.from(doc.querySelectorAll("main p, p")).find(visible) ?? null;
  const vw = win.innerWidth;
  let containerWidth: number | null = null;
  let paddingX: number | null = null;
  if (h) {
    paddingX = Math.round(h.getBoundingClientRect().left);
    let a: Element | null = h.parentElement;
    while (a && a !== doc.body) {
      const w = a.getBoundingClientRect().width;
      if (w < vw - 1) {
        containerWidth = Math.round(w);
        break;
      }
      a = a.parentElement;
    }
  }
  const header = doc.querySelector("header") ?? doc.querySelector("nav");
  const navLinks = header ? Array.from(header.querySelectorAll("a")).filter(visible).length : 0;
  const toggle = header
    ? Array.from(header.querySelectorAll("button, [role=button]")).some(
        (b) => visible(b) && (b.hasAttribute("aria-expanded") || b.hasAttribute("aria-controls") || /menu|burger|hamburger|toggle/i.test(`${b.className} ${b.getAttribute("aria-label") ?? ""}`)),
      )
    : false;
  const columns = new Map<number, number>();
  for (const el of Array.from(doc.body.querySelectorAll("*")).slice(0, 5000)) {
    const cs = getComputedStyle(el);
    if (cs.display !== "grid" || el.children.length < 3 || el.getBoundingClientRect().width < vw * 0.5) continue;
    if (el.closest("header, nav, footer")) continue;
    // Colonnes réellement occupées : une grille de 12 pistes peut n'aligner que 3 cartes.
    const tops = Array.from(el.children).map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0);
    if (tops.length < 3) continue;
    const n = tops.filter((r) => Math.abs(r.top - tops[0]!.top) < 4).length;
    columns.set(n, (columns.get(n) ?? 0) + 1);
  }
  const targets = Array.from(doc.querySelectorAll("button, [role=button], input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea"))
    .filter((el) => visible(el) && !el.closest("[aria-hidden=true], [inert]"))
    .map((el) => el.getBoundingClientRect())
    .map((r) => Math.round(Math.min(r.width, r.height)));
  return {
    width: vw,
    headingPx: h ? Math.round(parseFloat(getComputedStyle(h).fontSize)) : null,
    bodyPx: p ? Math.round(parseFloat(getComputedStyle(p).fontSize)) : null,
    containerWidth,
    paddingX,
    navLinksVisible: navLinks,
    menuToggleVisible: toggle,
    gridColumns: Array.from(columns.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? null,
    targets: { total: targets.length, under44: targets.filter((t) => t < 44).length, under24: targets.filter((t) => t < 24).length },
  };
}
