/**
 * Mode local : la page est servie sans scripts par /api/render, mise en page
 * dans une iframe cachée de même origine, puis mesurée par le même code que
 * le navigateur distant. Gratuit et sans quota, mais les sites qui
 * construisent leur contenu en JavaScript apparaissent vides ou incomplets.
 * Les erreurs portent un code (`local:timeout`…) traduit par l'interface.
 */
import { analyze, ENGINE_VERSION } from "@/engine/analyze";
import { collectInPage, sampleResponsiveInPage } from "@/engine/collect";
import { mergeCaptures, pickPages, type PageCapture } from "@/engine/pages";
import { renderAll } from "@/engine/render";
import type { ExtractResult, ResponsiveSample } from "@/engine/types";

const WIDTHS = [375, 768, 1024, 1440];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const loadFrame = (url: string, timeout = 30_000) =>
  new Promise<HTMLIFrameElement>((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-same-origin");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.title = "Analyse";
    Object.assign(frame.style, { position: "fixed", left: "-20000px", top: "0", width: "1440px", height: "900px", border: "0", visibility: "hidden" });
    const timer = setTimeout(() => {
      frame.remove();
      reject(new Error("local:timeout"));
    }, timeout);
    frame.addEventListener("load", () => {
      clearTimeout(timer);
      resolve(frame);
    });
    frame.src = `/api/render?url=${encodeURIComponent(url)}`;
    document.body.appendChild(frame);
  });

/** Mesure une page secondaire ; une page illisible est simplement ignorée. */
const capturePage = async (url: string): Promise<PageCapture | null> => {
  let frame: HTMLIFrameElement | undefined;
  try {
    frame = await loadFrame(url, 12_000);
    const doc = frame.contentDocument;
    if (!doc?.body || doc.contentType === "text/plain") return null;
    await Promise.race([doc.fonts.ready, wait(2000)]);
    await wait(300);
    return { ...collectInPage(doc), url: doc.querySelector("base")?.href ?? url };
  } catch {
    return null;
  } finally {
    frame?.remove();
  }
};

export const extractLocally = async (url: string): Promise<ExtractResult> => {
  const frame = await loadFrame(url);
  try {
    const doc = frame.contentDocument;
    if (!doc || !doc.body) throw new Error("local:unreadable");
    const errorText = doc.contentType === "text/plain" ? doc.body.textContent?.trim() : null;
    if (errorText) throw new Error(errorText.startsWith("local:") ? errorText : "local:unreadable");
    await Promise.race([doc.fonts.ready, wait(4000)]);
    await wait(400);
    const base = collectInPage(doc);
    if (base.nodes.length < 3) throw new Error("local:empty");
    const responsive: ResponsiveSample[] = [];
    for (const width of WIDTHS) {
      frame.style.width = `${width}px`;
      await wait(200);
      responsive.push(sampleResponsiveInPage(doc));
    }
    const finalUrl = doc.querySelector("base")?.href ?? url;
    const extras = await Promise.all(pickPages(base.links ?? [], finalUrl).map(capturePage));
    const tokens = analyze(mergeCaptures({ ...base, url: finalUrl, responsive }, extras.filter((c) => c !== null)));
    tokens.source.engine = `${ENGINE_VERSION} (local render, site scripts disabled)`;
    tokens.gaps.unshift("Measured in local mode: the page was rendered without its JavaScript, so content built by scripts and script-driven animations are missing.");
    return { tokens, files: renderAll(tokens), cached: false };
  } finally {
    frame.remove();
  }
};
