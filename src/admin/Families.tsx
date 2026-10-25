import { useState } from "react";
import { admin } from "../api";
import type { AdminFamily, AdminProduct, Section } from "../api";
import { Drawer, Empty, Switch, Thumb, useAdmin, useLoad } from "./ui";

const SECTIONS: { key: Section; label: string }[] = [
  { key: "velas", label: "Velas" },
  { key: "yesos", label: "Yesos y marmolinas" },
  { key: "accesorios", label: "Accesorios" },
];

function FamilyEditor({
  family,
  products,
  onClose,
  onSaved,
}: {
  family: AdminFamily | null;
  products: AdminProduct[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { token, call, notify, confirm, go } = useAdmin();
  const isNew = family === null;
  const baseline = {
    name: family?.name ?? "",
    section: family?.section ?? ("velas" as Section),
    religious: family?.religious ?? false,
    kids: family?.kids ?? false,
    gift: family?.gift ?? false,
    description: family?.description ?? "",
    cover: family?.cover ?? null,
    active: family?.active ?? true,
  };
  const [form, setForm] = useState(baseline);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);
  const members = products.filter((p) => p.family === family?.slug);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function close() {
    if (dirty && !(await confirm({ title: "Hay cambios sin guardar", body: "Si cierras ahora se pierden.", confirmLabel: "Descartar", danger: true }))) return;
    onClose();
  }

  async function save() {
    if (form.name.trim().length < 2) {
      setError("Escribe el nombre de la colección (mínimo 2 letras).");
      return;
    }
    setError("");
    setSaving(true);
    const result = await call(() =>
      isNew
        ? admin.createFamily(token, { name: form.name, section: form.section, religious: form.religious, kids: form.kids, gift: form.gift, description: form.description })
        : admin.patchFamily(token, family!.slug, { ...form, cover: form.cover ?? undefined }),
    );
    setSaving(false);
    if (result) {
      notify("ok", isNew ? `Familia «${result.name}» creada. Agrégale productos para que aparezca en la tienda.` : "Familia actualizada");
      onSaved();
      onClose();
    }
  }

  async function remove() {
    const ok = await confirm({
      title: `Eliminar la colección «${family!.name}»`,
      body: <p>La colección está vacía, así que no se pierde ningún producto. No se puede deshacer.</p>,
      confirmLabel: "Eliminar familia",
      danger: true,
    });
    if (!ok) return;
    if (await call(() => admin.deleteFamily(token, family!.slug))) {
      notify("ok", "Familia eliminada");
      onSaved();
      onClose();
    }
  }

  return (
    <Drawer
      title={isNew ? "Nueva familia" : family!.name}
      subtitle="Una colección agrupa productos parecidos en una sola ficha de la tienda."
      onClose={close}
      footer={
        <>
          <span className={`adm-dirty${dirty ? " is-on" : ""}`}>{dirty ? "Cambios sin guardar" : ""}</span>
          <button type="button" className="adm-btn" onClick={close}>Cancelar</button>
          <button type="button" className="adm-btn is-primary" onClick={save} disabled={saving || (!isNew && !dirty)}>
            {saving ? "Guardando…" : isNew ? "Crear familia" : "Guardar cambios"}
          </button>
        </>
      }
    >
      <section className="adm-section">
        <label className="adm-field">
          <span>Nombre de la ficha *</span>
          <input value={form.name} onChange={(event) => set("name", event.target.value)} className={error ? "has-error" : undefined} maxLength={80} />
          {error && <em className="adm-error">{error}</em>}
        </label>
        <label className="adm-field">
          <span>Sección</span>
          <select value={form.section} onChange={(event) => set("section", event.target.value as Section)}>
            {SECTIONS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
        <fieldset className="adm-fieldset">
          <legend>También aparece en estas categorías</legend>
          <label className="adm-check"><input type="checkbox" checked={form.religious} onChange={(event) => set("religious", event.target.checked)} /> Religioso</label>
          <label className="adm-check"><input type="checkbox" checked={form.kids} onChange={(event) => set("kids", event.target.checked)} /> Para los pequeños</label>
          <label className="adm-check"><input type="checkbox" checked={form.gift} onChange={(event) => set("gift", event.target.checked)} /> Regalos y sets</label>
        </fieldset>
        <label className="adm-field">
          <span>Descripción para el cliente (opcional)</span>
          <textarea value={form.description} onChange={(event) => set("description", event.target.value)} rows={4} maxLength={600} placeholder="Una o dos frases: materiales, tamaños, para qué ocasión…" />
          <em className="adm-help">{form.description.length}/600 · Se muestra dentro de la ficha, bajo el nombre.</em>
        </label>
      </section>

      {!isNew && (
        <section className="adm-section">
          <h3>Portada</h3>
          <p className="adm-help">La foto que representa a la colección en el catálogo y en el menú.</p>
          {members.length === 0 ? (
            <p className="adm-callout">Esta colección no tiene productos. Agrégale uno para elegir portada.</p>
          ) : (
            <div className="adm-covers">
              {members.map((p) => (
                <button key={p.id} type="button" className={form.cover === p.id ? "is-active" : undefined} onClick={() => set("cover", p.id)} title={p.variant_label || p.name}>
                  <Thumb src={p.image} size={72} />
                  <small>{p.variant_label || p.name}</small>
                </button>
              ))}
            </div>
          )}
          <div className="adm-toggle">
            <Switch checked={form.active} onChange={(value) => set("active", value)} label="Mostrar la colección en la tienda" />
            <div>
              <strong>{form.active ? "Visible en la tienda" : "Oculta de la tienda"}</strong>
              <p className="adm-help">Oculta, toda la colección desaparece del catálogo sin borrar sus productos.</p>
            </div>
          </div>
          <div className="adm-row">
            <button type="button" className="adm-btn" onClick={() => go("productos", { familia: family!.slug })}>
              Ver sus {members.length} productos
            </button>
            {members.length === 0 && (
              <button type="button" className="adm-btn is-danger-outline" onClick={remove}>Eliminar colección…</button>
            )}
          </div>
          {members.length > 0 && <p className="adm-help">Para eliminar una colección primero vacíala: muévela o elimina sus productos.</p>}
        </section>
      )}
    </Drawer>
  );
}

export default function Families() {
  const { token, call, notify, go } = useAdmin();
  const families = useLoad(() => call(() => admin.families(token)), []);
  const products = useLoad(() => call(() => admin.products(token)), []);
  const [editing, setEditing] = useState<AdminFamily | "new" | null>(null);
  const [moving, setMoving] = useState(false);

  const list = families.data ?? [];
  const prods = products.data ?? [];
  const cover = (f: AdminFamily) => prods.find((p) => p.id === f.cover)?.image ?? prods.find((p) => p.family === f.slug)?.image ?? "";

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    families.setData(next.map((f, i) => ({ ...f, order: i })));
    setMoving(true);
    const ok = await call(() => admin.reorderFamilies(token, next.map((f) => f.slug)));
    setMoving(false);
    if (!ok) families.reload();
    else notify("ok", "Orden actualizado: así aparecen en el catálogo");
  }

  async function toggle(f: AdminFamily, key: "active") {
    const updated = await call(() => admin.patchFamily(token, f.slug, { [key]: !f[key] }));
    if (updated) families.setData((l) => l?.map((x) => (x.slug === f.slug ? { ...x, ...updated } : x)));
  }

  return (
    <section>
      <header className="adm-pagehead">
        <div>
          <h1>Colecciones</h1>
          <p className="adm-help">Una colección reúne productos parecidos (modelos o tamaños) en una sola tarjeta de la tienda. El cliente la abre y elige el modelo que quiere.</p>
        </div>
        <button type="button" className="adm-btn is-primary" onClick={() => setEditing("new")}>+ Nueva colección</button>
      </header>

      <p className="adm-callout adm-colhint">
        <b>Ejemplo:</b> la colección «Alas en yeso» reúne los productos <i>Alas</i>, <i>Alas grandes</i> y <i>Mini alitas</i>. En la tienda se ve una sola tarjeta, «Alas en yeso», con tres modelos.
      </p>

      {families.loading && !families.data ? (
        <p className="adm-help">Cargando…</p>
      ) : list.length === 0 ? (
        <Empty title="Todavía no hay colecciones">Crea la primera con «Nueva colección».</Empty>
      ) : (
        <>
          <p className="adm-help">{list.length} colecciones · Usa las flechas para cambiar el orden en que aparecen en la tienda.</p>
          <ol className="adm-collections">
            {list.map((f, index) => {
              const items = prods.filter((p) => p.family === f.slug);
              const count = f.product_count ?? items.length;
              const hidden = !f.active || count === 0;
              return (
                <li key={f.slug} className={`adm-collection${hidden ? " is-muted" : ""}`}>
                  <button type="button" className="adm-collection__cover" onClick={() => setEditing(f)} aria-label={`Editar ${f.name}`}>
                    {cover(f) ? <img src={cover(f)} alt="" loading="lazy" /> : <span>Sin portada</span>}
                    <em>{SECTIONS.find((s) => s.key === f.section)?.label}</em>
                  </button>
                  <div className="adm-collection__body">
                    <b>{f.name}</b>
                    <small>
                      {count} producto{count === 1 ? "" : "s"}
                      {f.religious && " · Religioso"}
                      {f.kids && " · Pequeños"}
                      {f.gift && " · Regalos"}
                    </small>
                    {items.length > 0 && (
                      <span className="adm-collection__strip" aria-hidden>
                        {items.slice(0, 5).map((p) => (
                          <Thumb key={p.id} src={p.image} size={30} />
                        ))}
                        {items.length > 5 && <i>+{items.length - 5}</i>}
                      </span>
                    )}
                    {count === 0 && <small className="adm-warn">Sin productos: no se muestra en la tienda</small>}
                    {!f.active && <small className="adm-warn">Oculta de la tienda</small>}
                  </div>
                  <div className="adm-collection__foot">
                    <span className="adm-arrows">
                      <button type="button" onClick={() => move(index, -1)} disabled={moving || index === 0} aria-label={`Mover ${f.name} antes`}>←</button>
                      <button type="button" onClick={() => move(index, 1)} disabled={moving || index === list.length - 1} aria-label={`Mover ${f.name} después`}>→</button>
                    </span>
                    <Switch checked={f.active} onChange={() => toggle(f, "active")} label={`Mostrar ${f.name} en la tienda`} />
                    <button type="button" className="adm-link" onClick={() => go("productos", { familia: f.slug })}>Ver productos</button>
                    <button type="button" className="adm-btn is-small" onClick={() => setEditing(f)}>Editar</button>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {editing !== null && (
        <FamilyEditor
          key={editing === "new" ? "new" : editing.slug}
          family={editing === "new" ? null : editing}
          products={prods}
          onClose={() => setEditing(null)}
          onSaved={() => {
            families.reload();
            products.reload();
          }}
        />
      )}
    </section>
  );
}
