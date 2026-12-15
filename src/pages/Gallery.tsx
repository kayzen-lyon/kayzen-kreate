/**
 * Galerie : fiches mesurées (src/data/gallery.json, produites par
 * scripts/gallery.mjs) et comparaison de deux sites, galerie ou historique.
 */
import { useEffect, useId, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import gallery from "@/data/gallery.json";
import { ColorStrip, Swatch, TypeSpecimen } from "@/components/Snapshot";
import { KzButton, KzSectionHead } from "@/components/kz";
import { useI18n, useHref } from "@/i18n";
import { downloadPalette, readHistory, type Snapshot } from "@/lib/snapshot";
import { PageHead } from "./Pages";

const GALLERY = gallery as unknown as Snapshot[];

export const Gallery = () => {
  const { t } = useI18n();
  const g = t.gallery;
  const href = useHref();
  return (
    <>
      <PageHead eyebrow={g.eyebrow} title={g.title} lede={g.lede} />
      <section className="kz-surface-paper py-[var(--section-y)]">
        <ol className="kz-container grid gap-6">
          {GALLERY.map((s, i) => (
            <li key={s.url}>
              <article className="gal-row grid gap-6 rounded-[20px] border border-border bg-card p-5 sm:p-7 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]" aria-labelledby={`gal-${i}`}>
                <header className="grid content-start gap-3">
                  <h2 id={`gal-${i}`} className="font-kz-display text-[1.75rem] font-semibold leading-tight tracking-[-0.02em]">
                    {s.host}
                  </h2>
                  <p className="font-kz-mono text-kz-label text-kz-muted">
                    <time dateTime={s.measuredAt}>{g.measured(s.measuredAt)}</time>
                  </p>
                  <dl className="grid gap-1 text-sm">
                    <div className="flex gap-2">
                      <dt className="text-kz-muted">{g.display}</dt>
                      <dd className="font-display font-semibold">{s.fonts.display ?? "—"}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="text-kz-muted">{g.body}</dt>
                      <dd className="font-display font-semibold">{s.fonts.body ?? "—"}</dd>
                    </div>
                  </dl>
                  <p className="text-sm text-kz-muted">{g.contrast(s.contrast.pass, s.contrast.total)}</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <KzButton size="sm" href={`${href("/")}?url=${encodeURIComponent(s.url)}#resultat`}>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" /> {g.remeasure}
                      <span className="sr-only"> : {s.host}</span>
                    </KzButton>
                    <KzButton size="sm" variant="ghost" onClick={() => downloadPalette(s)}>
                      <Download className="h-4 w-4" aria-hidden="true" /> {g.png}
                      <span className="sr-only"> : {s.host}</span>
                    </KzButton>
                  </div>
                </header>
                <div className="grid min-w-0 content-start gap-6">
                  <ColorStrip s={s} />
                  <TypeSpecimen s={s} text={t.gen.result.sample} />
                </div>
              </article>
            </li>
          ))}
        </ol>
        <p className="kz-container mt-8 max-w-[70ch] text-sm text-kz-muted">{g.note}</p>
      </section>
      <Compare />
    </>
  );
};

const Compare = () => {
  const { t } = useI18n();
  const c = t.gallery.compare;
  const id = useId();
  const [history, setHistory] = useState<Snapshot[]>([]);
  useEffect(() => {
    const load = () => setHistory(readHistory());
    load();
    window.addEventListener("kz-history", load);
    return () => window.removeEventListener("kz-history", load);
  }, []);
  const all = [...GALLERY.map((s) => ({ key: `g:${s.url}`, s })), ...history.map((s) => ({ key: `h:${s.url}`, s }))];
  const [a, setA] = useState(all[0]?.key ?? "");
  const [b, setB] = useState(all[1]?.key ?? "");
  const A = all.find((x) => x.key === a)?.s;
  const B = all.find((x) => x.key === b)?.s;
  const roles = [...new Set([...Object.keys(A?.colors ?? {}), ...Object.keys(B?.colors ?? {})])];

  // Fonction de rendu, pas un composant : le focus reste sur la liste après un choix.
  const select = (value: string, onChange: (v: string) => void, label: string, n: string) => (
    <div className="grid gap-2">
      <label htmlFor={`${id}-${n}`} className="font-kz-mono text-kz-label text-kz-muted">
        {label}
      </label>
      <select id={`${id}-${n}`} value={value} onChange={(e) => onChange(e.target.value)} className="gal-select">
        <optgroup label={c.groupGallery}>
          {GALLERY.map((s) => (
            <option key={s.url} value={`g:${s.url}`}>
              {s.host}
            </option>
          ))}
        </optgroup>
        {history.length > 0 && (
          <optgroup label={c.groupHistory}>
            {history.map((s) => (
              <option key={s.url} value={`h:${s.url}`}>
                {s.host} · {s.measuredAt}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );

  const cell = (s: Snapshot | undefined, role: string) => {
    const hex = s?.colors[role];
    return hex ? (
      <span className="inline-flex items-center gap-2">
        <Swatch hex={hex} className="h-5 w-5 rounded-md" />
        <span className="font-kz-mono">{hex}</span>
      </span>
    ) : (
      <span className="text-kz-muted">{c.missing}</span>
    );
  };

  return (
    <section id="comparer" className="kz-surface-base scroll-mt-[calc(var(--topbanner-h)+var(--header-h))] py-[var(--section-y)]" aria-labelledby="cmp-title">
      <div className="kz-container grid gap-10">
        <KzSectionHead id="cmp-title" eyebrow={t.gallery.eyebrow} title={c.title} lede={c.lede} />
        <div className="grid gap-4 sm:grid-cols-2">
          {select(a, setA, c.a, "a")}
          {select(b, setB, c.b, "b")}
        </div>
        {A && B && (
          <div className="overflow-x-auto rounded-[20px] border border-border bg-card" role="region" aria-label={c.caption} tabIndex={0}>
            <table className="w-full min-w-[36rem] text-sm">
              <caption className="sr-only">{c.caption}</caption>
              <thead>
                <tr className="text-left">
                  <th scope="col" className="px-5 py-4 font-kz-mono text-kz-label font-normal text-kz-muted">
                    {c.role}
                  </th>
                  <th scope="col" className="px-5 py-4 font-display text-base font-semibold">
                    {A.host}
                  </th>
                  <th scope="col" className="px-5 py-4 font-display text-base font-semibold">
                    {B.host}
                  </th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role} className="border-t border-border">
                    <th scope="row" className="px-5 py-3 text-left font-normal">
                      {role}
                    </th>
                    <td className="px-5 py-3">{cell(A, role)}</td>
                    <td className="px-5 py-3">{cell(B, role)}</td>
                  </tr>
                ))}
                <tr className="border-t border-border">
                  <th scope="row" className="px-5 py-3 text-left font-normal">
                    {t.gallery.display}
                  </th>
                  <td className="px-5 py-3">{A.fonts.display ?? c.missing}</td>
                  <td className="px-5 py-3">{B.fonts.display ?? c.missing}</td>
                </tr>
                <tr className="border-t border-border">
                  <th scope="row" className="px-5 py-3 text-left font-normal">
                    {t.gallery.body}
                  </th>
                  <td className="px-5 py-3">{A.fonts.body ?? c.missing}</td>
                  <td className="px-5 py-3">{B.fonts.body ?? c.missing}</td>
                </tr>
                <tr className="border-t border-border">
                  <th scope="row" className="px-5 py-3 text-left font-normal">
                    {c.radius}
                  </th>
                  <td className="px-5 py-3 font-kz-mono">{Object.values(A.rounded).join(" · ") || c.missing}</td>
                  <td className="px-5 py-3 font-kz-mono">{Object.values(B.rounded).join(" · ") || c.missing}</td>
                </tr>
                <tr className="border-t border-border">
                  <th scope="row" className="px-5 py-3 text-left font-normal">
                    {t.gen.result.contrast}
                  </th>
                  <td className="px-5 py-3">{t.gallery.contrast(A.contrast.pass, A.contrast.total)}</td>
                  <td className="px-5 py-3">{t.gallery.contrast(B.contrast.pass, B.contrast.total)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
