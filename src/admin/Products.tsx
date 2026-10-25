import { useMemo, useState } from "react";
import { admin } from "../api";
import type { AdminFamily, AdminProduct } from "../api";
import { formatCOP } from "../catalog";
import { ProductEditor } from "./ProductEditor";
import { Empty, StockPill, Thumb, useAdmin, useDebounced, useLoad } from "./ui";

type StatusFilter = "all" | "visible" | "hidden" | "out" | "low" | "untracked";
type Sort = "family" | "name" | "stock" | "price" | "recent";

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "visible", label: "Visibles" },
  { key: "hidden", label: "Ocultos" },
  { key: "out", label: "Agotados" },
  { key: "low", label: "Pocas unidades" },
  { key: "untracked", label: "Sin control" },
];

const matches = (p: AdminProduct, status: StatusFilter) => {
  switch (status) {
    case "visible":
      return p.active;
    case "hidden":
      return !p.active;
    case "out":
    case "low":
    case "untracked":
      return p.stock_status === status;
    default:
      return true;
  }
};

function downloadCsv(rows: AdminProduct[], families: AdminFamily[]) {
  const familyName = (slug: string | null) => families.find((f) => f.slug === slug)?.name ?? "";
  const status: Record<string, string> = { untracked: "Sin control", ok: "En stock", low: "Pocas unidades", out: "Agotado" };
  const head = ["Código", "Producto", "Modelo", "Colección", "Precio", "Existencias", "Estado", "Visible", "Código interno"];
  const lines = rows.map((p) =>
    [p.id, p.name, p.variant_label, familyName(p.family), p.price, p.stock ?? "", status[p.stock_status], p.active ? "sí" : "no", p.sku]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(","),
  );
  const blob = new Blob(["﻿" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `inventario-juvati-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export default function Products({ initial }: { initial: { status?: string; family?: string; q?: string; nuevo?: string } }) {
  const { token, call, notify, confirm, refreshSummary } = useAdmin();
  const products = useLoad(() => call(() => admin.products(token)), []);
  const families = useLoad(() => call(() => admin.families(token)), []);

  const [query, setQuery] = useState(initial.q ?? "");
  const [family, setFamily] = useState(initial.family ?? "");
  const [status, setStatus] = useState<StatusFilter>((STATUS_FILTERS.find((f) => f.key === initial.status)?.key as StatusFilter) ?? "all");
  const [sort, setSort] = useState<Sort>("family");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(initial.nuevo ? "new" : null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const q = useDebounced(query, 200);

  const list = products.data ?? [];
  const famList = families.data ?? [];
  const familyName = (slug: string | null) => famList.find((f) => f.slug === slug)?.name ?? slug ?? "—";

  const counts = useMemo(() => Object.fromEntries(STATUS_FILTERS.map((f) => [f.key, list.filter((p) => matches(p, f.key)).length])) as Record<StatusFilter, number>, [list]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = list.filter(
      (p) =>
        matches(p, status) &&
        (!family || p.family === family) &&
        (!needle || `${p.name} ${p.variant_label} ${p.sku} ${p.id}`.toLowerCase().includes(needle)),
    );
    const byName = (a: AdminProduct, b: AdminProduct) => a.name.localeCompare(b.name, "es");
    if (sort === "name") filtered.sort(byName);
    if (sort === "price") filtered.sort((a, b) => b.price - a.price);
    if (sort === "stock") filtered.sort((a, b) => (a.stock ?? Infinity) - (b.stock ?? Infinity) || byName(a, b));
    if (sort === "recent") filtered.sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));
    return filtered;
  }, [list, q, family, status, sort]);

  const replace = (updated: AdminProduct) => products.setData((current) => (current ? current.map((p) => (p.id === updated.id ? updated : p)) : current));

  async function quickStock(p: AdminProduct, delta: number) {
    setBusyId(p.id);
    const updated = await call(() => admin.stock(token, p.id, { delta, reason: "Ajuste rápido", kind: delta > 0 ? "entrada" : "salida" }));
    setBusyId(null);
    if (updated) {
      replace(updated);
      refreshSummary();
    }
  }

  async function toggleActive(p: AdminProduct) {
    const updated = await call(() => admin.patchProduct(token, p.id, { active: !p.active }));
    if (updated) {
      replace(updated);
      notify("ok", updated.active ? `«${p.name}» ahora se ve en la tienda` : `«${p.name}» se ocultó de la tienda`);
      refreshSummary();
    }
  }

  const allShownSelected = rows.length > 0 && rows.every((p) => selected.has(p.id));
  const toggleAll = () => setSelected(allShownSelected ? new Set() : new Set(rows.map((p) => p.id)));
  const toggleOne = (id: number) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  async function bulk(action: "hide" | "show" | "delete") {
    const ids = [...selected];
    if (action === "delete") {
      const ok = await confirm({
        title: `Eliminar ${ids.length} producto${ids.length === 1 ? "" : "s"}`,
        body: <p>Se borran para siempre del catálogo y del inventario. Los pedidos ya hechos conservan sus datos. Esta acción no se puede deshacer.</p>,
        confirmLabel: "Eliminar para siempre",
        danger: true,
        typeToConfirm: "ELIMINAR",
      });
      if (!ok) return;
    }
    const result = await call(() => admin.bulkProducts(token, ids, action));
    if (result) {
      notify("ok", action === "delete" ? `${result.affected} eliminados` : action === "hide" ? `${result.affected} ocultados de la tienda` : `${result.affected} publicados en la tienda`);
      setSelected(new Set());
      products.reload();
      families.reload();
      refreshSummary();
    }
  }

  const filtersActive = status !== "all" || family !== "" || query !== "";

  return (
    <section>
      <header className="adm-pagehead">
        <div>
          <h1>Productos</h1>
          <p className="adm-help">Todo lo que vendes: qué se ve en la tienda y cuántas unidades hay.</p>
        </div>
        <div className="adm-row">
          <button type="button" className="adm-btn" onClick={() => downloadCsv(rows, famList)} disabled={rows.length === 0}>
            Descargar inventario (CSV)
          </button>
          <button type="button" className="adm-btn is-primary" onClick={() => setEditing("new")}>
            + Nuevo producto
          </button>
        </div>
      </header>

      <div className="adm-chips" role="tablist" aria-label="Estado">
        {STATUS_FILTERS.map((f) => (
          <button key={f.key} type="button" role="tab" aria-selected={status === f.key} className={status === f.key ? "is-active" : undefined} onClick={() => setStatus(f.key)}>
            {f.label} <b>{products.data ? counts[f.key] : "…"}</b>
          </button>
        ))}
      </div>

      <div className="adm-toolbar">
        <input type="search" placeholder="Buscar por nombre, modelo o código" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Buscar producto" />
        <select value={family} onChange={(event) => setFamily(event.target.value)} aria-label="Colección">
          <option value="">Todas las colecciones</option>
          {famList.map((f) => (
            <option key={f.slug} value={f.slug}>
              {f.name}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label="Ordenar">
          <option value="family">Orden de la tienda</option>
          <option value="name">Nombre A–Z</option>
          <option value="stock">Menos existencias primero</option>
          <option value="price">Precio más alto</option>
          <option value="recent">Editados recientemente</option>
        </select>
        {filtersActive && (
          <button type="button" className="adm-link" onClick={() => { setQuery(""); setFamily(""); setStatus("all"); }}>
            Quitar filtros
          </button>
        )}
        <span className="adm-count">{rows.length} de {list.length}</span>
      </div>

      {selected.size > 0 && (
        <div className="adm-bulk" role="region" aria-label="Acciones sobre la selección">
          <strong>{selected.size} seleccionado{selected.size === 1 ? "" : "s"}</strong>
          <button type="button" className="adm-btn is-small" onClick={() => bulk("show")}>Publicar en la tienda</button>
          <button type="button" className="adm-btn is-small" onClick={() => bulk("hide")}>Ocultar de la tienda</button>
          <button type="button" className="adm-btn is-small is-danger-outline" onClick={() => bulk("delete")}>Eliminar…</button>
          <button type="button" className="adm-link" onClick={() => setSelected(new Set())}>Deseleccionar</button>
        </div>
      )}

      {products.loading && !products.data ? (
        <p className="adm-help">Cargando productos…</p>
      ) : rows.length === 0 ? (
        <Empty title={list.length === 0 ? "Todavía no hay productos" : "Ningún producto coincide"}>
          {list.length === 0 ? "Agrega el primero con «Nuevo producto»." : "Prueba con otra búsqueda o quita los filtros."}
        </Empty>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th className="adm-col-check">
                  <input type="checkbox" checked={allShownSelected} onChange={toggleAll} aria-label="Seleccionar todos los que se ven" />
                </th>
                <th>Producto</th>
                <th>Colección</th>
                <th className="is-num">Precio</th>
                <th>Existencias</th>
                <th>En la tienda</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className={`${p.active ? "" : "is-hidden"}${selected.has(p.id) ? " is-selected" : ""}`}>
                  <td className="adm-col-check">
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleOne(p.id)} aria-label={`Seleccionar ${p.name}`} />
                  </td>
                  <td className="adm-col-prod">
                    <button type="button" className="adm-prod" onClick={() => setEditing(p)}>
                      <Thumb src={p.image} size={52} />
                      <span>
                        <b>{p.name}</b>
                        <small>{p.variant_label || "Sin modelo"}</small>
                      </span>
                    </button>
                  </td>
                  <td data-label="Colección">{familyName(p.family)}</td>
                  <td className="is-num" data-label="Precio">{formatCOP(p.price)}</td>
                  <td data-label="Existencias">
                    <div className="adm-stockcell">
                      <StockPill status={p.stock_status} stock={null} />
                      {p.stock !== null ? (
                        <span className="adm-stepper" role="group" aria-label={`Existencias de ${p.name}`}>
                          <button type="button" onClick={() => quickStock(p, -1)} disabled={busyId === p.id || p.stock <= 0} aria-label="Restar una unidad">−</button>
                          <output>{p.stock}</output>
                          <button type="button" onClick={() => quickStock(p, 1)} disabled={busyId === p.id} aria-label="Sumar una unidad">+</button>
                        </span>
                      ) : (
                        <button type="button" className="adm-link" onClick={() => setEditing(p)}>Controlar</button>
                      )}
                    </div>
                  </td>
                  <td data-label="En la tienda">
                    <button type="button" className={`adm-visibility${p.active ? " is-on" : ""}`} onClick={() => toggleActive(p)} aria-pressed={p.active} title={p.active ? "Clic para ocultarlo" : "Clic para publicarlo"}>
                      {p.active ? "Visible" : "Oculto"}
                    </button>
                  </td>
                  <td className="adm-col-edit">
                    <button type="button" className="adm-btn is-small" onClick={() => setEditing(p)}>Editar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing !== null && (
        <ProductEditor
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? null : editing}
          families={famList}
          initialFamily={family}
          onClose={() => setEditing(null)}
          onChanged={(change) => {
            if (change?.reloadFamilies) families.reload();
            if (change?.removed !== undefined) setSelected((s) => { const n = new Set(s); n.delete(change.removed!); return n; });
            // Si el producto ya está en la lista se actualiza esa fila; si es nuevo (alta o copia) se recarga la lista.
            const known = change?.product && list.some((p) => p.id === change.product!.id);
            if (change?.product && known) replace(change.product);
            else products.reload();
          }}
        />
      )}
    </section>
  );
}
