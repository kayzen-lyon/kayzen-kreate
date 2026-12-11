/**
 * Bandeau, en-tête et méga-menu, repris de kayzen-lyon.com (Header, MegaMenu) :
 * - l'en-tête se cache quand on descend et revient dès qu'on remonte ;
 * - « Explorer » ouvre un méga-menu à onglets, chacun avec son illustration ;
 *   au survol il s'ouvre aussitôt et se ferme après 200 ms (le temps de
 *   traverser l'espace), au clavier il suit le modèle des onglets ARIA ;
 * - sur mobile, les mêmes rubriques s'empilent dans un panneau plein écran.
 */
import { useCallback, useEffect, useRef, useState, type FocusEvent } from "react";
import { ArrowRight, ChevronDown, Menu, Moon, Sun, X } from "lucide-react";
import { useI18n, useHref } from "@/i18n";
import { useTheme } from "@/lib/theme";
import { REPO_URL } from "@/lib/site";
import { GithubIcon } from "../GithubIcon";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MegaArt } from "./MegaArt";

const TABS = ["tool", "formats", "resources", "community"] as const;
type Tab = (typeof TABS)[number];
const DIRECT = ["formats", "method", "api", "faq"] as const;
const DIRECT_HREF = { formats: "/formats", method: "/methode", api: "/api", faq: "/faq" } as const;

/** Symbole Kreate : version claire sur fond clair, inversée (K clair) sur fond
 *  sombre. `inverse` force la version inversée (pied de page, toujours sombre). */
export const Brand = ({ inverse = false }: { inverse?: boolean }) => (
  <>
    {!inverse && (
      <img src="/kreate-mark.webp" alt="" className="h-11 w-auto shrink-0 dark:hidden" width={60} height={44} loading="eager" decoding="sync" />
    )}
    <img src="/kreate-mark-inverse.webp" alt="" className={`h-11 w-auto shrink-0 ${inverse ? "" : "hidden dark:block"}`} width={60} height={44} loading="eager" decoding="sync" />
    <span className={`text-xl sm:text-2xl font-display font-bold tracking-tight ${inverse ? "text-white" : "text-navy"}`}>Kreate</span>
  </>
);

export const TopBanner = () => {
  const t = useI18n().t;
  return (
    <aside className="kz-surface-ink fixed inset-x-0 top-0 z-[60] flex h-[var(--topbanner-h)] items-center overflow-hidden max-[359.98px]:hidden" aria-label={t.banner.label}>
      <div className="mx-auto flex w-full max-w-7xl items-center justify-center gap-3 px-4 text-xs sm:px-6 md:text-sm">
        <span className="truncate text-white/85">
          <span className="hidden sm:inline">{t.banner.long}</span>
          <span className="sm:hidden">{t.banner.short}</span>
        </span>
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 whitespace-nowrap font-display font-bold text-kz-accent underline decoration-kz-line-strong underline-offset-4 transition-colors hover:text-white hover:decoration-white">
          {t.banner.cta}
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
          <span className="sr-only">{t.common.newTab}</span>
        </a>
      </div>
    </aside>
  );
};

/** Cache l'en-tête à la descente, le montre à la remontée (logique Kayzen). */
const useHideOnScroll = (locked: boolean) => {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let downStreak = 0;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const d = y - last;
        setScrolled(y > 8);
        if (y < 96 || locked) {
          setHidden(false);
          downStreak = 0;
        } else if (d > 8) {
          downStreak += 1;
          if (downStreak >= 2) setHidden(true);
        } else if (d < -8) {
          downStreak = 0;
          setHidden(false);
        }
        if (Math.abs(d) > 8) last = y;
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [locked]);
  return { hidden: hidden && !locked, scrolled };
};

const MegaPanel = ({ tab, setTab, onNavigate }: { tab: Tab; setTab: (t: Tab) => void; onNavigate: () => void }) => {
  const { t } = useI18n();
  const href = useHref();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ tool: null, formats: null, resources: null, community: null });

  const onKey = (e: React.KeyboardEvent) => {
    const i = TABS.indexOf(tab);
    const next = e.key === "ArrowDown" ? TABS[(i + 1) % TABS.length] : e.key === "ArrowUp" ? TABS[(i - 1 + TABS.length) % TABS.length] : e.key === "Home" ? TABS[0] : e.key === "End" ? TABS[TABS.length - 1] : null;
    if (!next) return;
    e.preventDefault();
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const data = t.mega.tabs[tab];
  return (
    <div id="mega-panel" className="mega-menu-active absolute inset-x-0 top-full hidden border-b border-border bg-background shadow-e4 lg:block">
      <div className="mx-auto grid max-w-7xl grid-cols-12 gap-8 px-6 py-8">
        <div className="col-span-3 grid content-start">
          <div role="tablist" aria-orientation="vertical" aria-label={t.mega.label} className="grid content-start gap-1" onKeyDown={onKey}>
          {TABS.map((k) => (
            <button
              key={k}
              ref={(el) => {
                tabRefs.current[k] = el;
              }}
              type="button"
              role="tab"
              id={`mega-tab-${k}`}
              aria-selected={tab === k}
              aria-controls="mega-tabpanel"
              tabIndex={tab === k ? 0 : -1}
              onClick={() => setTab(k)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setTab(k)}
              className={`group flex min-h-12 items-center justify-between rounded-xl px-4 text-left font-display font-semibold transition-colors duration-150 ${tab === k ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t.mega.tabs[k].title}
              <ArrowRight className={`h-4 w-4 transition-[opacity,transform] duration-200 ${tab === k ? "translate-x-0 text-primary opacity-100" : "-translate-x-1 opacity-0"}`} aria-hidden="true" />
            </button>
          ))}
          </div>
          <p className="mt-4 border-t border-border px-4 pt-4 text-sm text-muted-foreground">{t.mega.footerNote}</p>
        </div>

        <div id="mega-tabpanel" role="tabpanel" aria-labelledby={`mega-tab-${tab}`} className="col-span-5 grid content-start gap-4" key={tab}>
          <p className="font-kz-mono text-kz-label text-kz-muted">{data.lede}</p>
          <ul className="mm-list grid gap-1">
            {data.items.map((item) => (
              <li key={item.href}>
                <a href={href(item.href)} onClick={onNavigate} className="group grid gap-0.5 rounded-xl px-4 py-3 transition-colors duration-150 hover:bg-muted">
                  <span className="flex items-center gap-2 font-display font-semibold text-foreground">
                    {item.label}
                    <ArrowRight className="h-3.5 w-3.5 -translate-x-1 text-primary opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
                  </span>
                  <span className="text-sm text-muted-foreground">{item.desc}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-4 grid content-start gap-4">
          <div className="mm-stage" aria-hidden="true">
            <MegaArt kind={tab} />
          </div>
          <a href={href("/#generer")} onClick={onNavigate} className="kz-btn justify-self-start" data-variant="signal" data-size="sm">
            {t.mega.footerCta}
          </a>
        </div>
      </div>
    </div>
  );
};

const MobileMenu = ({ onClose }: { onClose: () => void }) => {
  const { t } = useI18n();
  const href = useHref();
  const [openGroup, setOpenGroup] = useState<Tab | null>("tool");
  return (
    <div id="mobile-menu-panel" className="kz-surface-base menu-panel-enter h-[calc(100dvh-var(--topbanner-h)-var(--header-h))] overflow-y-auto overscroll-contain border-t border-border px-4 pb-10 pt-4 lg:hidden">
      <ul className="grid gap-1">
        {TABS.map((k) => {
          const expanded = openGroup === k;
          return (
            <li key={k} className="border-b border-border">
              <button type="button" aria-expanded={expanded} aria-controls={`m-group-${k}`} onClick={() => setOpenGroup(expanded ? null : k)} className="flex min-h-14 w-full items-center justify-between text-left text-lg font-display font-semibold">
                {t.mega.tabs[k].title}
                <ChevronDown className={`h-5 w-5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
              <ul id={`m-group-${k}`} className={expanded ? "grid gap-1 pb-4" : "hidden"}>
                {t.mega.tabs[k].items.map((item) => (
                  <li key={item.href}>
                    <a href={href(item.href)} onClick={onClose} className="grid min-h-12 content-center rounded-xl px-3 py-2 hover:bg-muted">
                      <span className="font-display font-semibold">{item.label}</span>
                      <span className="text-sm text-muted-foreground">{item.desc}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex items-center justify-between gap-3">
        <LanguageSwitcher />
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center gap-2 rounded-full px-3 text-sm font-display font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
          <GithubIcon className="h-5 w-5" /> GitHub<span className="sr-only">{t.common.newTab}</span>
        </a>
      </div>
      <a href={href("/#generer")} onClick={onClose} className="mt-6 flex h-12 items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-sm font-display font-bold text-primary-foreground">
        {t.nav.cta}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </div>
  );
};

export const Header = () => {
  const { t, page } = useI18n();
  const href = useHref();
  const { theme, toggle } = useTheme();
  const [mega, setMega] = useState(false);
  const [tab, setTab] = useState<Tab>("tool");
  const [mobile, setMobile] = useState(false);
  const { hidden, scrolled } = useHideOnScroll(mega || mobile);
  const closeTimer = useRef<number | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  // Le survol ouvre le menu juste avant le clic : ce clic ne doit pas le refermer.
  const hoverOpenedAt = useRef(0);

  const openMega = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setMega((m) => {
      if (!m) hoverOpenedAt.current = Date.now();
      return true;
    });
  }, []);
  const closeMegaSoon = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMega(false), 200);
  }, []);

  useEffect(() => {
    if (!mega && !mobile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Le bouton « Explorer » est masqué sous 1024 px : rendre le focus au burger.
      (mobile ? burgerRef : triggerRef).current?.focus();
      setMega(false);
      setMobile(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mega, mobile]);

  // Passé à 1024 px (rotation, redimensionnement), le menu mobile est masqué : on le ferme.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && setMobile(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Menu mobile ouvert : la page dessous ne défile plus et sort du parcours au clavier.
  useEffect(() => {
    const behind = [document.getElementById("contenu"), document.querySelector("footer")].filter((el): el is HTMLElement => !!el);
    document.body.style.overflow = mobile ? "hidden" : "";
    behind.forEach((el) => el.toggleAttribute("inert", mobile));
    return () => {
      document.body.style.overflow = "";
      behind.forEach((el) => el.removeAttribute("inert"));
    };
  }, [mobile]);

  const onBlur = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMega(false);
  };

  const close = () => {
    setMega(false);
    setMobile(false);
  };

  return (
    <header
      data-scrolled={scrolled || mega ? "true" : undefined}
      data-hidden={hidden ? "true" : undefined}
      className="site-chrome kz-tone-base fixed z-50 w-full top-[var(--topbanner-h)]"
      onBlur={onBlur}
      onPointerLeave={(e) => e.pointerType === "mouse" && mega && closeMegaSoon()}
      onPointerEnter={(e) => e.pointerType === "mouse" && mega && openMega()}
    >
      <nav className="mx-auto flex h-[var(--header-h)] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6" aria-label={t.nav.label}>
        <a href={href("/")} className="relative z-50 flex items-center gap-2.5" aria-label={t.common.home} aria-current={page === "/" ? "page" : undefined}>
          <Brand />
        </a>

        <div className="hidden items-center gap-1 lg:flex">
          <button
            ref={triggerRef}
            type="button"
            aria-expanded={mega}
            aria-controls="mega-panel"
            onClick={() => setMega((m) => (m && Date.now() - hoverOpenedAt.current < 600 ? true : !m))}
            onPointerEnter={(e) => e.pointerType === "mouse" && openMega()}
            className={`flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-display font-semibold transition-colors duration-150 ${mega ? "bg-muted text-foreground" : "text-foreground hover:text-primary"}`}
          >
            {t.nav.explore}
            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${mega ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {DIRECT.map((k) => {
            const current = page === DIRECT_HREF[k];
            return (
              <a
                key={k}
                href={href(DIRECT_HREF[k])}
                aria-current={current ? "page" : undefined}
                className={`flex h-11 items-center px-3 text-sm font-display font-semibold transition-colors duration-150 ${current ? "text-primary" : "text-foreground hover:text-primary"}`}
              >
                <span className={current ? "border-b-2 border-primary pb-0.5" : "link-grow"}>{t.nav.links[k]}</span>
              </a>
            );
          })}
        </div>

        <div className="relative z-50 flex items-center gap-1">
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="hidden h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground md:flex" aria-label={`${t.nav.github}${t.common.newTab}`}>
            <GithubIcon className="h-5 w-5" />
          </a>
          <button type="button" onClick={toggle} className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground" aria-label={t.nav.darkTheme} aria-pressed={theme === "dark"}>
            {theme === "dark" ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
          </button>
          <a href={href("/#generer")} className="group ml-2 hidden h-11 items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-sm font-display font-bold text-primary-foreground transition-colors duration-150 hover:bg-primary/90 xl:flex">
            {t.nav.cta}
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
          <button
            ref={burgerRef}
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-muted lg:hidden"
            onClick={() => setMobile((v) => !v)}
            aria-label={mobile ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobile}
            aria-controls="mobile-menu-panel"
          >
            {mobile ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {mega && <MegaPanel tab={tab} setTab={setTab} onNavigate={close} />}
      {mobile && <MobileMenu onClose={close} />}
    </header>
  );
};
