/**
 * Pied de page, sur la structure de celui de kayzen-lyon.com
 * (src/components/layout/Footer.tsx du site Kayzen, 2026-12-04) :
 * bande de contact, vitrine des projets, marque + plan du site, barre légale,
 * signature en filigrane. Adapté à Kreate : pas de carte, d'adresse de
 * locaux ni de réglage des cookies (le site n'en dépose aucun).
 */
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useI18n, useHref } from "@/i18n";
import { EDITOR, REPO_URL } from "@/lib/site";
import { FEATURED_APPS, GROUP_LINKS } from "@/lib/group";
import { GithubIcon } from "../GithubIcon";
import { Brand } from "./Header";

type L = { label: string; href: string; external?: boolean; fr?: boolean };

/* Titres de groupe en casse normale, comme sur kayzen-lyon.com. */
const GROUP_TITLE = "font-display text-sm font-semibold text-white";

export const Footer = () => {
  const { t, locale } = useI18n();
  const href = useHref();
  const f = t.footer;
  const groups: { title: string; links: L[] }[] = [
    {
      title: f.groups.tool,
      links: [
        { label: f.links.generate, href: href("/#generer") },
        { label: f.links.formats, href: href("/formats") },
        { label: f.links.gallery, href: href("/galerie") },
        { label: f.links.compare, href: href("/comparatif") },
        { label: f.links.method, href: href("/methode") },
      ],
    },
    {
      title: f.groups.resources,
      links: [
        { label: f.links.api, href: href("/api") },
        { label: f.links.faq, href: href("/faq") },
        { label: f.links.oss, href: href("/open-source") },
        { label: f.links.changelog, href: `${REPO_URL}/blob/main/CHANGELOG.md`, external: true },
        { label: f.links.issues, href: `${REPO_URL}/issues`, external: true },
        { label: f.links.spec, href: "https://github.com/google-labs-code/design.md", external: true },
      ],
    },
    {
      title: f.groups.info,
      links: [{ label: f.links.agency, href: EDITOR.website, external: true }],
    },
  ];
  // Textes légaux en français seulement : lien vers la version qui fait foi.
  const legal: L[] = [
    { label: f.links.legal, href: "/mentions-legales", fr: true },
    { label: f.links.privacy, href: "/confidentialite", fr: true },
    { label: f.links.accessibility, href: "/accessibilite", fr: true },
  ];
  const linkAttrs = (l: L) => ({
    ...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {}),
    ...(l.fr ? { hrefLang: "fr" } : {}),
  });

  return (
    <footer className="bg-navy-deep text-white">
      {/* Avis demandé à tous, sans contrepartie : la gratuité ne dépend jamais d'un avis (règles de Google). */}
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <p className="max-w-3xl text-sm leading-relaxed text-white/80">
            <strong className="font-semibold text-white">{({"fr": "Kreate est gratuit, sans compte ni crédits.", "en": "Kreate is free, with no account and no credits.", "de": "Kreate ist kostenlos, ohne Konto und ohne Credits.", "es": "Kreate es gratuito, sin cuenta ni créditos."} as Record<string, string>)[locale.code]}</strong> {({"fr": "Ce site vous a été utile ? Votre avis Google, positif ou non, aide d'autres personnes à nous découvrir.", "en": "Was this site useful to you? Your Google review, good or bad, helps other people discover us.", "de": "War diese Website hilfreich? Ihre Google-Bewertung, ob gut oder schlecht, hilft anderen, uns zu entdecken.", "es": "¿Le ha sido útil este sitio? Su reseña en Google, buena o mala, ayuda a otras personas a descubrirnos."} as Record<string, string>)[locale.code]}
          </p>
          <div className="flex shrink-0 flex-wrap gap-x-6">
            <a href="https://www.kayzen-lyon.com/avis-google" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright underline underline-offset-4 transition-colors hover:text-white">
              {({"fr": "Laisser un avis Google", "en": "Leave a Google review", "de": "Google-Bewertung abgeben", "es": "Dejar una reseña en Google"} as Record<string, string>)[locale.code]} <span className="sr-only">{({"fr": "(nouvel onglet)", "en": "(new tab)", "de": "(neuer Tab)", "es": "(nueva pestaña)"} as Record<string, string>)[locale.code]}</span>
            </a>
            <a href="https://www.kayzen-lyon.com/produits" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright underline underline-offset-4 transition-colors hover:text-white">
              {({"fr": "Tous les outils KAYZEN", "en": "All KAYZEN tools", "de": "Alle KAYZEN-Tools", "es": "Todas las herramientas KAYZEN"} as Record<string, string>)[locale.code]} <span className="sr-only">{({"fr": "(nouvel onglet)", "en": "(new tab)", "de": "(neuer Tab)", "es": "(nueva pestaña)"} as Record<string, string>)[locale.code]}</span>
            </a>
          </div>
        </div>
      </div>
      {/* Ouverture : le contact et l'action principale, sur une seule bande. */}
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-8">
            <a href={`mailto:${EDITOR.email}`} className="break-words font-display text-lg font-semibold tracking-tight text-white transition-colors hover:text-gold-bright md:text-xl">
              {EDITOR.email}
            </a>
            <a href={EDITOR.phoneHref} className="font-display text-lg font-semibold tracking-tight text-white/75 transition-colors hover:text-white md:text-xl">
              {EDITOR.phone}
            </a>
          </div>
          <a
            href={href("/#generer")}
            className="group inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full bg-primary px-7 font-display font-bold text-primary-foreground transition-colors hover:bg-primary/90 lg:self-auto"
          >
            {t.nav.cta}
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 pb-8 pt-12">
        {/* 1. Vitrine des six applications phares, comme sur kayzen-lyon.com */}
        <nav aria-label={f.projectsTitle}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-display text-xl font-bold tracking-tight text-white">{f.projectsTitle}</p>
              <p className="mt-1 max-w-xl text-sm text-white/65">{f.projectsLead}</p>
            </div>
            <a href={GROUP_LINKS.products} className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-gold-bright transition-colors hover:text-white">
              <span className="link-grow">{t.group.agency.products.label}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-9">
            {FEATURED_APPS.map((app) => (
              <li key={app.id}>
                <a
                  href={app.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] transition-colors duration-200 hover:border-gold-bright/50 focus-visible:border-gold-bright"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-white/5">
                    <img
                      src={app.thumb}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={400}
                      height={225}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2.5">
                    <span className="min-w-0 text-sm font-medium leading-tight text-white/90 group-hover:text-white">{app.name}</span>
                    <ArrowUpRight className="ml-auto hidden h-3.5 w-3.5 shrink-0 text-white/40 transition-colors group-hover:text-white sm:block" aria-hidden="true" />
                    <span className="sr-only">{t.common.newTab}</span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* 2. Marque + plan du site */}
        <div className="mt-12 grid grid-cols-1 gap-10 border-t border-white/10 pt-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <a href={href("/")} className="inline-flex items-center gap-2" aria-label={t.common.home}>
              <Brand inverse />
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">{f.about}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <a
                href={`${REPO_URL}/blob/main/LICENSE`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-full border border-white/15 bg-white/10 px-4 font-display text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                {f.mit}
                <span className="sr-only">{t.common.newTab}</span>
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${t.nav.github}${t.common.newTab}`}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors duration-200 hover:border-primary hover:bg-primary hover:text-white"
              >
                <GithubIcon className="h-[18px] w-[18px]" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            {groups.map((g) => (
              <nav key={g.title} aria-label={g.title}>
                <p className={`${GROUP_TITLE} mb-2`}>{g.title}</p>
                <ul>
                  {g.links.map((l) => (
                    <li key={l.label}>
                      <a href={l.href} {...linkAttrs(l)} className="flex min-h-11 items-center text-sm text-white/75 transition-colors duration-150 hover:text-white sm:min-h-8">
                        <span className="link-grow">{l.label}</span>
                        {l.external && <span className="sr-only">{t.common.newTab}</span>}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {/* 3. Barre légale */}
        <div className="mt-8 flex flex-col gap-2 border-t border-white/10 pt-4 md:flex-row md:items-center md:justify-between">
          <div className="grid gap-1 text-xs text-white/75">
            {/* suppressHydrationWarning : au Nouvel An, le navigateur calcule une autre année que la page déjà fabriquée. */}
            <p suppressHydrationWarning>{f.rights(new Date().getFullYear())}</p>
            <p lang={locale.hreflang}>{f.independent}</p>
          </div>
          <ul className="flex flex-wrap items-center gap-x-5">
            {legal.map((l) => (
              <li key={l.href}>
                <a href={l.href} {...linkAttrs(l)} className="inline-flex min-h-11 items-center text-xs text-white/75 transition-colors hover:text-white">
                  <span className="link-grow">{l.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        {t.legal.onlyFr && <p className="mt-1 text-xs text-white/60 md:text-right">{t.legal.onlyFr}</p>}
      </div>

      {/* Signature en filigrane, décorative : texte porté par un pseudo-élément
          pour ne pas échouer au test de contraste, comme sur kayzen-lyon.com. */}
      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
        <p className="-mb-[3vw] text-center font-display text-[14vw] font-extrabold leading-[0.8] tracking-tighter text-white/[0.06] after:content-['KREATE']" />
      </div>
    </footer>
  );
};
