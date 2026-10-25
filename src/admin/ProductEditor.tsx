import { useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";
import { admin } from "../api";
import type { AdminFamily, AdminProduct, MovementKind, ProductChanges, Section } from "../api";
import { formatCOP, sectionLabel } from "../catalog";
import { DrivePicker } from "./DrivePicker";
import { Drawer, StockPill, Switch, dateTime, useAdmin, useLoad } from "./ui";

// ------------------------------------------------------------------ imagen

function ImageField({ value, onChange, error }: { value: string; onChange: (url: string) => void; error?: string }) {
  const { token, call, notify, go } = useAdmin();
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [broken, setBroken] = useState(false);
  const [storage, setStorage] = useState<"drive" | "local" | null>(null);
  const [needsDrive, setNeedsDrive] = useState(false);
  const [picking, setPicking] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setBroken(false), [value]);

  async function upload(file: File) {
    setUploading(true);
    setNeedsDrive(false);
    const result = await call(async () => {
      try {
        return await admin.uploadImage(token, file);
      } catch (failure) {
        if (failure instanceof Error && /no está conectado/i.test(failure.message)) setNeedsDrive(true);
        throw failure;
      }
    });
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    if (result) {
      onChange(result.url);
      setStorage(result.storage);
      notify("ok", result.storage === "drive" ? "Imagen subida a Google Drive" : "Imagen guardada en tu computador (modo local)");
    }
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void upload(file);
  };

  return (
    <div className="adm-imagefield">
      <div
        className={`adm-imagefield__preview${dragging ? " is-drag" : ""}${error ? " has-error" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {value && !broken ? (
          <img src={value} alt="Vista previa de la imagen del producto" onError={() => setBroken(true)} />
        ) : (
          <span>{broken ? "No se pudo cargar esta imagen" : "Arrastra una foto aquí"}</span>
        )}
        {uploading && <div className="adm-imagefield__busy">Subiendo…</div>}
      </div>

      <div className="adm-imagefield__controls">
        <div className="adm-row">
          <button type="button" className="adm-btn" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {value ? "Cambiar foto" : "Subir foto"}
          </button>
          <button type="button" className="adm-btn" onClick={() => setPicking(true)} disabled={uploading}>
            Elegir de mi Drive
          </button>
          {value && (
            <button type="button" className="adm-btn is-quiet" onClick={() => onChange("")}>
              Quitar imagen
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => event.target.files?.[0] && upload(event.target.files[0])} />
        </div>
        <p className="adm-help">JPG, PNG o WebP de hasta 8 MB. Mejor vertical (4:5): así se ve en la tienda.</p>
        <label className="adm-field">
          <span>O pega el enlace de una imagen</span>
          <input value={value} onChange={(event) => onChange(event.target.value.trim())} placeholder="https://…" inputMode="url" />
        </label>
        {error && <p className="adm-error">{error}</p>}
        {broken && value && <p className="adm-error">Ese enlace no devuelve una imagen. Revisa que sea público y termine en una imagen.</p>}
        {storage === "local" && <p className="adm-help">Esta imagen quedó guardada solo en tu computador. En la nube las fotos van a Google Drive.</p>}
        {needsDrive && (
          <p className="adm-callout">
            Google Drive no está conectado.{" "}
            <button type="button" className="adm-link" onClick={() => go("imagenes")}>
              Conectarlo ahora
            </button>
          </p>
        )}
      </div>
      {picking && (
        <DrivePicker
          kind="image"
          onClose={() => setPicking(false)}
          onPick={(file) => {
            onChange(file.url);
            setStorage("drive");
            setPicking(false);
            notify("ok", "Imagen elegida desde Drive");
          }}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------------ fotos adicionales

const MAX_GALLERY = 8;

function GalleryField({ images, onChange, main }: { images: string[]; onChange: (urls: string[]) => void; main: string }) {
  const { token, call, notify } = useAdmin();
  const [picking, setPicking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const room = MAX_GALLERY - images.length;

  const add = (urls: string[]) => {
    const next = [...images];
    for (const url of urls) if (url && url !== main && !next.includes(url) && next.length < MAX_GALLERY) next.push(url);
    onChange(next);
  };
  const move = (index: number, by: number) => {
    const next = [...images];
    const target = index + by;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    const urls: string[] = [];
    for (const file of Array.from(files).slice(0, room)) {
      const result = await call(() => admin.uploadImage(token, file));
      if (result) urls.push(result.url);
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    if (urls.length) {
      add(urls);
      notify("ok", urls.length === 1 ? "Foto agregada" : `${urls.length} fotos agregadas`);
    }
  }

  return (
    <div className="adm-gallery">
      <span className="adm-gallery__title">Más fotos <small>({images.length}/{MAX_GALLERY})</small></span>
      {images.length > 0 && (
        <ul className="adm-gallery__list">
          {images.map((url, index) => (
            <li key={url}>
              <img src={url} alt={`Foto adicional ${index + 1}`} loading="lazy" />
              <div>
                <button type="button" aria-label="Mover a la izquierda" disabled={index === 0} onClick={() => move(index, -1)}>←</button>
                <button type="button" aria-label="Mover a la derecha" disabled={index === images.length - 1} onClick={() => move(index, 1)}>→</button>
                <button type="button" aria-label="Quitar foto" onClick={() => onChange(images.filter((u) => u !== url))}>✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="adm-row">
        <button type="button" className="adm-btn" disabled={room <= 0 || uploading} onClick={() => setPicking(true)}>
          Añadir desde mi Drive
        </button>
        <button type="button" className="adm-btn" disabled={room <= 0 || uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? "Subiendo…" : "Subir fotos"}
        </button>
        <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => upload(event.target.files)} />
      </div>
      <p className="adm-help">La foto principal es la de arriba; estas salen después en la ficha de la tienda, en este orden.</p>
      {picking && (
        <DrivePicker
          kind="image"
          onClose={() => setPicking(false)}
          onPickMany={(files) => {
            add(files.map((f) => f.url));
            setPicking(false);
            notify("ok", files.length === 1 ? "Foto agregada" : `${files.length} fotos agregadas`);
          }}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------------ inventario del producto

const REASONS: Record<MovementKind, string[]> = {
  entrada: ["Producción nueva", "Compra de mercancía", "Devolución de cliente"],
  salida: ["Venta directa", "Regalo", "Producto dañado", "Muestra"],
  ajuste: ["Conteo físico", "Corrección de error"],
};
const KIND_LABEL: Record<MovementKind, string> = { entrada: "Entrada", salida: "Salida", ajuste: "Conteo exacto" };
const KIND_HELP: Record<MovementKind, string> = {
  entrada: "Sumar unidades que llegaron o se fabricaron.",
  salida: "Restar unidades que salieron por fuera de un pedido.",
  ajuste: "Escribir cuántas hay realmente. El sistema calcula la diferencia.",
};

function StockPanel({ product, onProduct }: { product: AdminProduct; onProduct: (p: AdminProduct) => void }) {
  const { token, call, notify, refreshSummary } = useAdmin();
  const [kind, setKind] = useState<MovementKind>("entrada");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState(REASONS.entrada[0]);
  const [other, setOther] = useState("");
  const [busy, setBusy] = useState(false);
  const history = useLoad(() => call(() => admin.productMovements(token, product.id)), [product.id]);

  useEffect(() => setReason(REASONS[kind][0]), [kind]);

  const amount = Number(qty);
  const valid = Number.isInteger(amount) && (kind === "ajuste" ? amount >= 0 && qty !== "" : amount > 0);
  const stock = product.stock ?? 0;
  const finalReason = reason === "__other" ? other.trim() || "Otro motivo" : reason;
  const preview =
    !valid ? null : kind === "entrada" ? stock + amount : kind === "salida" ? stock - amount : amount;

  async function apply(body: Parameters<typeof admin.stock>[2], okText: string) {
    setBusy(true);
    const updated = await call(() => admin.stock(token, product.id, body));
    setBusy(false);
    if (updated) {
      onProduct(updated);
      history.reload();
      refreshSummary();
      notify("ok", okText);
    }
  }

  const submit = () => {
    if (!valid) return;
    if (kind === "ajuste") void apply({ set_to: amount, reason: finalReason, kind }, `Existencias fijadas en ${amount}`);
    else void apply({ delta: kind === "entrada" ? amount : -amount, reason: finalReason, kind }, kind === "entrada" ? `Entraron ${amount} unidades` : `Salieron ${amount} unidades`);
    setQty("");
  };

  return (
    <div className="adm-stockpanel">
      <div className="adm-stockpanel__now">
        <div>
          <span className="adm-help">Existencias actuales</span>
          <strong className={`adm-bignum is-${product.stock_status}`}>{product.stock}</strong>
        </div>
        <StockPill status={product.stock_status} stock={null} />
        <div className="adm-quick" role="group" aria-label="Ajustes rápidos">
          {[-5, -1, 1, 5, 10].map((n) => (
            <button
              key={n}
              type="button"
              className="adm-btn is-small"
              disabled={busy || (n < 0 && stock + n < 0)}
              onClick={() => apply({ delta: n, reason: "Ajuste rápido", kind: n > 0 ? "entrada" : "salida" }, n > 0 ? `+${n}` : `${n}`)}
            >
              {n > 0 ? `+${n}` : n}
            </button>
          ))}
        </div>
      </div>

      <div className="adm-segment" role="tablist" aria-label="Tipo de movimiento">
        {(Object.keys(KIND_LABEL) as MovementKind[]).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={kind === k} className={kind === k ? "is-active" : undefined} onClick={() => setKind(k)}>
            {KIND_LABEL[k]}
          </button>
        ))}
      </div>
      <p className="adm-help">{KIND_HELP[kind]}</p>
      <div className="adm-grid2">
        <label className="adm-field">
          <span>{kind === "ajuste" ? "Cantidad real" : "Cantidad"}</span>
          <input type="number" min={kind === "ajuste" ? 0 : 1} value={qty} onChange={(event) => setQty(event.target.value)} onKeyDown={(event) => event.key === "Enter" && submit()} />
        </label>
        <label className="adm-field">
          <span>Motivo</span>
          <select value={reason} onChange={(event) => setReason(event.target.value)}>
            {REASONS[kind].map((r) => (
              <option key={r}>{r}</option>
            ))}
            <option value="__other">Otro…</option>
          </select>
        </label>
      </div>
      {reason === "__other" && (
        <label className="adm-field">
          <span>Escribe el motivo</span>
          <input value={other} onChange={(event) => setOther(event.target.value)} maxLength={120} />
        </label>
      )}
      <div className="adm-row">
        <button type="button" className="adm-btn is-primary" disabled={!valid || busy || (preview ?? 0) < 0} onClick={submit}>
          Registrar movimiento
        </button>
        {preview !== null && (
          <span className={`adm-help${preview < 0 ? " adm-error" : ""}`}>
            {preview < 0 ? `Solo hay ${stock}: no se pueden sacar ${amount}` : `Quedarán ${preview} unidades`}
          </span>
        )}
      </div>

      <h4>Historial</h4>
      {history.loading && !history.data ? (
        <p className="adm-help">Cargando…</p>
      ) : history.data && history.data.length > 0 ? (
        <ul className="adm-history">
          {history.data.slice(0, 8).map((m, index) => (
            <li key={index}>
              <b className={m.delta >= 0 ? "is-plus" : "is-minus"}>{m.delta > 0 ? `+${m.delta}` : m.delta}</b>
              <span>
                {m.reason}
                {m.order_code && <em> · {m.order_code}</em>}
              </span>
              <small>
                {m.balance !== null && `Quedaron ${m.balance} · `}
                {dateTime(m.at)}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="adm-help">Todavía no hay movimientos.</p>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ vista del cliente

function CustomerPreview({ name, label, price, image, family, active, status }: { name: string; label: string; price: number; image: string; family?: AdminFamily; active: boolean; status: string }) {
  const shown = family ? sectionLabel[family.section] : "Sección";
  return (
    <div className="adm-preview">
      <p className="adm-help">Así verá este producto el cliente en el catálogo.</p>
      <article className="fcard adm-preview__card">
        <div className="fcard__media">
          {image ? <img src={image} alt="" /> : <span className="adm-preview__none">Sin imagen</span>}
          {status === "out" && <span className="fcard__tag">Agotado</span>}
        </div>
        <div className="fcard__info">
          <span className="fcard__section">{shown}</span>
          <span className="fcard__name">{name || "Nombre del producto"}</span>
          <span className="fcard__price">{Number.isFinite(price) ? formatCOP(price) : "—"}</span>
        </div>
      </article>
      <p className="adm-help">
        {active ? "Visible en la tienda" : "Oculto: el cliente no lo ve"}
        {family ? <> · en «{family.name}»{label ? <>, modelo «{label}»</> : null}</> : null}
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ editor

interface Form {
  name: string;
  variant_label: string;
  price: string;
  family: string;
  newFamilyName: string;
  newFamilySection: Section;
  sku: string;
  notes: string;
  image: string;
  images: string[];
  active: boolean;
  track: boolean;
  stockInitial: string;
  minStock: string;
}

const NEW_FAMILY = "__new";

function toForm(product: AdminProduct | null, family: string): Form {
  return {
    name: product?.name ?? "",
    variant_label: product?.variant_label ?? "",
    price: product ? String(product.price) : "",
    family: product?.family ?? family,
    newFamilyName: "",
    newFamilySection: "velas",
    sku: product?.sku ?? "",
    notes: product?.notes ?? "",
    image: product?.image ?? "",
    images: product?.images ?? [],
    active: product?.active ?? true,
    track: product ? product.stock !== null : false,
    stockInitial: "",
    minStock: product?.min_stock != null ? String(product.min_stock) : "",
  };
}

export function ProductEditor({
  product: initial,
  families,
  initialFamily = "",
  onClose,
  onChanged,
}: {
  product: AdminProduct | null;
  families: AdminFamily[];
  initialFamily?: string;
  onClose: () => void;
  /** Se llama tras guardar, duplicar, eliminar… para que la lista se actualice. */
  onChanged: (change?: { product?: AdminProduct; removed?: number; reloadFamilies?: boolean }) => void;
}) {
  const { token, call, notify, confirm, refreshSummary } = useAdmin();
  const isNew = initial === null;
  const [current, setCurrent] = useState<AdminProduct | null>(initial);
  const baseline = useRef(toForm(initial, initialFamily || families[0]?.slug || ""));
  const [form, setForm] = useState<Form>(baseline.current);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(baseline.current), [form]);
  const family = families.find((f) => f.slug === form.family);

  async function close() {
    if (dirty && !(await confirm({ title: "Hay cambios sin guardar", body: "Si cierras ahora se pierden los cambios de este producto.", confirmLabel: "Descartar cambios", danger: true }))) return;
    onClose();
  }

  function validate(): boolean {
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = "Escribe el nombre del producto (mínimo 2 letras).";
    if (form.price.trim() === "" || !Number.isInteger(Number(form.price)) || Number(form.price) < 0) next.price = "Escribe el precio en pesos, solo números (puede ser 0).";
    if (!form.family) next.family = "Elige a qué colección pertenece.";
    if (form.family === NEW_FAMILY && form.newFamilyName.trim().length < 2) next.newFamilyName = "Escribe el nombre de la colección nueva.";
    if (form.image && !/^(https?:\/\/|\/)/.test(form.image)) next.image = "El enlace debe empezar por https://";
    if (form.minStock !== "" && (!Number.isInteger(Number(form.minStock)) || Number(form.minStock) < 0)) next.minStock = "Usa un número entero (0 o más).";
    if (isNew && form.track && form.stockInitial !== "" && (!Number.isInteger(Number(form.stockInitial)) || Number(form.stockInitial) < 0)) next.stockInitial = "Usa un número entero (0 o más).";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function save() {
    if (!validate()) {
      notify("error", "Revisa los campos marcados en rojo.");
      return;
    }
    setSaving(true);
    const minStock = form.minStock === "" ? null : Number(form.minStock);

    if (isNew) {
      const created = await call(() =>
        admin.createProduct(token, {
          name: form.name,
          price: Number(form.price),
          variant_label: form.variant_label,
          image: form.image,
          images: form.images,
          sku: form.sku,
          notes: form.notes,
          active: form.active,
          min_stock: minStock,
          stock: form.track ? Number(form.stockInitial || 0) : null,
          ...(form.family === NEW_FAMILY ? { new_family: { name: form.newFamilyName, section: form.newFamilySection } } : { family: form.family }),
        }),
      );
      setSaving(false);
      if (created) {
        notify("ok", `«${created.name}» agregado al catálogo`);
        refreshSummary();
        onChanged({ product: created, reloadFamilies: form.family === NEW_FAMILY });
        onClose();
      }
      return;
    }

    const base = current!;
    const body: ProductChanges = {};
    if (form.name.trim() !== base.name) body.name = form.name;
    if (Number(form.price) !== base.price) body.price = Number(form.price);
    if (form.variant_label.trim() !== base.variant_label) body.variant_label = form.variant_label;
    if (form.image !== base.image) body.image = form.image;
    if (JSON.stringify(form.images) !== JSON.stringify(base.images ?? [])) body.images = form.images;
    if (form.family !== base.family) body.family = form.family;
    if (form.sku.trim() !== base.sku) body.sku = form.sku;
    if (form.notes.trim() !== base.notes) body.notes = form.notes;
    if (form.active !== base.active) body.active = form.active;
    if (minStock !== base.min_stock) body.min_stock = minStock;
    const tracking = base.stock !== null;
    if (form.track !== tracking) body.track_stock = form.track;
    if (Object.keys(body).length === 0) {
      setSaving(false);
      notify("ok", "No había cambios que guardar");
      return;
    }
    if (body.image === "") body.image = ""; // quitar la imagen es un cambio válido
    const updated = await call(() => admin.patchProduct(token, base.id, body));
    setSaving(false);
    if (updated) {
      setCurrent(updated);
      baseline.current = { ...toForm(updated, ""), newFamilyName: "", newFamilySection: "velas" };
      setForm(baseline.current);
      notify("ok", "Cambios guardados");
      refreshSummary();
      onChanged({ product: updated });
    }
  }

  async function duplicate() {
    const copy = await call(() => admin.duplicateProduct(token, current!.id));
    if (copy) {
      notify("ok", "Copia creada. Está oculta hasta que la publiques.");
      onChanged({ product: copy });
      onClose();
    }
  }

  async function remove() {
    const ok = await confirm({
      title: `Eliminar «${current!.name}»`,
      body: (
        <>
          <p>Se borra para siempre del catálogo y del inventario. No se puede deshacer.</p>
          <p>Los pedidos que ya incluyen este producto conservan su nombre y precio, así que tu historial no se pierde.</p>
          <p>Si solo quieres que el cliente no lo vea por ahora, usa <strong>Ocultar de la tienda</strong>.</p>
        </>
      ),
      confirmLabel: "Eliminar para siempre",
      danger: true,
      typeToConfirm: current!.name,
    });
    if (!ok) return;
    const result = await call(() => admin.deleteProduct(token, current!.id));
    if (result) {
      notify("ok", `«${result.name}» eliminado${result.family_empty ? ". Su colección quedó vacía y ya no se muestra en la tienda." : ""}`);
      refreshSummary();
      onChanged({ removed: current!.id });
      onClose();
    }
  }

  const priceNumber = Number(form.price);

  return (
    <Drawer
      title={isNew ? "Nuevo producto" : current!.name}
      subtitle={isNew ? "Completa los datos y mira cómo quedará en la tienda." : `Código ${current!.id}${form.sku ? ` · ${form.sku}` : ""}`}
      onClose={close}
      wide
      footer={
        <>
          <span className={`adm-dirty${dirty ? " is-on" : ""}`}>{dirty ? "Cambios sin guardar" : isNew ? "" : "Todo guardado"}</span>
          <button type="button" className="adm-btn" onClick={close}>
            {dirty ? "Cancelar" : "Cerrar"}
          </button>
          <button type="button" className="adm-btn is-primary" onClick={save} disabled={saving || (!isNew && !dirty)}>
            {saving ? "Guardando…" : isNew ? "Agregar al catálogo" : "Guardar cambios"}
          </button>
        </>
      }
    >
      <section className="adm-section">
        <h3>1 · Imagen</h3>
        <ImageField value={form.image} onChange={(url) => set("image", url)} error={errors.image} />
        <GalleryField images={form.images} main={form.image} onChange={(urls) => set("images", urls)} />
      </section>

      <section className="adm-section">
        <h3>2 · Información</h3>
        <div className="adm-grid2">
          <label className="adm-field">
            <span>Nombre *</span>
            <input value={form.name} onChange={(event) => set("name", event.target.value)} className={errors.name ? "has-error" : undefined} maxLength={120} />
            {errors.name && <em className="adm-error">{errors.name}</em>}
          </label>
          <label className="adm-field">
            <span>Modelo (lo que el cliente elige dentro de la colección)</span>
            <input value={form.variant_label} onChange={(event) => set("variant_label", event.target.value)} placeholder="Ej.: Lavanda, Grande, Rosa" maxLength={80} />
          </label>
          <label className="adm-field">
            <span>Precio (COP) *</span>
            <input type="number" min={0} value={form.price} onChange={(event) => set("price", event.target.value)} className={errors.price ? "has-error" : undefined} inputMode="numeric" />
            {errors.price ? <em className="adm-error">{errors.price}</em> : Number.isFinite(priceNumber) && form.price !== "" && <em className="adm-help">{formatCOP(priceNumber)}</em>}
          </label>
          <label className="adm-field">
            <span>Colección *</span>
            <select value={form.family} onChange={(event) => set("family", event.target.value)} className={errors.family ? "has-error" : undefined}>
              {families.map((f) => (
                <option key={f.slug} value={f.slug}>
                  {f.name}
                </option>
              ))}
              <option value={NEW_FAMILY}>Crear colección nueva…</option>
            </select>
            {errors.family && <em className="adm-error">{errors.family}</em>}
          </label>
          {form.family === NEW_FAMILY && (
            <>
              <label className="adm-field">
                <span>Nombre de la colección nueva *</span>
                <input value={form.newFamilyName} onChange={(event) => set("newFamilyName", event.target.value)} className={errors.newFamilyName ? "has-error" : undefined} />
                {errors.newFamilyName && <em className="adm-error">{errors.newFamilyName}</em>}
              </label>
              <label className="adm-field">
                <span>Sección</span>
                <select value={form.newFamilySection} onChange={(event) => set("newFamilySection", event.target.value as Section)}>
                  <option value="velas">Velas</option>
                  <option value="yesos">Yesos y marmolinas</option>
                  <option value="accesorios">Accesorios</option>
                </select>
              </label>
            </>
          )}
          <label className="adm-field">
            <span>Código interno (opcional)</span>
            <input value={form.sku} onChange={(event) => set("sku", event.target.value)} maxLength={40} />
          </label>
        </div>
        <label className="adm-field">
          <span>Notas internas (el cliente no las ve)</span>
          <textarea value={form.notes} onChange={(event) => set("notes", event.target.value)} rows={2} maxLength={600} placeholder="Proveedor, tiempos de producción, cuidados…" />
        </label>
      </section>

      <section className="adm-section">
        <h3>3 · Inventario</h3>
        <div className="adm-toggle">
          <Switch checked={form.track} onChange={(value) => set("track", value)} label="Controlar inventario de este producto" />
          <div>
            <strong>{form.track ? "Controlando inventario" : "Sin control de inventario"}</strong>
            <p className="adm-help">
              {form.track
                ? "La tienda muestra «Agotado» al llegar a 0 y no deja pedir más de lo que hay."
                : "Siempre aparece disponible. Actívalo si quieres llevar la cuenta de las unidades."}
            </p>
          </div>
        </div>
        {form.track && (
          <>
            <div className="adm-grid2">
              {isNew && (
                <label className="adm-field">
                  <span>Stock inicial</span>
                  <input type="number" min={0} value={form.stockInitial} onChange={(event) => set("stockInitial", event.target.value)} placeholder="0" className={errors.stockInitial ? "has-error" : undefined} />
                  {errors.stockInitial && <em className="adm-error">{errors.stockInitial}</em>}
                </label>
              )}
              <label className="adm-field">
                <span>Avisarme cuando queden… o menos</span>
                <input type="number" min={0} value={form.minStock} onChange={(event) => set("minStock", event.target.value)} placeholder="3 (por defecto)" className={errors.minStock ? "has-error" : undefined} />
                {errors.minStock && <em className="adm-error">{errors.minStock}</em>}
              </label>
            </div>
            {!isNew && current!.stock !== null && baseline.current.track && <StockPanel product={current!} onProduct={(p) => { setCurrent(p); onChanged({ product: p }); }} />}
            {!isNew && current!.stock === null && <p className="adm-callout">Guarda los cambios para empezar a controlar el inventario; luego podrás registrar entradas y salidas.</p>}
          </>
        )}
      </section>

      <section className="adm-section">
        <h3>4 · Vista del cliente</h3>
        <div className="adm-toggle">
          <Switch checked={form.active} onChange={(value) => set("active", value)} label="Mostrar en la tienda" />
          <div>
            <strong>{form.active ? "Visible en la tienda" : "Oculto de la tienda"}</strong>
            <p className="adm-help">Ocultarlo es reversible: el producto y su inventario se conservan.</p>
          </div>
        </div>
        <CustomerPreview
          name={form.name}
          label={form.variant_label}
          price={priceNumber}
          image={form.image}
          family={family}
          active={form.active}
          status={current?.stock_status ?? "untracked"}
        />
      </section>

      {!isNew && (
        <section className="adm-section adm-danger">
          <h3>Más acciones</h3>
          <div className="adm-row">
            <button type="button" className="adm-btn" onClick={duplicate} disabled={dirty}>
              Duplicar producto
            </button>
            <button type="button" className="adm-btn is-danger-outline" onClick={remove}>
              Eliminar para siempre…
            </button>
          </div>
          {dirty && <p className="adm-help">Guarda o descarta los cambios antes de duplicar.</p>}
        </section>
      )}
    </Drawer>
  );
}
