import { useMemo, useRef, useState } from "react";
import { admin } from "../api";
import type { AdminOrder, AdminProduct, Channel, PayMethod } from "../api";
import { formatCOP } from "../catalog";
import { StockPill, Thumb, dateTime, digits, useAdmin, useLoad, waNumber } from "./ui";

interface Line {
  product: AdminProduct;
  qty: string;
  price: string; // precio unitario editable ("" = el del catálogo)
}

export const CHANNELS: { key: Channel; label: string }[] = [
  { key: "whatsapp", label: "WhatsApp" },
  { key: "presencial", label: "En persona" },
  { key: "instagram", label: "Instagram" },
  { key: "otro", label: "Otro" },
];

export const METHODS: { key: PayMethod; label: string }[] = [
  { key: "efectivo", label: "Efectivo" },
  { key: "transferencia", label: "Transferencia" },
  { key: "nequi", label: "Nequi" },
  { key: "daviplata", label: "Daviplata" },
  { key: "otro", label: "Otro" },
];

type PayMode = "none" | "deposit" | "full";

const toInt = (value: string) => (value.trim() === "" ? 0 : Number(value));
const isInt = (value: string) => value.trim() === "" || (Number.isInteger(Number(value)) && Number(value) >= 0);

export default function NewOrder() {
  const { token, call, notify, go, refreshSummary } = useAdmin();
  const products = useLoad(() => call(() => admin.products(token)), []);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [lines, setLines] = useState<Line[]>([]);
  const [discount, setDiscount] = useState("");
  const [shipping, setShipping] = useState("");
  const [note, setNote] = useState("");
  const [payMode, setPayMode] = useState<PayMode>("none");
  const [deposit, setDeposit] = useState("");
  const [method, setMethod] = useState<PayMethod>("efectivo");
  const [confirmNow, setConfirmNow] = useState(true);
  const [search, setSearch] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<AdminOrder | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const list = products.data ?? [];

  const results = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return [];
    const taken = new Set(lines.map((l) => l.product.id));
    return list
      .filter((p) => !taken.has(p.id) && `${p.name} ${p.variant_label} ${p.sku} ${p.id}`.toLowerCase().includes(needle))
      .slice(0, 8);
  }, [search, list, lines]);

  const unit = (l: Line) => (l.price.trim() === "" ? l.product.price : Number(l.price));
  const subtotal = lines.reduce((sum, l) => sum + (Number.isFinite(unit(l)) ? unit(l) : 0) * (Number(l.qty) || 0), 0);
  const discountN = toInt(discount);
  const shippingN = toInt(shipping);
  const total = Math.max(0, subtotal - discountN + shippingN);
  const paymentAmount = payMode === "full" ? total : payMode === "deposit" ? toInt(deposit) : 0;

  const problems: string[] = [];
  if (name.trim().length < 2) problems.push("Escribe el nombre del cliente.");
  if (lines.length === 0) problems.push("Agrega al menos un producto.");
  if (lines.some((l) => !Number.isInteger(Number(l.qty)) || Number(l.qty) < 1)) problems.push("Revisa las cantidades: deben ser 1 o más.");
  if (lines.some((l) => !isInt(l.price))) problems.push("Revisa los precios: solo números.");
  if (!isInt(discount) || !isInt(shipping) || !isInt(deposit)) problems.push("Descuento, envío y abono deben ser números.");
  if (discountN > subtotal) problems.push("El descuento no puede ser mayor que el subtotal.");
  if (payMode === "deposit" && paymentAmount <= 0) problems.push("Escribe cuánto abonó el cliente.");
  if (paymentAmount > total) problems.push("El pago no puede superar el total.");
  const stockIssues = confirmNow
    ? lines.filter((l) => l.product.stock !== null && Number(l.qty) > (l.product.stock ?? 0)).map((l) => `De «${l.product.name}» solo hay ${l.product.stock}.`)
    : [];

  const add = (product: AdminProduct) => {
    setLines((current) => [...current, { product, qty: "1", price: "" }]);
    setSearch("");
    setShowResults(false);
    searchRef.current?.focus();
  };
  const patchLine = (id: number, change: Partial<Line>) => setLines((current) => current.map((l) => (l.product.id === id ? { ...l, ...change } : l)));
  const removeLine = (id: number) => setLines((current) => current.filter((l) => l.product.id !== id));

  function reset() {
    setName(""); setPhone(""); setChannel("whatsapp"); setLines([]); setDiscount(""); setShipping(""); setNote("");
    setPayMode("none"); setDeposit(""); setMethod("efectivo"); setConfirmNow(true); setSearch(""); setSubmitted(false); setCreated(null);
    products.reload();
  }

  async function submit() {
    setSubmitted(true);
    if (problems.length > 0 || stockIssues.length > 0) {
      notify("error", "Revisa los avisos en rojo antes de registrar el pedido.");
      return;
    }
    setSaving(true);
    const order = await call(() =>
      admin.registerOrder(token, {
        customer_name: name,
        customer_phone: phone,
        channel,
        items: lines.map((l) => ({ product_id: l.product.id, qty: Number(l.qty), ...(l.price.trim() !== "" ? { unit_price: Number(l.price) } : {}) })),
        discount: discountN,
        shipping: shippingN,
        note,
        payment: paymentAmount > 0 ? { amount: paymentAmount, method, note: payMode === "deposit" ? "Anticipo" : "Pago completo" } : null,
        confirm: confirmNow,
      }),
    );
    setSaving(false);
    if (order) {
      setCreated(order);
      notify("ok", `Pedido ${order.code} registrado${order.status === "confirmed" ? " y descontado del inventario" : ""}`);
      refreshSummary();
    }
  }

  // ------------------------------------------------------------ pantalla de éxito
  if (created) {
    const wa = waNumber(created.customer.phone);
    return (
      <section className="adm-success">
        <h1>Pedido {created.code} registrado</h1>
        <p className="adm-help">
          {created.status === "confirmed" ? "Quedó confirmado y el inventario ya se descontó." : "Quedó pendiente: el inventario no cambia hasta que lo confirmes en Pedidos."}
        </p>
        <div className="adm-card">
          <p><b>{created.customer.name}</b>{created.customer.phone && <> · {created.customer.phone}</>}</p>
          <ul className="adm-lines">
            {created.items.map((i) => (
              <li key={i.product_id}><span>{i.qty} × {i.name}</span><span>{formatCOP(i.price * i.qty)}</span></li>
            ))}
          </ul>
          <dl className="adm-totals">
            {created.discount > 0 && (<><dt>Descuento</dt><dd>− {formatCOP(created.discount)}</dd></>)}
            {created.shipping > 0 && (<><dt>Envío</dt><dd>{formatCOP(created.shipping)}</dd></>)}
            <dt>Total</dt><dd><b>{formatCOP(created.total)}</b></dd>
            {created.paid > 0 && (<><dt>Pagado</dt><dd>{formatCOP(created.paid)}</dd><dt>Saldo</dt><dd>{formatCOP(created.balance)}</dd></>)}
          </dl>
        </div>
        <div className="adm-row">
          <button type="button" className="adm-btn" onClick={async () => { await navigator.clipboard?.writeText(created.summary_text).catch(() => undefined); notify("ok", "Resumen copiado: pégalo en WhatsApp"); }}>
            Copiar resumen para el cliente
          </button>
          {wa && (
            <a className="adm-btn" href={`https://wa.me/${wa}?text=${encodeURIComponent(created.summary_text)}`} target="_blank" rel="noreferrer">
              Abrir chat de WhatsApp con {created.customer.name.split(" ")[0]}
            </a>
          )}
          <button type="button" className="adm-btn" onClick={() => go("pedidos", { q: created.code })}>Ver en Pedidos</button>
          <button type="button" className="adm-btn is-primary" onClick={reset}>Registrar otro pedido</button>
        </div>
      </section>
    );
  }

  // ------------------------------------------------------------ formulario
  const show = submitted;
  return (
    <section>
      <header className="adm-pagehead">
        <div>
          <h1>Registrar pedido</h1>
          <p className="adm-help">Para ventas que acordaste por WhatsApp, Instagram o en persona. Queda en Pedidos y descuenta el inventario.</p>
        </div>
      </header>

      <div className="adm-neworder">
        <div className="adm-neworder__main">
          <section className="adm-card">
            <h3>1 · Cliente</h3>
            <div className="adm-grid2">
              <label className="adm-field">
                <span>Nombre *</span>
                <input value={name} onChange={(event) => setName(event.target.value)} className={show && name.trim().length < 2 ? "has-error" : undefined} autoComplete="off" />
              </label>
              <label className="adm-field">
                <span>Teléfono / WhatsApp</span>
                <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" placeholder="300 123 4567" />
                {phone && !waNumber(phone) && <em className="adm-help">No parece un número válido; el pedido se guarda igual.</em>}
              </label>
            </div>
            <div className="adm-segment" role="radiogroup" aria-label="Por dónde llegó el pedido">
              {CHANNELS.map((c) => (
                <button key={c.key} type="button" role="radio" aria-checked={channel === c.key} className={channel === c.key ? "is-active" : undefined} onClick={() => setChannel(c.key)}>
                  {c.label}
                </button>
              ))}
            </div>
          </section>

          <section className="adm-card">
            <h3>2 · Productos</h3>
            <div className="adm-search">
              <input
                ref={searchRef}
                type="search"
                value={search}
                placeholder="Busca por nombre, modelo o código y pulsa para agregar"
                onChange={(event) => { setSearch(event.target.value); setShowResults(true); }}
                onFocus={() => setShowResults(true)}
                onKeyDown={(event) => { if (event.key === "Enter" && results[0]) { event.preventDefault(); add(results[0]); } if (event.key === "Escape") setShowResults(false); }}
                aria-label="Buscar producto para agregar"
              />
              {showResults && search.trim() && (
                <ul className="adm-search__results" role="listbox">
                  {results.length === 0 ? (
                    <li className="adm-help">No hay productos con «{search}».</li>
                  ) : (
                    results.map((p) => (
                      <li key={p.id}>
                        <button type="button" role="option" aria-selected="false" onMouseDown={(event) => event.preventDefault()} onClick={() => add(p)}>
                          <Thumb src={p.image} size={40} />
                          <span><b>{p.name}</b><small>{p.variant_label || "—"} · {formatCOP(p.price)}</small></span>
                          <StockPill status={p.stock_status} stock={p.stock} hidden={!p.active} />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>

            {lines.length === 0 ? (
              <p className="adm-empty-line">Todavía no agregaste productos.</p>
            ) : (
              <ul className="adm-orderlines">
                {lines.map((l) => {
                  const over = confirmNow && l.product.stock !== null && Number(l.qty) > (l.product.stock ?? 0);
                  const edited = l.price.trim() !== "" && Number(l.price) !== l.product.price;
                  return (
                    <li key={l.product.id}>
                      <Thumb src={l.product.image} size={48} />
                      <div className="adm-orderlines__name">
                        <b>{l.product.name}</b>
                        <small>{l.product.variant_label}</small>
                        {over && <small className="adm-error">Solo hay {l.product.stock} en inventario</small>}
                      </div>
                      <label className="adm-mini">
                        <span>Cant.</span>
                        <input type="number" min={1} value={l.qty} onChange={(event) => patchLine(l.product.id, { qty: event.target.value })} className={over ? "has-error" : undefined} />
                      </label>
                      <label className="adm-mini">
                        <span>Precio c/u{edited ? " (editado)" : ""}</span>
                        <input type="number" min={0} value={l.price} placeholder={String(l.product.price)} onChange={(event) => patchLine(l.product.id, { price: event.target.value })} />
                      </label>
                      <b className="adm-orderlines__sum">{formatCOP(unit(l) * (Number(l.qty) || 0))}</b>
                      <button type="button" className="adm-iconbtn" onClick={() => removeLine(l.product.id)} aria-label={`Quitar ${l.product.name}`}>×</button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="adm-card">
            <h3>3 · Detalles</h3>
            <div className="adm-grid2">
              <label className="adm-field">
                <span>Descuento (COP)</span>
                <input type="number" min={0} value={discount} onChange={(event) => setDiscount(event.target.value)} placeholder="0" />
              </label>
              <label className="adm-field">
                <span>Envío (COP)</span>
                <input type="number" min={0} value={shipping} onChange={(event) => setShipping(event.target.value)} placeholder="0" />
              </label>
            </div>
            <label className="adm-field">
              <span>Nota del pedido</span>
              <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} maxLength={500} placeholder="Dirección, fecha de entrega, personalización…" />
            </label>
          </section>
        </div>

        <aside className="adm-neworder__side">
          <section className="adm-card adm-summary">
            <h3>Resumen</h3>
            <dl className="adm-totals">
              <dt>Subtotal</dt><dd>{formatCOP(subtotal)}</dd>
              {discountN > 0 && (<><dt>Descuento</dt><dd>− {formatCOP(discountN)}</dd></>)}
              {shippingN > 0 && (<><dt>Envío</dt><dd>{formatCOP(shippingN)}</dd></>)}
              <dt className="is-total">Total</dt><dd className="is-total">{formatCOP(total)}</dd>
            </dl>

            <h4>Pago</h4>
            <div className="adm-segment" role="radiogroup" aria-label="Estado del pago">
              {([["none", "Sin pago aún"], ["deposit", "Abono"], ["full", "Pagó todo"]] as [PayMode, string][]).map(([key, label]) => (
                <button key={key} type="button" role="radio" aria-checked={payMode === key} className={payMode === key ? "is-active" : undefined} onClick={() => setPayMode(key)}>{label}</button>
              ))}
            </div>
            {payMode === "deposit" && (
              <>
                <div className="adm-row">
                  {[40, 60].map((pct) => (
                    <button key={pct} type="button" className="adm-btn is-small" onClick={() => setDeposit(String(Math.round((total * pct) / 100)))} disabled={total === 0}>
                      {pct}% · {formatCOP(Math.round((total * pct) / 100))}
                    </button>
                  ))}
                </div>
                <label className="adm-field">
                  <span>Valor del abono (COP)</span>
                  <input type="number" min={0} value={deposit} onChange={(event) => setDeposit(digits(event.target.value))} className={show && payMode === "deposit" && paymentAmount <= 0 ? "has-error" : undefined} />
                </label>
              </>
            )}
            {payMode !== "none" && (
              <label className="adm-field">
                <span>Medio de pago</span>
                <select value={method} onChange={(event) => setMethod(event.target.value as PayMethod)}>
                  {METHODS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
                </select>
              </label>
            )}
            {paymentAmount > 0 && <p className="adm-help">Saldo pendiente: <b>{formatCOP(Math.max(0, total - paymentAmount))}</b></p>}

            <div className="adm-toggle">
              <button type="button" role="switch" aria-checked={confirmNow} aria-label="Descontar del inventario ahora" className={`adm-switch${confirmNow ? " is-on" : ""}`} onClick={() => setConfirmNow((v) => !v)}><span /></button>
              <div>
                <strong>{confirmNow ? "Venta confirmada" : "Dejar pendiente"}</strong>
                <p className="adm-help">{confirmNow ? "Descuenta las unidades del inventario al registrar." : "No toca el inventario; lo confirmas después en Pedidos."}</p>
              </div>
            </div>

            {show && (problems.length > 0 || stockIssues.length > 0) && (
              <ul className="adm-problems" role="alert">
                {[...problems, ...stockIssues].map((p) => <li key={p}>{p}</li>)}
              </ul>
            )}
            <button type="button" className="adm-btn is-primary is-block" onClick={submit} disabled={saving}>
              {saving ? "Registrando…" : confirmNow ? "Registrar y descontar inventario" : "Registrar pedido pendiente"}
            </button>
            <small className="adm-help">{lines.length} producto{lines.length === 1 ? "" : "s"} · {lines.reduce((n, l) => n + (Number(l.qty) || 0), 0)} unidades · {dateTime(new Date().toISOString())}</small>
          </section>
        </aside>
      </div>
    </section>
  );
}
