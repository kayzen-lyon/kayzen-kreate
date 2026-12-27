/**
 * Worker Cloudflare : sert l'interface (assets statiques) et l'API.
 *
 *   POST /api/extract        { "url": "https://…" } → { tokens, files, cached }
 *   GET  /api/design.md?url= → le fichier DESIGN.md en text/markdown (curl, agents)
 *
 * Le rendu passe par Cloudflare Browser Rendering (binding BROWSER). Les
 * résultats sont gardés 7 jours dans KV : un site déjà analysé ne relance pas
 * de navigateur.
 */
import puppeteer from "@cloudflare/puppeteer";
import { analyze, ENGINE_VERSION } from "../src/engine/analyze";
import { collectInPage, prepareInPage, sampleResponsiveInPage } from "../src/engine/collect";
import { mergeCaptures, pickPages, type PageCapture } from "../src/engine/pages";
import { renderAll } from "../src/engine/render";
import type { ExtractResult, RawCapture, ResponsiveSample } from "../src/engine/types";
import { checkUrl } from "../src/engine/validate-url";

type Env = {
  ASSETS: Fetcher;
  BROWSER: Fetcher;
  CACHE: KVNamespace;
  RATE_LIMITER?: { limit: (o: { key: string }) => Promise<{ success: boolean }> };
};

const CACHE_TTL = 60 * 60 * 24 * 7;
const WIDTHS = [375, 768, 1024, 1440];
const USER_AGENT_SUFFIX = "Kreate/0.1 (+https://github.com/kayzen-lyon/kayzen-kreate)";

const json = (body: unknown, status = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SECURITY_HEADERS, ...extra },
  });

const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "referrer-policy": "strict-origin-when-cross-origin",
};

const cacheKey = (url: string) => `${ENGINE_VERSION}:${url}`;

class QuotaError extends Error {}

/**
 * Réutilise une session de navigateur libre s'il en reste une, sinon en ouvre
 * une. La session est fermée dès la fin de l'analyse : l'offre gratuite compte
 * le temps d'ouverture, et une session gardée en attente l'épuisait vite.
 */
const getBrowser = async (env: Env) => {
  const sessions = (await puppeteer.sessions(env.BROWSER)) as { sessionId: string; connectionId?: string }[];
  for (const s of sessions.filter((x) => !x.connectionId)) {
    try {
      return await puppeteer.connect(env.BROWSER, s.sessionId);
    } catch {
      /* session prise entre-temps : on essaie la suivante */
    }
  }
  const limits = (await puppeteer.limits(env.BROWSER)) as { allowedBrowserAcquisitions?: number; timeUntilNextAllowedBrowserAcquisition?: number };
  if (limits.allowedBrowserAcquisitions === 0) {
    const wait = Math.ceil((limits.timeUntilNextAllowedBrowserAcquisition ?? 60_000) / 1000);
    throw new QuotaError(`Tous les navigateurs gratuits sont occupés. Réessayez dans ${wait} secondes.`);
  }
  return puppeteer.launch(env.BROWSER);
};

const capture = async (env: Env, url: string): Promise<RawCapture> => {
  const browser = await getBrowser(env);
  const pages: { close: () => Promise<void> }[] = [];
  const open = async (target: string, light: boolean) => {
    const page = await browser.newPage();
    pages.push(page);
    await page.setUserAgent(`${ua} ${USER_AGENT_SUFFIX}`);
    await page.setViewport({ width: 1440, height: 900 });
    // Un service worker installé par la première page répondrait aux suivantes, hors du contrôle ci-dessous.
    await page.setBypassServiceWorker(true);
    // Revalide chaque navigation (redirections HTTP ou JavaScript comprises) :
    // sans cela, un site public pourrait renvoyer le navigateur vers une adresse interne.
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      if (req.isInterceptResolutionHandled()) return;
      if (req.isNavigationRequest() && !checkUrl(req.url()).ok) {
        void req.abort("blockedbyclient");
        return;
      }
      if (light && ["image", "media"].includes(req.resourceType())) {
        void req.abort("blockedbyclient");
        return;
      }
      void req.continue();
    });
    const res = await page.goto(target, light ? { waitUntil: "load", timeout: 12_000 } : { waitUntil: "networkidle2", timeout: 30_000 });
    if (!res) throw new Error("Le site n'a pas répondu.");
    if (res.status() >= 400) throw new Error(`Le site a répondu ${res.status()}.`);
    await page.evaluate(prepareInPage);
    return page;
  };
  /** Page secondaire : sans ses images, et ignorée si elle échoue ou traîne. */
  const captureExtra = async (target: string): Promise<PageCapture | null> => {
    try {
      const page = await open(target, true);
      return { ...(await page.evaluate(collectInPage)), url: page.url() };
    } catch (err) {
      console.warn("extra page skipped", target, err instanceof Error ? err.message : err);
      return null;
    }
  };
  let ua = "";
  try {
    ua = await browser.userAgent();
    const page = await open(url, false);
    const base = await page.evaluate(collectInPage);
    const extras = Promise.all(pickPages(base.links ?? [], page.url()).map(captureExtra));
    const responsive: ResponsiveSample[] = [];
    for (const width of WIDTHS) {
      await page.setViewport({ width, height: 900 });
      await new Promise((r) => setTimeout(r, 350));
      responsive.push(await page.evaluate(sampleResponsiveInPage));
    }
    return mergeCaptures({ ...base, url: page.url(), responsive }, (await extras).filter((c) => c !== null));
  } finally {
    await Promise.all(pages.map((p) => p.close().catch(() => {})));
    await browser.close().catch(() => browser.disconnect());
  }
};

const extract = async (env: Env, url: string, ip: string): Promise<Response> => {
  const cached = await env.CACHE.get<Pick<ExtractResult, "tokens">>(cacheKey(url), "json");
  // Fichiers réécrits depuis les jetons : un nouvel export vaut aussi pour les analyses déjà en cache.
  if (cached) return json({ tokens: cached.tokens, files: renderAll(cached.tokens), cached: true });

  if (env.RATE_LIMITER) {
    const { success } = await env.RATE_LIMITER.limit({ key: ip });
    if (!success) return json({ error: "Trop d'analyses en peu de temps. Réessayez dans une minute." }, 429, { "retry-after": "60" });
  }

  try {
    const raw = await capture(env, url);
    const tokens = analyze(raw);
    const result: ExtractResult = { tokens, files: renderAll(tokens), cached: false };
    await env.CACHE.put(cacheKey(url), JSON.stringify({ tokens: result.tokens, files: result.files }), { expirationTtl: CACHE_TTL });
    return json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("extract failed", url, msg);
    if (err instanceof QuotaError) return json({ error: msg, fallback: "local" }, 503, { "retry-after": "60" });
    if (/\b429\b|too many browsers|browser time limit/i.test(msg)) {
      return json({ error: "Le quota gratuit de navigateurs distants est épuisé pour aujourd'hui.", fallback: "local" }, 503);
    }
    if (/timeout|timed out/i.test(msg)) return json({ error: "Le site a mis plus de 30 secondes à se charger." }, 504);
    return json({ error: `Analyse impossible : ${msg.slice(0, 200)}` }, 502);
  }
};

/* ---------- Mode local : la page est mise en page par le navigateur du visiteur ---------- */

const MAX_HTML_BYTES = 3_000_000;

/**
 * Coupe un corps de réponse au-delà de `max` octets. L'en-tête content-length
 * ne suffit pas : une réponse envoyée par morceaux (chunked) n'en a pas.
 */
const capBody = (body: ReadableStream<Uint8Array> | null, max: number): ReadableStream<Uint8Array> | null => {
  if (!body) return null;
  let seen = 0;
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        seen += chunk.byteLength;
        if (seen > max) {
          controller.error(new Error("Réponse trop lourde."));
          return;
        }
        controller.enqueue(chunk);
      },
    }),
  );
};

/** Suit les redirections à la main pour revalider chaque destination. */
const fetchPublic = async (start: string): Promise<Response> => {
  let url = start;
  for (let i = 0; i < 5; i++) {
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "user-agent": `Mozilla/5.0 (compatible; ${USER_AGENT_SUFFIX})`, accept: "text/html,application/xhtml+xml" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      const next = checkUrl(new URL(res.headers.get("location")!, url).toString());
      if (!next.ok) throw new Error(next.error);
      url = next.url;
      continue;
    }
    return new Response(res.body, { status: res.status, headers: { ...Object.fromEntries(res.headers), "x-final-url": url } });
  }
  throw new Error("Trop de redirections.");
};

/**
 * Sert la page demandée SANS ses scripts, pour une iframe de même origine.
 * La CSP `sandbox allow-same-origin` interdit tout script, formulaire et popup,
 * même si quelqu'un ouvre l'adresse directement ; la route ne répond qu'à une
 * iframe de ce site (Sec-Fetch-Dest / Sec-Fetch-Site).
 */
const renderForLocal = async (request: Request, raw: string | null): Promise<Response> => {
  // Codes `local:*` traduits par l'interface ; l'iframe du site doit pouvoir les lire (frame-ancestors 'self').
  const plain = (msg: string, status: number) =>
    new Response(msg, { status, headers: { "content-type": "text/plain; charset=utf-8", ...SECURITY_HEADERS, "content-security-policy": "default-src 'none'; frame-ancestors 'self'" } });
  if (request.headers.get("sec-fetch-dest") !== "iframe" || request.headers.get("sec-fetch-site") !== "same-origin") {
    return plain("Cette adresse ne sert qu'à l'outil d'analyse.", 403);
  }
  const check = checkUrl(raw);
  if (!check.ok) return plain("local:blocked", 400);
  let res: Response;
  try {
    res = await fetchPublic(check.url);
  } catch {
    return plain("local:upstream", 502);
  }
  if (!res.ok) return plain("local:upstream", 502);
  if (!/text\/html|application\/xhtml/.test(res.headers.get("content-type") ?? "")) return plain("local:not-html", 415);
  if (Number(res.headers.get("content-length") ?? 0) > MAX_HTML_BYTES) return plain("local:too-big", 413);
  const finalUrl = res.headers.get("x-final-url") ?? check.url;
  const origin = new URL(request.url).origin;
  const out = new HTMLRewriter()
    // Beaucoup de sites interdisent leur CSS aux autres domaines (Cross-Origin-Resource-Policy) : on le relaie.
    .on("link[rel~=stylesheet][href]", {
      element: (el) => {
        try {
          el.setAttribute("href", `${origin}/api/css?url=${encodeURIComponent(new URL(el.getAttribute("href")!, finalUrl).toString())}`);
        } catch {
          el.remove();
        }
      },
    })
    .on("script, iframe, object, embed, frame, frameset, portal", { element: (el) => void el.remove() })
    .on("meta[http-equiv]", { element: (el) => void el.remove() })
    .on("base", { element: (el) => void el.remove() })
    // Sans en-têtes CORS du site, `crossorigin` ou `integrity` bloqueraient les feuilles de style.
    .on("link[crossorigin], link[integrity]", {
      element: (el) => {
        el.removeAttribute("crossorigin");
        el.removeAttribute("integrity");
      },
    })
    .on("noscript", { element: (el) => void el.removeAndKeepContent() })
    .on("[srcdoc]", { element: (el) => void el.removeAttribute("srcdoc") })
    .on("head", { element: (el) => void el.prepend(`<base href="${finalUrl.replace(/"/g, "&quot;")}">`, { html: true }) })
    .transform(new Response(capBody(res.body, MAX_HTML_BYTES), { headers: { "content-type": "text/html; charset=utf-8" } }));
  return new Response(out.body, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "content-security-policy":
        "sandbox allow-same-origin; default-src 'none'; script-src 'none'; style-src * 'unsafe-inline' data:; img-src * data: blob:; font-src * data:; media-src 'none'; connect-src 'none'; form-action 'none'; frame-ancestors 'self'",
    },
  });
};

const MAX_CSS_BYTES = 2_000_000;

/**
 * Relaie une feuille de style du site analysé, pour l'iframe du mode local
 * uniquement. Les `@import` repassent par ce relais ; les autres `url()`
 * (polices, images) deviennent absolues vers le site d'origine.
 */
const proxyCss = async (request: Request, raw: string | null): Promise<Response> => {
  const plain = (msg: string, status: number) => new Response(msg, { status, headers: { "content-type": "text/plain; charset=utf-8", ...SECURITY_HEADERS } });
  if (request.headers.get("sec-fetch-dest") !== "style" || request.headers.get("sec-fetch-site") !== "same-origin") {
    return plain("Cette adresse ne sert qu'à l'outil d'analyse.", 403);
  }
  const check = checkUrl(raw);
  if (!check.ok) return plain(check.error, 400);
  let res: Response;
  try {
    res = await fetchPublic(check.url);
  } catch (err) {
    return plain(err instanceof Error ? err.message : "Site injoignable.", 502);
  }
  if (!res.ok || !/text\/css/.test(res.headers.get("content-type") ?? "")) return plain("Feuille de style indisponible.", 502);
  if (Number(res.headers.get("content-length") ?? 0) > MAX_CSS_BYTES) return plain("Feuille de style trop lourde.", 413);
  const base = res.headers.get("x-final-url") ?? check.url;
  const origin = new URL(request.url).origin;
  const abs = (u: string) => {
    try {
      return new URL(u, base).toString();
    } catch {
      return u;
    }
  };
  let text: string;
  try {
    text = await new Response(capBody(res.body, MAX_CSS_BYTES)).text();
  } catch {
    return plain("Feuille de style trop lourde.", 413);
  }
  const css = text
    .replace(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?/g, (_, u: string) => `@import url("${origin}/api/css?url=${encodeURIComponent(abs(u))}")`)
    .replace(/url\(\s*(["']?)(?!data:|#|https?:\/\/[^)]*\/api\/css)([^"')]+)\1\s*\)/g, (_, q: string, u: string) => `url(${q}${abs(u)}${q})`);
  return new Response(css, {
    headers: { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" },
  });
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url);
    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";

    if (pathname === "/api/extract") {
      if (request.method !== "POST") return json({ error: "Méthode non autorisée." }, 405, { allow: "POST" });
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Corps JSON attendu : { \"url\": \"https://…\" }." }, 400);
      }
      const check = checkUrl((body as { url?: unknown })?.url);
      if (!check.ok) return json({ error: check.error }, 400);
      return extract(env, check.url, ip);
    }

    if (pathname === "/api/design.md") {
      const check = checkUrl(searchParams.get("url"));
      if (!check.ok) return new Response(check.error, { status: 400, headers: SECURITY_HEADERS });
      const res = await extract(env, check.url, ip);
      if (!res.ok) return new Response(((await res.json()) as { error: string }).error, { status: res.status, headers: SECURITY_HEADERS });
      const data = (await res.json()) as ExtractResult;
      return new Response(data.files["DESIGN.md"], { headers: { "content-type": "text/markdown; charset=utf-8", ...SECURITY_HEADERS } });
    }

    if (pathname === "/api/render") return renderForLocal(request, searchParams.get("url"));
    if (pathname === "/api/css") return proxyCss(request, searchParams.get("url"));

    if (pathname.startsWith("/api/")) return json({ error: "Route inconnue." }, 404);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
