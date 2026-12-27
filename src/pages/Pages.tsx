/**
 * Pages de contenu : formats, méthode, API, comparatif, FAQ, open source, 404.
 * Textes : src/i18n ; les extraits de code ne se traduisent pas.
 */
import { useState, type ReactNode } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";
import { KzButton, KzEyebrow, KzFaq, KzSectionHead } from "@/components/kz";
import { useI18n, useHref } from "@/i18n";
import { REPO_URL, SITE_URL } from "@/lib/site";

export const PageHead = ({ eyebrow, title, lede, children }: { eyebrow: string; title: string; lede?: string; children?: ReactNode }) => (
  <section className="kz-surface-base hero-dots border-b border-border" aria-labelledby="page-title">
    <div className="kz-container grid gap-6 py-[calc(var(--section-y)*0.9)]">
      <KzEyebrow className="reveal">{eyebrow}</KzEyebrow>
      <h1 id="page-title" className="reveal max-w-[22ch] font-kz-display text-kz-display [text-wrap:balance]" data-d="1">
        {title}
      </h1>
      {lede && (
        <p className="reveal max-w-[62ch] text-kz-lede text-kz-muted [text-wrap:pretty]" data-d="2">
          {lede}
        </p>
      )}
      {children}
    </div>
  </section>
);

const CodeBlock = ({ code, label }: { code: string; label: string }) => {
  const t = useI18n().t.gen.result;
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch {
      /* copie refusée : le texte reste sélectionnable */
    }
  };
  return (
    <div className="kz-surface-ink overflow-hidden rounded-xl">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-2">
        <span className="font-kz-mono text-kz-label text-white/70">{label}</span>
        <button type="button" onClick={copy} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 text-xs font-display font-semibold text-white hover:bg-white/20">
          {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
          <span aria-live="polite">{done ? t.copied : t.copy}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-kz-mono text-xs leading-relaxed text-white/90" tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  );
};

const SAMPLES: Record<string, string> = {
  "design-md": `---
version: alpha
name: example.com
colors:
  primary: "#B7481F"
  ink: "#0D1621"
  canvas: "#F3F4F6"
typography:
  display-xl:
    fontFamily: Outfit
    fontSize: 68px
    fontWeight: 800
    letterSpacing: -1.6px
rounded:
  full: 9999px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.full}"
---

## Overview
…`,
  css: `:root {
  --color-primary: #B7481F;
  --color-ink: #0D1621;
  --font-display: "Outfit", system-ui, sans-serif;
  --text-display-xl: 68px;
  --rounded-full: 9999px;
  --spacing-unit: 8px;
}`,
  tailwind: `export default {
  colors: { primary: "#B7481F", ink: "#0D1621" },
  fontFamily: { display: ["Outfit", "system-ui", "sans-serif"] },
  fontSize: { "display-xl": ["68px", { lineHeight: "1.05", letterSpacing: "-1.6px" }] },
  borderRadius: { full: "9999px" },
};`,
  dtcg: `{
  "color": {
    "primary": { "$value": "#B7481F", "$type": "color" },
    "ink": { "$value": "#0D1621", "$type": "color" }
  },
  "dimension": {
    "rounded-full": { "$value": "9999px", "$type": "dimension" }
  }
}`,
  replica: `# Design system — example.com

## Principles
- One accent colour, used for actions only.

## Tokens
| Token | Value |
|---|---|
| primary | #B7481F |`,
  "diagram-design": `<!-- diagram-design-profile
name: example.com
slug: example-com
-->
# Style Guide

### Semantic roles

| Role | Purpose | Default (light) | Default (dark) |
|---|---|---|---|
| \`paper\` | Page background | \`#f3f4f6\` | \`#0d1621\` |
| \`ink\` | Primary text | \`#0d1621\` | \`#f3f4f6\` |
| \`accent\` | Focal | \`#b7481f\` | \`#c36543\` |`,
};

export const Formats = () => {
  const f = useI18n().t.formats;
  return (
    <>
      <PageHead eyebrow={f.eyebrow} title={f.title} lede={f.lede}>
        <nav aria-label={f.eyebrow} className="flex flex-wrap gap-2">
          {f.list.map((x) => (
            <a key={x.id} href={`#${x.id}`} className="gen-chip">
              {x.name}
            </a>
          ))}
        </nav>
      </PageHead>
      <div className="kz-surface-paper py-[var(--section-y)]">
        <ol className="kz-container grid gap-16">
          {f.list.map((x, i) => (
            <li key={x.id} id={x.id} className="grid scroll-mt-[calc(var(--topbanner-h)+var(--header-h)+24px)] gap-8 border-t border-border pt-10 lg:grid-cols-12" aria-labelledby={`${x.id}-t`}>
              <div className="grid content-start gap-4 lg:col-span-5">
                <span className="font-kz-mono text-kz-label text-kz-accent">{String(i + 1).padStart(2, "0")}</span>
                <h2 id={`${x.id}-t`} className="font-kz-display text-kz-title">
                  {x.name} <code className="ml-1 align-middle font-kz-mono text-sm font-normal text-kz-muted">{x.file}</code>
                </h2>
                <p className="text-kz-muted">{x.text}</p>
                <p className="grid gap-1 rounded-xl border border-border bg-card p-4 text-sm">
                  <strong className="font-kz-mono text-kz-label text-kz-accent">{f.useLabel}</strong> {x.use}
                </p>
              </div>
              <div className="lg:col-span-7">
                <CodeBlock code={SAMPLES[x.id] ?? ""} label={`${f.sample} · ${x.file}`} />
              </div>
            </li>
          ))}
        </ol>
      </div>
      <CtaBand />
    </>
  );
};

export const Methode = () => {
  const m = useI18n().t.method;
  return (
    <>
      <PageHead eyebrow={m.eyebrow} title={m.title} lede={m.lede} />
      <section className="kz-surface-ink py-[var(--section-y)]" aria-label={m.eyebrow}>
        <ol className="kz-container steps grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {m.steps.map((s, i) => (
            <li key={s.title} className="grid content-start gap-3 border-t border-[var(--kz-line-strong)] pt-6">
              <span className="font-kz-mono text-kz-label text-kz-accent">{String(i + 1).padStart(2, "0")}</span>
              <h2 className="font-kz-display text-kz-subtitle">{s.title}</h2>
              <p className="text-kz-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="kz-surface-base py-[var(--section-y)]" aria-labelledby="modes-title">
        <div className="kz-container grid gap-10">
          <KzSectionHead id="modes-title" eyebrow={m.eyebrow} title={m.modes.title} />
          <div className="grid gap-6 md:grid-cols-2">
            {[m.modes.remote, m.modes.local].map((mode, i) => (
              <div key={mode.title} className="spot-card grid content-start gap-3 rounded-[20px] border border-border bg-card p-6 sm:p-8" data-primary={i === 0 ? "true" : undefined}>
                <h3 className="font-kz-display text-kz-subtitle">{mode.title}</h3>
                <p className="text-kz-muted">{mode.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="kz-surface-paper py-[var(--section-y)]" aria-labelledby="limits-title">
        <div className="kz-container grid gap-8 lg:grid-cols-12">
          <h2 id="limits-title" className="font-kz-display text-kz-title lg:col-span-5">
            {m.limits.title}
          </h2>
          <ul className="grid gap-0 lg:col-span-7">
            {m.limits.items.map((x) => (
              <li key={x} className="border-b border-border py-4 text-kz-muted first:border-t">
                {x}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CtaBand />
    </>
  );
};

export const Api = () => {
  const a = useI18n().t.api;
  const get = `curl "${SITE_URL}/api/design.md?url=https://www.example.com" -o DESIGN.md`;
  const post = `curl -X POST "${SITE_URL}/api/extract" \\
  -H "content-type: application/json" \\
  -d '{"url":"https://www.example.com"}'`;
  return (
    <>
      <PageHead eyebrow={a.eyebrow} title={a.title} lede={a.lede} />
      <section className="kz-surface-paper py-[var(--section-y)]" aria-label={a.eyebrow}>
        <div className="kz-container grid gap-14">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="grid content-start gap-3 lg:col-span-4">
              <h2 className="font-kz-display text-kz-subtitle">
                <code className="font-kz-mono text-primary">GET</code> {a.getTitle}
              </h2>
              <p className="text-kz-muted">{a.getText}</p>
            </div>
            <div className="lg:col-span-8">
              <CodeBlock code={get} label={a.terminal} />
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="grid content-start gap-3 lg:col-span-4">
              <h2 className="font-kz-display text-kz-subtitle">
                <code className="font-kz-mono text-primary">POST</code> {a.postTitle}
              </h2>
              <p className="text-kz-muted">{a.postText}</p>
            </div>
            <div className="lg:col-span-8">
              <CodeBlock code={post} label={a.terminal} />
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <h2 className="font-kz-display text-kz-subtitle lg:col-span-4">{a.limitsTitle}</h2>
            <ul className="grid list-disc gap-2 pl-5 text-kz-muted lg:col-span-8">
              {a.limits.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="grid content-start gap-3 lg:col-span-4">
              <h2 className="font-kz-display text-kz-subtitle">{a.agentTitle}</h2>
              <p className="text-kz-muted">{a.agentText}</p>
            </div>
            <div className="lg:col-span-8">
              <CodeBlock code={a.agentPrompt} label="CLAUDE.md · AGENTS.md" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export const Comparatif = () => {
  const c = useI18n().t.compare;
  return (
    <>
      <PageHead eyebrow={c.eyebrow} title={c.title} lede={c.lede} />
      <section className="kz-surface-paper py-[var(--section-y)]" aria-label={c.eyebrow}>
        <div className="kz-container grid gap-6">
          <div className="overflow-x-auto rounded-[20px] border border-border bg-card" role="region" aria-label={c.caption} tabIndex={0}>
            <table className="w-full min-w-[620px] text-left text-sm">
              <caption className="sr-only">{c.caption}</caption>
              <thead>
                <tr className="border-b border-border">
                  {c.head.map((h, i) => (
                    <th key={h} scope="col" className={`px-5 py-4 font-kz-mono text-kz-label font-normal ${i === 2 ? "text-kz-accent" : "text-kz-muted"}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {c.rows.map(([k, a, b]) => (
                  <tr key={k} className="border-b border-border last:border-0">
                    <th scope="row" className="px-5 py-4 font-display font-semibold">
                      {k}
                    </th>
                    <td className="px-5 py-4 text-kz-muted">{a}</td>
                    <td className="px-5 py-4 font-medium">
                      <span className="inline-flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        {b}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="max-w-[70ch] text-sm text-kz-muted">{c.note}</p>
        </div>
      </section>
      <CtaBand />
    </>
  );
};

export const Faq = () => {
  const f = useI18n().t.faq;
  return (
    <>
      <PageHead eyebrow={f.eyebrow} title={f.title} />
      <section className="kz-surface-paper py-[var(--section-y)]">
        <div className="kz-container grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <KzFaq items={f.items.map((x) => ({ q: x.q, a: <p>{x.a}</p> }))} />
          </div>
          <aside className="grid content-start gap-4 lg:col-span-4">
            <p className="font-kz-display text-kz-subtitle">{f.more}</p>
            <KzButton href={`${REPO_URL}/issues`} variant="ghost" target="_blank" rel="noopener noreferrer">
              {f.moreCta}
              <span className="sr-only">{useI18n().t.common.newTab}</span>
            </KzButton>
          </aside>
        </div>
      </section>
    </>
  );
};

export const OpenSource = () => {
  const { t } = useI18n();
  const o = t.oss;
  return (
    <>
      <PageHead eyebrow={o.eyebrow} title={o.title} lede={o.lede}>
        <div className="kz-hero-actions">
          <KzButton href={REPO_URL} target="_blank" rel="noopener noreferrer">
            {t.common.viewCode}
            <span className="sr-only">{t.common.newTab}</span>
          </KzButton>
        </div>
      </PageHead>
      <section id="contribuer" className="kz-surface-paper scroll-mt-[calc(var(--topbanner-h)+var(--header-h))] py-[var(--section-y)]" aria-labelledby="contrib-title">
        <div className="kz-container grid gap-10">
          <h2 id="contrib-title" className="font-kz-display text-kz-title">
            {o.contribute.title}
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {o.contribute.items.map((c) => (
              <a key={c.href} href={`${REPO_URL}${c.href}`} target="_blank" rel="noopener noreferrer" className="spot-card group grid content-start gap-3 rounded-[20px] border border-border bg-card p-6 sm:p-8">
                <span className="flex items-center gap-2 font-kz-display text-kz-subtitle">
                  {c.label}
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
                <span className="text-kz-muted">{c.text}</span>
                <span className="sr-only">{t.common.newTab}</span>
              </a>
            ))}
          </div>
        </div>
      </section>
      <section id="heberger" className="kz-surface-ink scroll-mt-[calc(var(--topbanner-h)+var(--header-h))] py-[var(--section-y)]" aria-labelledby="host-title">
        <div className="kz-container grid gap-10 lg:grid-cols-12">
          <div className="grid content-start gap-4 lg:col-span-5">
            <h2 id="host-title" className="font-kz-display text-kz-title">
              {o.host.title}
            </h2>
            <p className="text-kz-muted">{o.host.text}</p>
          </div>
          <div className="lg:col-span-7">
            <CodeBlock code={`git clone ${REPO_URL}.git\ncd kayzen-kreate\nnpm install\nnpx wrangler kv namespace create CACHE\nnpm run deploy`} label="Terminal" />
          </div>
        </div>
      </section>
      <section className="kz-surface-base py-[var(--section-y)]" aria-labelledby="stack-title">
        <div className="kz-container grid gap-8 lg:grid-cols-12">
          <h2 id="stack-title" className="font-kz-display text-kz-title lg:col-span-5">
            {o.stack.title}
          </h2>
          <div className="grid gap-6 lg:col-span-7">
            <ul className="grid gap-0">
              {o.stack.items.map((x) => (
                <li key={x} className="border-b border-border py-4 first:border-t">
                  {x}
                </li>
              ))}
            </ul>
            <p className="text-sm text-kz-muted">{o.license}</p>
          </div>
        </div>
      </section>
    </>
  );
};

export const NotFound = () => {
  const { t } = useI18n();
  const href = useHref();
  return (
    <PageHead eyebrow={t.notFound.eyebrow} title={t.notFound.title} lede={t.notFound.text}>
      <div className="kz-hero-actions">
        <KzButton href={href("/")}>{t.notFound.cta}</KzButton>
        <KzButton href={href("/#generer")} variant="ghost">
          {t.common.generate}
        </KzButton>
      </div>
    </PageHead>
  );
};

/** Bandeau d'appel en bas des pages de contenu : retour à l'outil. */
const CtaBand = () => {
  const { t } = useI18n();
  const href = useHref();
  return (
    <section className="kz-surface-ink spot-dark py-[calc(var(--section-y)*0.8)]" aria-label={t.common.generate}>
      <div className="kz-container flex flex-wrap items-center justify-between gap-6">
        <p className="max-w-[24ch] font-kz-display text-kz-title text-white">{t.home.generator.title}</p>
        <KzButton href={href("/#generer")}>
          {t.common.generate} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </KzButton>
      </div>
    </section>
  );
};
