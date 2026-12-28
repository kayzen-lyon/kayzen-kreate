/**
 * Générateur : l'état vit dans `useGenerator` pour que le formulaire (dans le
 * héro) et le résultat (sous le héro) soient placés séparément.
 * - `?url=` dans l'adresse lance l'analyse : un résultat se partage par lien ;
 * - la touche / place le curseur dans le champ ;
 * - un clic sur une couleur copie sa valeur.
 */
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Bookmark, BookmarkCheck, Check, ClipboardPaste, Copy, Download, Image, Link2, Loader2 } from "lucide-react";
import { diagramSlug } from "@/engine/diagram-profile";
import type { ExtractResult, GeneratedFiles } from "@/engine/types";
import { extractLocally } from "@/lib/local-extract";
import { downloadPalette, readHistory, saveToHistory, toSnapshot } from "@/lib/snapshot";
import { useT } from "@/i18n";
import type { Dict } from "@/i18n/fr";
import { KzButton, KzEyebrow } from "./kz";
import { TokenDiagram } from "./TokenDiagram";

type State = { status: "idle" } | { status: "loading"; url: string; local?: boolean } | { status: "error"; message: string } | { status: "done"; result: ExtractResult; url: string };

export const EXAMPLES = ["stripe.com", "linear.app", "vercel.com", "www.kayzen-lyon.com", "github.com", "www.notion.so", "www.figma.com", "www.framer.com", "www.airbnb.com", "www.apple.com"];

const download = (name: string, content: string) => {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/** Le profil diagram-design doit porter le nom écrit dans son en-tête. */
const fileName = (host: string, file: keyof GeneratedFiles) => (file === "DESIGN.md" ? `DESIGN-${host}.md` : file === "diagram-design.md" ? `${diagramSlug(host)}.md` : file);

/** Messages d'erreur du serveur et du mode local, dans la langue de la page. */
const describe = (g: Dict["gen"], status: number, raw?: string) => {
  if (raw?.startsWith("local:")) {
    const byCode: Record<string, string> = {
      "local:timeout": g.localTimeout,
      "local:empty": g.localEmpty,
      "local:blocked": g.invalid,
      "local:upstream": g.localUpstream,
      "local:not-html": g.localNotHtml,
      "local:too-big": g.localTooBig,
    };
    return byCode[raw] ?? g.localUnreadable;
  }
  if (status === 429) return g.rateLimited;
  if (status === 400) return g.invalid;
  if (status === 504) return g.localTimeout;
  return g.serverError(status);
};

export type Gen = ReturnType<typeof useGenerator>;

export const useGenerator = () => {
  const g = useT().gen;
  const [url, setUrl] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const resultRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const run = useCallback(
    async (raw: string) => {
      const target = raw.trim();
      if (!target) {
        setState({ status: "error", message: g.empty });
        inputRef.current?.focus();
        return;
      }
      setUrl(target);
      setState({ status: "loading", url: target });
      const show = (result: ExtractResult) => {
        setState({ status: "done", result, url: target });
        const u = new URL(window.location.href);
        u.searchParams.set("url", target);
        u.hash = "resultat";
        window.history.replaceState(null, "", u);
        requestAnimationFrame(() => {
          // Le focus va sur le titre du résultat (nommé), pas sur le conteneur.
          (document.getElementById("result-title") ?? resultRef.current)?.focus({ preventScroll: true });
          resultRef.current?.scrollIntoView({ behavior: document.documentElement.classList.contains("reduce-motion") ? "auto" : "smooth", block: "start" });
        });
      };
      try {
        const res = await fetch("/api/extract", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: target }) });
        const data = (await res.json().catch(() => null)) as (ExtractResult & { error?: string; fallback?: string }) | null;
        if (!data) throw new Error(g.unreadable);
        if (data.fallback === "local") {
          setState({ status: "loading", url: target, local: true });
          show(await extractLocally(target));
          return;
        }
        if (!res.ok || data.error) throw new Error(describe(g, res.status));
        show(data);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        setState({ status: "error", message: msg.startsWith("local:") ? describe(g, 0, msg) : msg || g.failed });
      }
    },
    [g],
  );

  // Lien partagé (?url=…) : l'analyse part au chargement.
  useEffect(() => {
    const shared = new URLSearchParams(window.location.search).get("url");
    if (shared) void run(shared);
    // Une seule fois, au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Raccourci « / » : comme sur GitHub, sauf pendant une saisie.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return { url, setUrl, state, run, resultRef, inputRef };
};

/** Secondes écoulées pendant une analyse, et étape probable. */
const useElapsed = (running: boolean) => {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    setSeconds(0);
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  return seconds;
};

export const GeneratorForm = ({ gen }: { gen: Gen }) => {
  const g = useT().gen;
  const id = useId();
  const { url, setUrl, state, run, inputRef } = gen;
  const loading = state.status === "loading";
  const elapsed = useElapsed(loading);
  const [canPaste, setCanPaste] = useState(false);
  useEffect(() => setCanPaste(typeof navigator.clipboard?.readText === "function"), []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!loading) void run(url);
  };

  const paste = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) setUrl(text);
      inputRef.current?.focus();
    } catch {
      inputRef.current?.focus();
    }
  };

  const stage = Math.min(g.stages.length - 1, Math.floor(elapsed / 6));

  return (
    <div className="grid gap-4">
      <form onSubmit={onSubmit} className="gen-form grid gap-3" noValidate>
        <label htmlFor={id} className="flex items-center justify-between gap-3 font-kz-mono text-kz-label text-kz-muted">
          {g.label}
          <span className="hidden sm:inline" aria-hidden="true">
            <kbd className="gen-kbd">/</kbd>
          </span>
        </label>
        <div className="gen-field">
          <input
            ref={inputRef}
            id={id}
            type="text"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={g.placeholder}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-describedby={state.status === "error" ? `${id}-error ${id}-help` : `${id}-help`}
            aria-invalid={state.status === "error" ? true : undefined}
            className="h-14 min-w-0 flex-1 bg-transparent pl-6 pr-2 text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {canPaste && (
            <button type="button" onClick={paste} className="gen-paste" aria-label={g.pasteLabel} title={g.pasteLabel}>
              <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">{g.paste}</span>
            </button>
          )}
          <KzButton type="submit" aria-disabled={loading || undefined} aria-busy={loading} className="gen-submit">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {g.loading}
              </>
            ) : (
              g.submit
            )}
          </KzButton>
        </div>
        <p id={`${id}-help`} className="text-sm text-kz-muted">
          {g.help} <span className="sr-only">{g.shortcut}</span>
        </p>
        <p className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm text-kz-muted">
          <span>{g.examples}</span>
          {EXAMPLES.slice(0, 4).map((ex) => (
            <button key={ex} type="button" className="gen-chip" onClick={() => !loading && void run(ex)} aria-disabled={loading || undefined}>
              {ex}
            </button>
          ))}
        </p>
      </form>

      <div aria-live="polite" className="min-h-[1px]">
        {state.status === "loading" && (
          <div className="gen-progress grid gap-2">
            <p className="font-kz-mono text-kz-label text-kz-muted">
              {state.local ? g.local(state.url) : g.remote(state.url)} <span aria-hidden="true">{elapsed} s</span>
            </p>
            <ol className="flex flex-wrap gap-x-4 gap-y-1 font-kz-mono text-kz-label" aria-hidden="true">
              {g.stages.map((s, i) => (
                <li key={s} className={i < stage ? "text-kz-muted line-through decoration-kz-line-strong" : i === stage ? "font-semibold text-foreground" : "text-kz-muted"}>
                  {String(i + 1).padStart(2, "0")} {s}
                </li>
              ))}
            </ol>
            <span className="gen-bar" aria-hidden="true" />
          </div>
        )}
        {state.status === "error" && (
          <p id={`${id}-error`} className="rounded-kz-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {state.message}
          </p>
        )}
      </div>
    </div>
  );
};

export const GeneratorResult = ({ gen }: { gen: Gen }) => {
  if (gen.state.status !== "done") return null;
  return (
    <div ref={gen.resultRef} id="resultat" className="scroll-mt-[calc(var(--topbanner-h)+var(--header-h)+16px)] outline-none">
      <Result result={gen.state.result} />
    </div>
  );
};

const useFlash = <T,>() => {
  const [value, setValue] = useState<T | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const flash = (v: T) => {
    setValue(v);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setValue(null), 2000);
  };
  return [value, flash] as const;
};

const Result = ({ result }: { result: ExtractResult }) => {
  const r = useT().gen.result;
  const { tokens, files } = result;
  const keys = Object.keys(files) as (keyof GeneratedFiles)[];
  const [tab, setTab] = useState<keyof GeneratedFiles>("DESIGN.md");
  const [copied, flashCopied] = useFlash<"ok" | "failed">();
  const [hex, flashHex] = useFlash<string>();
  const [shared, flashShared] = useFlash<boolean>();
  const tabRefs = useRef<Partial<Record<keyof GeneratedFiles, HTMLButtonElement | null>>>({});
  const host = tokens.name;
  const snap = toSnapshot(tokens);
  const [kept, setKept] = useState(false);
  useEffect(() => setKept(readHistory().some((x) => x.url === snap.url)), [snap.url]);

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const onTabKey = (e: KeyboardEvent) => {
    const i = keys.indexOf(tab);
    const next = e.key === "ArrowRight" ? keys[(i + 1) % keys.length] : e.key === "ArrowLeft" ? keys[(i - 1 + keys.length) % keys.length] : e.key === "Home" ? keys[0] : e.key === "End" ? keys[keys.length - 1] : undefined;
    if (!next) return;
    e.preventDefault();
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const downloadAll = () => keys.forEach((f, i) => setTimeout(() => download(fileName(host, f), files[f]), i * 250));

  return (
    <section aria-labelledby="result-title" className="result-card grid grid-cols-[minmax(0,1fr)] gap-10 rounded-[24px] border border-border bg-card p-5 shadow-e4 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <KzEyebrow>
            {r.eyebrow}
            {result.cached ? ` · ${r.cached}` : ""}
            {tokens.source.engine.includes("local") ? ` · ${r.local}` : ""} · {tokens.source.extractedAt}
          </KzEyebrow>
          <h2 id="result-title" tabIndex={-1} className="mt-3 font-kz-display text-kz-title outline-none">
            {host}
          </h2>
          <p className="mt-1 text-sm text-kz-muted">{r.counts(Object.keys(tokens.colors).length, Object.keys(tokens.typography).length, Object.keys(tokens.components).length)}</p>
          <p className="mt-1 break-words text-sm text-kz-muted">
            {r.pages}: <span className="font-kz-mono">{tokens.source.pages.map((p) => new URL(p).pathname).join(" · ")}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <KzButton variant="ghost" size="sm" onClick={async () => (await copyText(window.location.href)) && flashShared(true)}>
            {shared ? <Check className="h-4 w-4" aria-hidden="true" /> : <Link2 className="h-4 w-4" aria-hidden="true" />}
            <span aria-live="polite">{shared ? r.shared : r.share}</span>
          </KzButton>
          <KzButton variant="ghost" size="sm" aria-pressed={kept} onClick={() => {
              saveToHistory(snap);
              setKept(true);
            }}>
            {kept ? <BookmarkCheck className="h-4 w-4" aria-hidden="true" /> : <Bookmark className="h-4 w-4" aria-hidden="true" />}
            {kept ? r.kept : r.keep}
          </KzButton>
          <KzButton variant="ghost" size="sm" onClick={() => downloadPalette(snap)}>
            <Image className="h-4 w-4" aria-hidden="true" /> {r.png}
          </KzButton>
          <KzButton variant="ghost" size="sm" onClick={downloadAll}>
            <Download className="h-4 w-4" aria-hidden="true" /> {r.downloadAll}
          </KzButton>
          <KzButton size="sm" onClick={() => download(fileName(host, "DESIGN.md"), files["DESIGN.md"])}>
            <Download className="h-4 w-4" aria-hidden="true" /> {r.download}
          </KzButton>
        </div>
      </header>

      <div>
        <h3 className="mb-3 font-kz-mono text-kz-label text-kz-muted">{r.colors}</h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Object.entries(tokens.colors).map(([name, value]) => (
            <li key={name}>
              <button type="button" className="swatch group w-full overflow-hidden rounded-xl border border-border text-left" onClick={async () => (await copyText(value)) && flashHex(value)} aria-label={`${name} : ${hex === value ? r.copiedHex(value) : r.copyHex(value)}`}>
                <span className="block h-16" style={{ background: value }} />
                <span className="flex items-center justify-between gap-2 px-3 py-2">
                  <span>
                    <span className="block text-sm font-display font-semibold">{name}</span>
                    <span className="block font-kz-mono text-kz-label text-kz-muted">{value}</span>
                  </span>
                  {hex === value ? <Check className="h-4 w-4 text-primary" aria-hidden="true" /> : <Copy className="h-4 w-4 text-kz-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="sr-only" aria-live="polite">
          {hex ? r.copiedHex(hex) : ""}
        </p>
      </div>

      <TokenDiagram tokens={tokens} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h3 className="mb-3 font-kz-mono text-kz-label text-kz-muted">{r.typography}</h3>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3">
            {Object.entries(tokens.typography)
              .slice(0, 7)
              .map(([name, t]) => (
                <li key={name} className="border-b border-border pb-3">
                  <p className="font-kz-mono text-kz-label text-kz-muted">
                    {name} · {t.fontFamily} · {t.fontSize} / {t.fontWeight}
                  </p>
                  <p
                    className="truncate text-foreground"
                    style={{
                      fontFamily: `"${t.fontFamily}", system-ui, sans-serif`,
                      fontSize: `min(${t.fontSize}, 40px)`,
                      fontWeight: t.fontWeight,
                      letterSpacing: t.letterSpacing,
                      textTransform: (t.textTransform as "uppercase") ?? "none",
                      lineHeight: 1.2,
                    }}
                  >
                    {r.sample}
                  </p>
                </li>
              ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-kz-mono text-kz-label text-kz-muted">{r.contrast}</h3>
          <table className="w-full text-sm">
            <caption className="sr-only">{r.contrastCaption}</caption>
            <thead>
              <tr className="text-left text-kz-muted">
                <th scope="col" className="py-2 font-normal">
                  {r.pair}
                </th>
                <th scope="col" className="py-2 font-normal">
                  {r.ratio}
                </th>
                <th scope="col" className="py-2 font-normal">
                  {r.aa}
                </th>
              </tr>
            </thead>
            <tbody>
              {tokens.contrast.map((c) => (
                <tr key={c.label} className="border-t border-border">
                  <td className="py-2">{c.label}</td>
                  <td className="py-2 font-kz-mono">{c.ratio}:1</td>
                  <td className="py-2">
                    <span className="contrast-badge" data-level={c.aa ? "pass" : c.aaLarge ? "large" : "fail"}>
                      {c.aa ? r.pass : c.aaLarge ? r.large : r.fail}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h3 className="mb-3 font-kz-mono text-kz-label text-kz-muted">{r.componentsTitle}</h3>
          <ul className="grid gap-2 text-sm">
            {Object.entries(tokens.componentUse).map(([name, use]) => (
              <li key={name} className="flex flex-wrap justify-between gap-x-4 border-b border-border pb-2">
                <span className="font-kz-mono">{name}</span>
                <span className="text-kz-muted">{[r.seen(use.count), ...Object.keys(tokens.componentStates[name] ?? {})].join(" · ")}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-1 font-kz-mono text-kz-label text-kz-muted">{r.themeTitle[tokens.theme.measured === "light" ? "dark" : "light"]}</h3>
          <p className="mb-3 text-xs text-kz-muted">{r.themeNote}</p>
          <ul className="grid gap-2 text-sm">
            {Object.entries(tokens.theme.derived).map(([name, value]) => (
              <li key={name} className="flex items-center justify-between gap-4 border-b border-border pb-2">
                <span className="flex items-center gap-2 font-kz-mono">
                  <span aria-hidden="true" className="size-5 rounded-full border border-border" style={{ backgroundColor: value }} />
                  {name}
                </span>
                <span className="font-kz-mono text-kz-muted">{value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {tokens.motion && (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h3 className="mb-3 font-kz-mono text-kz-label text-kz-muted">
              {r.motion} · {r.motionTokens}
            </h3>
            {Object.keys(tokens.motion.durations).length + Object.keys(tokens.motion.easings).length === 0 ? (
              <p className="text-sm text-kz-muted">{r.motionNone}</p>
            ) : (
              <ul className="grid gap-2 text-sm">
                {Object.entries(tokens.motion.durations).map(([k, v]) => (
                  <li key={`d-${k}`} className="flex justify-between gap-4 border-b border-border pb-2">
                    <span className="font-kz-mono">duration.{k}</span>
                    <span className="font-kz-mono text-kz-muted">{v}</span>
                  </li>
                ))}
                {Object.entries(tokens.motion.easings).map(([k, v]) => (
                  <li key={`e-${k}`} className="flex justify-between gap-4 border-b border-border pb-2">
                    <span className="font-kz-mono">easing.{k}</span>
                    <span className="min-w-0 truncate font-kz-mono text-kz-muted" title={v}>
                      {v}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="mb-1 font-kz-mono text-kz-label text-kz-muted">{r.motionReview}</h3>
            <p className="mb-3 text-xs text-kz-muted">{r.motionSource}</p>
            <ul className="grid gap-2 text-sm">
              {tokens.motion.review.map((f) => (
                <li key={f.id} className="border-b border-border pb-2">
                  <span className="contrast-badge mr-2" data-level={f.level === "pass" ? "pass" : f.level === "info" ? "large" : "fail"}>
                    {r.level[f.level]}
                  </span>
                  <span lang="en">{f.message.replace(/`/g, "")}</span>
                  {f.evidence && (
                    <span className="mt-1 block font-kz-mono text-xs text-kz-muted" lang="en">
                      {f.evidence}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div>
        <div role="tablist" aria-label={r.files} className="flex flex-wrap gap-2" onKeyDown={onTabKey}>
          {keys.map((f) => (
            <button
              key={f}
              ref={(el) => {
                tabRefs.current[f] = el;
              }}
              role="tab"
              type="button"
              id={`tab-${f}`}
              aria-selected={tab === f}
              aria-controls="file-panel"
              tabIndex={tab === f ? 0 : -1}
              onClick={() => setTab(f)}
              className={`h-10 rounded-full border px-4 text-sm font-display font-semibold transition-colors duration-150 ${tab === f ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:border-primary hover:text-primary"}`}
            >
              {r.labels[f]}
            </button>
          ))}
        </div>
        <div id="file-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="kz-surface-ink mt-4 overflow-hidden rounded-xl">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-2">
            <span className="font-kz-mono text-kz-label text-white/70">{fileName(host, tab)}</span>
            <div className="flex gap-2">
              <button type="button" onClick={async () => flashCopied((await copyText(files[tab])) ? "ok" : "failed")} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 text-xs font-display font-semibold text-white hover:bg-white/20">
                {copied === "ok" ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                <span aria-live="polite">{copied === "ok" ? r.copied : copied === "failed" ? r.copyFailed : r.copy}</span>
              </button>
              <button type="button" onClick={() => download(fileName(host, tab), files[tab])} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 text-xs font-display font-semibold text-white hover:bg-white/20">
                <Download className="h-3.5 w-3.5" aria-hidden="true" /> {r.dl}
              </button>
            </div>
          </div>
          <pre className="max-h-[520px] overflow-auto p-4 font-kz-mono text-xs leading-relaxed text-white/90" tabIndex={0}>
            <code>{files[tab]}</code>
          </pre>
        </div>
      </div>

      {tokens.gaps.length > 0 && (
        <div>
          <h3 className="mb-3 font-kz-mono text-kz-label text-kz-muted">{r.gaps}</h3>
          <ul className="grid list-disc gap-1 pl-5 text-sm text-kz-muted" lang="en">
            {tokens.gaps.map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
