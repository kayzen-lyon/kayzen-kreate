/**
 * Fonctions exécutées DANS la page analysée (navigateur distant).
 *
 * Elles sont sérialisées par Puppeteer (`page.evaluate(fn)`) : aucune
 * dépendance extérieure, aucune variable du module. Tout ce dont elles ont
 * besoin est déclaré à l'intérieur. Wrangler doit construire le Worker avec
 * `keep_names: false`, sinon esbuild y glisse des appels `__name` introuvables
 * côté page.
 */
import type { ColorUse, MotionTarget, NodeKind, RawCapture, RawMotion, RawNode, ResponsiveSample } from "./types";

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

  const nodes: RawNode[] = [];
  const perKind: Record<string, number> = {};
  const colors: ColorUse[] = [];
  const spacing: number[] = [];

  const push = (kind: NodeKind, el: Element, cs: CSSStyleDeclaration, rect: DOMRect, text: string) => {
    if ((perKind[kind] ?? 0) >= PER_KIND) return;
    perKind[kind] = (perKind[kind] ?? 0) + 1;
    nodes.push({
      kind,
      tag: el.tagName.toLowerCase(),
      text: text.slice(0, 48),
      backdrop: backdropOf(el.parentElement),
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
        height: Math.round(rect.height),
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
    if (el.getAttribute("aria-hidden") === "true") continue;

    const text = directText(el);
    const area = Math.min(rect.width * rect.height, vw * vh);
    const bgAlpha = alphaOf(cs.backgroundColor);
    const hasBorder = cs.borderTopStyle !== "none" && px(cs.borderTopWidth) > 0 && alphaOf(cs.borderTopColor) > 0;
    const backdrop = backdropOf(el.parentElement);

    if (text.length > 0) colors.push({ color: cs.color, weight: Math.min(text.length, 400), use: "text", backdrop: bgAlpha > 0.5 ? cs.backgroundColor : backdrop });
    if (bgAlpha > 0.05) colors.push({ color: cs.backgroundColor, weight: area / 100, use: "bg", backdrop });
    if (hasBorder) colors.push({ color: cs.borderTopColor, weight: (rect.width + rect.height) / 10, use: "border", backdrop });

    for (const v of [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft, cs.rowGap, cs.columnGap, cs.marginBottom]) {
      const n = Math.round(px(v));
      if (n > 0 && n <= 160) spacing.push(n);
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
      if (t || (el as HTMLInputElement).value) push("button", el, cs, rect, t || (el as HTMLInputElement).value);
    } else if (isFormField) {
      push("input", el, cs, rect, (el as HTMLInputElement).placeholder ?? "");
    } else if (tag === "a" && text) {
      push("link", el, cs, rect, text);
    } else if (tag === "header" || (tag === "nav" && !el.closest("header"))) {
      if (!el.closest("footer")) push("header", el, cs, rect, "");
    } else if (tag === "footer") {
      push("footer", el, cs, rect, "");
    } else if (["p", "li", "dd", "blockquote", "td", "figcaption", "span", "label"].includes(tag) && text.length > 2) {
      const size = px(cs.fontSize);
      const pill = radius >= rect.height / 2 - 1 && rect.height <= 36 && text.length <= 24 && (bgAlpha > 0.05 || hasBorder);
      if (pill) push("badge", el, cs, rect, text);
      else if (tag === "span" || tag === "label") {
        if (size < 13.5) push("small", el, cs, rect, text);
      } else push(size < 13.5 ? "small" : "body", el, cs, rect, text);
    } else if (
      ["div", "article", "li", "section", "aside", "figure", "a"].includes(tag) &&
      radius >= 4 &&
      rect.width >= 140 &&
      rect.height >= 80 &&
      rect.width < vw * 0.95 &&
      ((bgAlpha > 0.5 && cs.backgroundColor !== backdrop) || cs.boxShadow !== "none" || hasBorder)
    ) {
      push("card", el, cs, rect, "");
    }
  }

  const rootVars: Record<string, string> = {};
  const mediaWidths = new Set<number>();
  const rootStyle = getComputedStyle(doc.documentElement);
  const toPx = (v: number, unit: string) => (unit === "px" ? v : v * 16);
  const stateRules: RawMotion["stateRules"] = [];
  const keyframeText = new Map<string, string>();
  let reducedMotion = false;
  const walk = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule.type === 1 && stateRules.length < 80) {
        const sel = (rule as CSSStyleRule).selectorText;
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
        walk((rule as CSSMediaRule).cssRules);
      } else if ("cssRules" in rule && (rule as CSSGroupingRule).cssRules) {
        walk((rule as CSSGroupingRule).cssRules);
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
    canvas: rootBg,
    rootVars,
    fonts,
    mediaWidths: Array.from(mediaWidths).filter((w) => w >= 240 && w <= 2560).sort((a, b) => a - b),
    nodes,
    colors,
    spacing,
    motion,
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
  return {
    width: vw,
    headingPx: h ? Math.round(parseFloat(getComputedStyle(h).fontSize)) : null,
    bodyPx: p ? Math.round(parseFloat(getComputedStyle(p).fontSize)) : null,
    containerWidth,
    paddingX,
    navLinksVisible: navLinks,
    menuToggleVisible: toggle,
  };
}
