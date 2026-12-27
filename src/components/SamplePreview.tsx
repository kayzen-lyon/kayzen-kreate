/**
 * Aperçu du résultat sur l'accueil : un site de la galerie, mesuré par le
 * moteur, rendu avec les mêmes fonctions d'export que le générateur.
 * L'instantané ne garde que l'essentiel : les fichiers montrés sont des extraits.
 */
import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight } from "lucide-react";
import gallery from "@/data/gallery.json";
import { renderCss, renderTailwind, yaml } from "@/engine/render";
import type { DesignTokens } from "@/engine/types";
import type { Snapshot } from "@/lib/snapshot";
import { Swatch, TypeSpecimen } from "@/components/Snapshot";
import { KzButton, KzSectionHead } from "@/components/kz";
import { useHref, useI18n } from "@/i18n";

const GALLERY = gallery as unknown as Snapshot[];
const FILES = ["DESIGN.md", "tokens.css", "tailwind.theme.js"] as const;
type File = (typeof FILES)[number];

const asTokens = (s: Snapshot) =>
  ({
    name: s.host,
    source: { url: s.url, title: s.host, extractedAt: s.measuredAt, pagesAnalyzed: 1, pages: [s.url], engine: "Kreate" },
    colors: s.colors,
    typography: s.typography,
    fonts: s.fonts,
    rounded: s.rounded,
    spacing: {},
    shadows: {},
  }) as unknown as DesignTokens;

const excerpt = (s: Snapshot, f: File) => {
  if (f === "tokens.css") return renderCss(asTokens(s));
  if (f === "tailwind.theme.js") return renderTailwind(asTokens(s));
  const front = { version: "alpha", name: s.host, source: { url: s.url, extractedAt: s.measuredAt }, colors: s.colors, typography: s.typography, rounded: s.rounded };
  return `---\n${yaml(front)}\n---\n\n# Design system: ${s.host}\n\n## Overview\n…\n`;
};

export const SamplePreview = () => {
  const p = useI18n().t.home.sample;
  const href = useHref();
  const [site, setSite] = useState(GALLERY[0]);
  const [tab, setTab] = useState<File>("DESIGN.md");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  if (!site) return null;

  const onTabKey = (e: KeyboardEvent) => {
    const i = FILES.indexOf(tab);
    const next = e.key === "ArrowRight" ? FILES[(i + 1) % FILES.length] : e.key === "ArrowLeft" ? FILES[(i - 1 + FILES.length) % FILES.length] : null;
    if (!next) return;
    e.preventDefault();
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section id="apercu" className="kz-surface-paper py-[var(--section-y)] scroll-mt-[calc(var(--topbanner-h)+var(--header-h))]" aria-labelledby="sample-title">
      <div className="kz-container grid gap-10">
        <KzSectionHead id="sample-title" eyebrow={p.eyebrow} title={p.title} lede={p.lede} wide />

        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-3 font-kz-mono text-kz-label text-kz-muted">{p.pick}</legend>
          {GALLERY.map((s) => (
            <button key={s.host} type="button" aria-pressed={s.host === site.host} onClick={() => setSite(s)} className="sample-site">
              {s.host}
            </button>
          ))}
        </fieldset>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="sample-specimen lg:col-span-5">
            <div>
              <h3 className="font-kz-mono text-kz-label text-kz-muted">{p.colors}</h3>
              <ul className="mt-3 grid grid-cols-4 gap-2">
                {Object.entries(site.colors).map(([role, hex]) => (
                  <li key={role} className="min-w-0">
                    <Swatch hex={hex} className="block h-12 w-full rounded-lg" />
                    <span className="mt-1.5 block truncate text-xs font-display font-semibold">{role}</span>
                    <span className="block font-kz-mono text-[0.6875rem] text-kz-muted">{hex}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-kz-mono text-kz-label text-kz-muted">{p.type}</h3>
              <div className="mt-3">
                <TypeSpecimen s={site} text={site.host} />
              </div>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <div>
                <h3 className="font-kz-mono text-kz-label text-kz-muted">{p.radius}</h3>
                <p className="mt-2 font-kz-mono text-sm">{Object.values(site.rounded).join(" · ")}</p>
              </div>
              <div>
                <h3 className="font-kz-mono text-kz-label text-kz-muted">{p.contrastTitle}</h3>
                <p className="mt-2 text-sm">{p.contrast(site.contrast.pass, site.contrast.total)}</p>
              </div>
            </div>
            <p className="text-xs text-kz-muted">{p.measured(site.measuredAt)}</p>
          </div>

          <div className="lg:col-span-7">
            <div role="tablist" aria-label={p.files} className="flex flex-wrap gap-2" onKeyDown={onTabKey}>
              {FILES.map((f) => (
                <button
                  key={f}
                  ref={(el) => {
                    tabRefs.current[f] = el;
                  }}
                  role="tab"
                  type="button"
                  id={`sample-tab-${f}`}
                  aria-selected={tab === f}
                  aria-controls="sample-panel"
                  tabIndex={tab === f ? 0 : -1}
                  onClick={() => setTab(f)}
                  className="sample-tab"
                >
                  {f}
                </button>
              ))}
            </div>
            <div id="sample-panel" role="tabpanel" aria-labelledby={`sample-tab-${tab}`} className="kz-surface-ink mt-4 overflow-hidden rounded-xl">
              <p className="border-b border-white/10 px-4 py-2 font-kz-mono text-kz-label text-white/70">{p.excerpt(site.host)}</p>
              <pre className="max-h-[440px] overflow-auto p-4 font-kz-mono text-xs leading-relaxed text-white/90" tabIndex={0}>
                <code>{excerpt(site, tab)}</code>
              </pre>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <KzButton href="#generer">
            {p.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </KzButton>
          <a href={href("/galerie")} className="kz-link">
            {p.gallery}
            <span className="kz-link-arrow" aria-hidden="true">
              →
            </span>
          </a>
        </div>
      </div>
    </section>
  );
};
