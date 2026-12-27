import { useEffect, useState } from "react";
import { ArrowRight, Pause, Play, Trash2 } from "lucide-react";
import { EXAMPLES, GeneratorForm, GeneratorResult, useGenerator, type Gen } from "@/components/Generator";
import { BrandDiagram } from "@/components/BrandDiagram";
import { HeroDemo } from "@/components/HeroDemo";
import { SamplePreview } from "@/components/SamplePreview";
import { Swatch } from "@/components/Snapshot";
import { KzButton, KzEyebrow, KzFaq, KzSectionHead } from "@/components/kz";
import { clearHistory, readHistory, removeFromHistory, type Snapshot } from "@/lib/snapshot";
import { useI18n, useHref } from "@/i18n";
import { GROUP_LINKS } from "@/lib/group";

const Hero = ({ gen }: { gen: Gen }) => {
  const h = useI18n().t.hero;
  return (
    <section className="kz-hero kz-surface-base hero-dots" aria-labelledby="hero-title">
      <div className="kz-hero-stage kz-container">
        <div className="kz-hero-copy">
          <KzEyebrow className="reveal">{h.eyebrow}</KzEyebrow>
          <h1 id="hero-title" className="kz-hero-title text-kz-hero reveal" data-d="1">
            {h.titleA} <span className="kz-hero-title-2">{h.titleB}</span>
          </h1>
          <p className="kz-hero-lede text-kz-lede reveal" data-d="2">
            {h.lede}
          </p>
          <div id="generer" className="mt-8 scroll-mt-[calc(var(--topbanner-h)+var(--header-h)+24px)] reveal" data-d="3">
            <GeneratorForm gen={gen} />
          </div>
          <div className="mt-5 reveal" data-d="4">
            <KzButton href={GROUP_LINKS.appointment} variant="ghost">
              {h.appointment}
            </KzButton>
          </div>
          <ul className="kz-hero-proof reveal" data-d="4">
            {h.proof.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <div className="kz-hero-visual">
          <HeroDemo />
        </div>
      </div>
    </section>
  );
};

const Examples = ({ gen }: { gen: Gen }) => {
  const e = useI18n().t.home.examples;
  const [paused, setPaused] = useState(false);
  const loading = gen.state.status === "loading";
  // La copie qui fait boucler le défilement est décorative : des <span>, pas des boutons.
  const chip = (ex: string, clone: boolean) => (
    <li key={(clone ? "c-" : "") + ex}>
      {clone ? (
        <span className="mq-chip">
          <span className="mq-dot" />
          {ex}
        </span>
      ) : (
        <button type="button" className="mq-chip" disabled={loading} onClick={() => void gen.run(ex)}>
          <span className="mq-dot" aria-hidden="true" />
          {ex}
        </button>
      )}
    </li>
  );
  return (
    <section id="exemples" className="kz-surface-paper py-[var(--section-y)] scroll-mt-[calc(var(--topbanner-h)+var(--header-h))]" aria-labelledby="ex-title">
      <div className="kz-container flex flex-wrap items-end justify-between gap-6">
        <KzSectionHead id="ex-title" eyebrow={e.eyebrow} title={e.title} lede={e.lede} />
        <button type="button" className="mq-toggle" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
          {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          {paused ? e.play : e.pause}
        </button>
      </div>
      <div className="mq mt-10" data-paused={paused ? "true" : undefined}>
        <div className="mq-track">
          <ul className="mq-list">{EXAMPLES.map((ex) => chip(ex, false))}</ul>
          <ul className="mq-list" aria-hidden="true">
            {EXAMPLES.map((ex) => chip(ex, true))}
          </ul>
        </div>
      </div>
    </section>
  );
};

/** Le parcours réel, dans l'ordre : la numérotation porte l'information. */
const Steps = () => {
  const st = useI18n().t.home.steps;
  return (
    <section className="kz-surface-ink py-[var(--section-y)]" aria-labelledby="steps-title">
      <div className="kz-container grid gap-12">
        <KzSectionHead id="steps-title" eyebrow={st.eyebrow} title={st.title} wide />
        <ol className="steps">
          {st.items.map((it, i) => (
            <li key={it.title} className="steps-item">
              <span className="steps-n font-kz-mono" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="font-kz-display text-kz-subtitle">{it.title}</h3>
              <p className="text-kz-muted [text-wrap:pretty]">{it.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

const Bento = () => {
  const b = useI18n().t.home.bento;
  return (
    <section className="kz-surface-base py-[var(--section-y)]" aria-labelledby="bento-title">
      <div className="kz-container grid gap-12">
        <KzSectionHead id="bento-title" eyebrow={b.eyebrow} title={b.title} wide />
        <ul className="bento">
          {b.items.map((it, i) => (
            <li key={it.title} className="bento-cell spot-card" data-i={i}>
              {i === 0 && (
                <div className="bento-swatches" aria-hidden="true">
                  <span data-c="a" />
                  <span data-c="b" />
                  <span data-c="c" />
                  <span data-c="d" />
                  <code>letter-spacing: -0.024em</code>
                </div>
              )}
              {i === 2 && (
                <div className="bento-contrast" aria-hidden="true">
                  <b>AA</b>
                  <span>7,2:1</span>
                </div>
              )}
              <h3 className="font-kz-display text-kz-subtitle">{it.title}</h3>
              <p className="text-kz-muted">{it.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/** Ce que permet le profil diagram-design, montré dans ses deux thèmes. */
const Diagrams = () => {
  const { t } = useI18n();
  const d = t.home.diagram;
  const href = useHref();
  return (
    <section id="schemas" className="kz-surface-ink py-[var(--section-y)] scroll-mt-[calc(var(--topbanner-h)+var(--header-h))]" aria-labelledby="diag-title">
      <div className="kz-container grid gap-12 xl:grid-cols-12">
        <div className="grid content-start gap-6 xl:col-span-5">
          <KzSectionHead id="diag-title" eyebrow={d.eyebrow} title={d.title} lede={d.lede} />
          <p className="text-sm text-kz-muted">{d.note}</p>
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <a href={href("/formats#diagram-design")} className="kz-link">
              {d.more}
              <span className="kz-link-arrow" aria-hidden="true">
                →
              </span>
            </a>
            <a href="https://github.com/cathrynlavery/diagram-design" className="kz-link" target="_blank" rel="noopener noreferrer">
              {d.tool}
              <span className="sr-only">{t.common.newTab}</span>
              <span className="kz-link-arrow" aria-hidden="true">
                →
              </span>
            </a>
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 xl:col-span-7">
          <BrandDiagram skin="light" />
          <BrandDiagram skin="dark" />
        </div>
      </div>
    </section>
  );
};

const Audience = () => {
  const a = useI18n().t.home.audience;
  return (
    <section className="kz-surface-paper py-[var(--section-y)]" aria-labelledby="aud-title">
      <div className="kz-container grid gap-12">
        <KzSectionHead id="aud-title" eyebrow={a.eyebrow} title={a.title} wide />
        <ul className="audience">
          {a.items.map((it) => (
            <li key={it.who} className="audience-row">
              <h3 className="font-kz-display text-kz-subtitle">{it.who}</h3>
              <p className="text-kz-muted [text-wrap:pretty]">{it.need}</p>
              <p className="[text-wrap:pretty]">{it.how}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

const HomeFaq = () => {
  const { t } = useI18n();
  const href = useHref();
  return (
    <section className="kz-surface-base py-[var(--section-y)]" aria-labelledby="hfaq-title">
      <div className="kz-container grid gap-10 lg:grid-cols-12">
        <div className="grid content-start gap-6 lg:col-span-4">
          <KzSectionHead id="hfaq-title" eyebrow={t.home.faq.eyebrow} title={t.home.faq.title} />
          <a href={href("/faq")} className="kz-link">
            {t.home.faq.more}
            <span className="kz-link-arrow" aria-hidden="true">
              →
            </span>
          </a>
        </div>
        <div className="lg:col-span-8">
          <KzFaq items={t.faq.items.slice(0, 5)} />
        </div>
      </div>
    </section>
  );
};

const FinalCta = () => {
  const c = useI18n().t.home.cta;
  return (
    <section className="kz-surface-paper py-[var(--section-y)]" aria-labelledby="cta-title">
      <div className="kz-container grid justify-items-start gap-6">
        <h2 id="cta-title" className="max-w-[22ch] font-kz-display text-kz-display [text-wrap:balance]">
          {c.title}
        </h2>
        <p className="max-w-[60ch] text-kz-lede text-kz-muted [text-wrap:pretty]">{c.text}</p>
        <KzButton href="#generer">
          {c.button} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </KzButton>
      </div>
    </section>
  );
};

const Next = () => {
  const n = useI18n().t.home.next;
  const href = useHref();
  return (
    <section className="kz-surface-paper py-[var(--section-y)]" aria-labelledby="next-title">
      <div className="kz-container grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <KzSectionHead id="next-title" eyebrow={n.eyebrow} title={n.title} />
        </div>
        <ul className="next-list lg:col-span-7">
          {n.links.map((l, i) => (
            <li key={l.href}>
              <a href={href(l.href)} className="next-link group">
                <span className="font-kz-mono text-kz-label text-kz-accent">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 font-kz-display text-kz-subtitle">{l.label}</span>
                <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/** Analyses gardées par le visiteur dans ce navigateur (rien côté serveur). */
const History = ({ gen }: { gen: Gen }) => {
  const { t } = useI18n();
  const h = t.history;
  const href = useHref();
  const [list, setList] = useState<Snapshot[]>([]);
  useEffect(() => {
    const load = () => setList(readHistory());
    load();
    window.addEventListener("kz-history", load);
    return () => window.removeEventListener("kz-history", load);
  }, []);
  if (!list.length) return null;
  return (
    <section className="kz-surface-base py-[calc(var(--section-y)*0.8)]" aria-labelledby="hist-title">
      <div className="kz-container grid gap-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <KzSectionHead id="hist-title" eyebrow={h.eyebrow} title={h.title} lede={h.lede} />
          <div className="flex flex-wrap gap-2">
            {list.length > 1 && (
              <KzButton size="sm" variant="ghost" href={href("/galerie#comparer")}>
                {h.compare}
              </KzButton>
            )}
            <KzButton size="sm" variant="ghost" onClick={clearHistory}>
              <Trash2 className="h-4 w-4" aria-hidden="true" /> {h.clear}
            </KzButton>
          </div>
        </div>
        <ul className="grid gap-3">
          {list.map((s) => (
            <li key={s.url} className="hist-item flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-border bg-card px-5 py-4">
              <span className="min-w-[10rem] flex-1">
                <span className="block font-display font-semibold">{s.host}</span>
                <span className="block font-kz-mono text-kz-label text-kz-muted">
                  <time dateTime={s.measuredAt}>{s.measuredAt}</time>
                </span>
              </span>
              <span className="flex gap-1" aria-hidden="true">
                {Object.values(s.colors).map((hex, i) => (
                  <Swatch key={i} hex={hex} className="h-7 w-7 rounded-md" />
                ))}
              </span>
              <span className="flex gap-2">
                <KzButton size="sm" onClick={() => void gen.run(s.url)} disabled={gen.state.status === "loading"}>
                  {h.open}
                  <span className="sr-only"> : {s.host}</span>
                </KzButton>
                <button type="button" className="hist-remove" onClick={() => removeFromHistory(s.url)} aria-label={h.remove(s.host)} title={h.remove(s.host)}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export const Home = () => {
  const gen = useGenerator();
  return (
    <>
      <Hero gen={gen} />
      {gen.state.status === "done" && (
        <div className="kz-surface-paper py-[var(--section-y)]">
          <div className="kz-container">
            <GeneratorResult gen={gen} />
          </div>
        </div>
      )}
      <History gen={gen} />
      <Steps />
      <SamplePreview />
      <Examples gen={gen} />
      <Bento />
      <Diagrams />
      <Audience />
      <HomeFaq />
      <Next />
      <FinalCta />
    </>
  );
};
