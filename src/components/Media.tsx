import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { coverOf, filters, findFamily, useCatalog } from "../catalog";
import { videos } from "../media";
import type { Family } from "../types";
import { FamilyCard } from "./Family";

/** Carril horizontal con paginador "1 ── 3" y flechas, como los de Earl of East. */
function Rail({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [page, setPage] = useState({ current: 1, total: 1 });

  // Una página es lo que cabe en pantalla más el hueco entre fichas.
  const step = (el: HTMLElement) => el.clientWidth + (parseFloat(getComputedStyle(el).columnGap) || 0);

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const size = step(el);
    const total = Math.max(1, 1 + Math.ceil((el.scrollWidth - el.clientWidth - 2) / size));
    const current = Math.min(total, Math.round(el.scrollLeft / size) + 1);
    setPage({ current, total });
  }, []);

  useEffect(() => {
    measure();
    const el = track.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  const go = (direction: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: direction * step(el), behavior: "smooth" });
  };

  return (
    <section className={`rail ${className ?? ""}`}>
      <header className="rail__head">
        <h2>{title}</h2>
        {page.total > 1 && (
          <div className="rail__pager">
            <button type="button" onClick={() => go(-1)} disabled={page.current === 1} aria-label="Anterior">
              <svg viewBox="0 0 6 10" width="7" height="12" aria-hidden="true">
                <path d="M5 1 1 5l4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
            <span className="rail__count" aria-live="polite">
              {page.current}
              <i className="rail__line" />
              {page.total}
            </span>
            <button type="button" onClick={() => go(1)} disabled={page.current === page.total} aria-label="Siguiente">
              <svg viewBox="0 0 6 10" width="7" height="12" aria-hidden="true">
                <path d="m1 1 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
          </div>
        )}
      </header>
      <ul className="rail__track" ref={track} onScroll={measure}>
        {children}
      </ul>
    </section>
  );
}

export function FamilyRail({
  title,
  slugs,
  onOpen,
}: {
  title: string;
  slugs: string[];
  onOpen: (family: Family) => void;
}) {
  useCatalog();
  const shown = slugs.flatMap((slug) => findFamily(slug) ?? []);
  if (shown.length === 0) return null;
  return (
    <Rail title={title}>
      {shown.map((family) => (
        <li key={family.slug}>
          <FamilyCard family={family} onOpen={onOpen} />
        </li>
      ))}
    </Rail>
  );
}

/** Entradas por categoría: foto apaisada con el nombre debajo (referencia: "Shop by product"). */
export function CategoryTiles() {
  useCatalog();
  const shown = filters.flatMap((filter) => {
    const family = findFamily(filter.cover);
    return family ? [{ filter, family }] : [];
  });
  return (
    <Rail title="Compra por categoría" className="rail--tiles">
      {shown.map(({ filter, family }) => (
        <li key={filter.key}>
          <Link className="tile-link" to={`/catalogo?cat=${filter.key}`}>
            <span className="tile-link__image">
              <img src={coverOf(family)} alt="" loading="lazy" />
            </span>
            <span className="tile-link__label">{filter.label}</span>
          </Link>
        </li>
      ))}
    </Rail>
  );
}

/** Banda de video a todo el ancho con un único enlace subrayado (referencia: "Home for now"). */
export function VideoBand() {
  const video = videos.band;
  return (
    <section className="band">
      <video
        className="band__video"
        src={video.src}
        poster={video.poster}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      />
      <Link className="band__link" to="/mayoristas">
        Hecho a mano para tu tienda
      </Link>
    </section>
  );
}
