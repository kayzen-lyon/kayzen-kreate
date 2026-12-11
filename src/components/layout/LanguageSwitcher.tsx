/**
 * Sélecteur de langue, repris de kayzen-lyon.com : un bouton drapeau qui ouvre
 * une liste de liens vers la même page dans les autres langues. Chaque langue
 * a sa propre adresse (prérendue et indexable) : changer de langue est une
 * simple navigation, rien n'est enregistré sur l'appareil.
 */
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useI18n } from "@/i18n";
import { LEGAL_PAGES, LOCALES, pathFor } from "@/i18n/locales";

const Flag = ({ code }: { code: string }) => <img src={`/flags/${code}.svg`} alt="" width={22} height={16} className="h-4 w-[22px] shrink-0 rounded-[2px] object-cover shadow-[0_0_0_1px_hsl(var(--border))]" loading="lazy" decoding="async" />;

export const LanguageSwitcher = ({ compact = false }: { compact?: boolean }) => {
  const { locale, page, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLAnchorElement>('[aria-current="true"]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const items = [...(listRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [])];
      const i = items.indexOf(document.activeElement as HTMLAnchorElement);
      const next = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[next]?.focus();
    };
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="lang-menu"
        aria-label={`${locale.code.toUpperCase()} · ${t.language.trigger(locale.endonym)}`}
        className="flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-display font-semibold text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
      >
        <Flag code={locale.flag} />
        {!compact && <span className="uppercase">{locale.code}</span>}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <ul
          ref={listRef}
          id="lang-menu"
          aria-label={t.language.menu}
          className="css-scale-in absolute right-0 top-full z-[70] mt-2 w-52 rounded-2xl border border-border bg-card p-1.5 shadow-e4"
        >
          {LOCALES.map((l) => {
            const current = l.code === locale.code;
            return (
              <li key={l.code}>
                <a
                  href={pathFor(l, LEGAL_PAGES.includes(page) && l.code !== "fr" ? "/" : page)}
                  hrefLang={l.hreflang}
                  lang={l.hreflang}
                  aria-current={current ? "true" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${current ? "bg-muted font-semibold text-foreground" : "text-foreground hover:bg-muted"}`}
                >
                  <Flag code={l.flag} />
                  <span className="flex-1">{l.endonym}</span>
                  {current && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
