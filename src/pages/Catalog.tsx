import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  allFamilies,
  filters,
  findFamily,
  inFilter,
  isFilterKey,
  minPrice,
  priceBands,
  sortFamilies,
  sortOptions,
  useCatalog,
} from "../catalog";
import type { SortKey } from "../catalog";
import { FamilyCard, FamilyDialog } from "../components/Family";
import type { Family } from "../types";

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="select">
      <span className="select__label">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  );
}

export default function Catalog() {
  const version = useCatalog();
  const [params, setParams] = useSearchParams();
  const cat = params.get("cat");
  const price = params.get("precio") ?? "";
  const sort = (sortOptions.some((o) => o.key === params.get("orden")) ? params.get("orden") : "destacados") as SortKey;
  const [open, setOpen] = useState<Family | null>(null);

  // Enlaces del menú: /catalogo?cat=velas&ver=velas-cristal abre la ficha directamente.
  const ver = params.get("ver");
  useEffect(() => {
    const target = ver ? findFamily(ver) : undefined;
    if (target) setOpen(target);
  }, [ver, version]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && value !== "destacados") next.set(key, value);
    else next.delete(key);
    next.delete("ver");
    setParams(next, { replace: true });
  };

  const visible = useMemo(() => {
    let list = isFilterKey(cat) ? inFilter(cat) : allFamilies();
    const band = priceBands.find((b) => b.key === price);
    if (band) list = list.filter((f) => band.test(minPrice(f)));
    return sortFamilies(list, sort);
  }, [cat, price, sort, version]);

  const close = () => {
    setOpen(null);
    if (params.has("ver")) {
      const next = new URLSearchParams(params);
      next.delete("ver");
      setParams(next, { replace: true });
    }
  };

  return (
    <section className="catalog">
      <header className="catalog__head">
        <h1>Catálogo</h1>
        <p>
          Velas, yesos y marmolinas, y accesorios hechos a mano en Itaguí-Medellín. Elige un modelo y cotízalo por
          WhatsApp en un clic.
        </p>
      </header>

      <div className="catalog__filters">
        <span className="catalog__filter-title">Filtrar por</span>
        <div className="catalog__selects">
          <Select label="Categoría" value={isFilterKey(cat) ? cat : ""} onChange={(v) => update("cat", v)}>
            <option value="">Todas</option>
            {filters.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
              </option>
            ))}
          </Select>
          <Select label="Precio" value={price} onChange={(v) => update("precio", v)}>
            <option value="">Todos</option>
            {priceBands.map((b) => (
              <option key={b.key} value={b.key}>
                {b.label}
              </option>
            ))}
          </Select>
          <Select label="Ordenar por" value={sort} onChange={(v) => update("orden", v)}>
            {sortOptions.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </Select>
          <p className="catalog__count" aria-live="polite">
            {visible.length} {visible.length === 1 ? "producto" : "productos"}
          </p>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="catalog__empty">No hay productos con esos filtros. Prueba con otra categoría o rango de precio.</p>
      ) : (
        <ul className="catalog__grid">
          {visible.map((family) => (
            <li key={family.slug}>
              <FamilyCard family={family} onOpen={setOpen} />
            </li>
          ))}
        </ul>
      )}
      <FamilyDialog family={open} onClose={close} />
    </section>
  );
}
