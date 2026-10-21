import { useEffect, useState } from "react";
import { admin } from "../api";
import type { AdminOrder, OrderStatus, PayMethod } from "../api";
import { formatCOP } from "../catalog";
import { CHANNELS, METHODS } from "./NewOrder";
import { Empty, dateTime, digits, useAdmin, useDebounced, useLoad, waNumber } from "./ui";

const STATUS: { key: OrderStatus | ""; label: string }[] = [
  { key: "", label: "Todos" },
  { key: "pending", label: "Por confirmar" },
  { key: "confirmed", label: "Confirmados" },
  { key: "delivered", label: "Entregados" },
  { key: "cancelled", label: "Cancelados" },
];

const STATUS_LABEL: Record<OrderStatus, string> = { pending: "Por confirmar", confirmed: "Confirmado", delivered: "Entregado", cancelled: "Cancelado" };
const PAY_LABEL = { unpaid: "Sin pago", partial: "Abonó", paid: "Pagado" } as const;

function OrderCard({ order, open, onToggle, onChanged }: { order: AdminOrder; open: boolean; onToggle: () => void; onChanged: (o: AdminOrder) => void }) {
  const { token, call, notify, confirm, refreshSummary } = useAdmin();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayMethod>("efectivo");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(order.customer.name);
  const [phone, setPhone] = useState(order.customer.phone);
  const [note, setNote] = useState(order.note);
  const wa = waNumber(order.customer.phone);

  async function run(action: "confirm" | "deliver" | "cancel", okText: string) {
    const updated = await call(() => admin.orderAction(token, order.code, action));
    if (updated) {
      onChanged(updated);
      notify("ok", okText);
      refreshSummary();
    }
  }

  async function cancel() {
    const deducted = order.status === "confirmed" || order.status === "delivered";
    const ok = await confirm({
      title: `Cancelar el pedido ${order.code}`,
      body: <p>{deducted ? "El pedido ya había descontado inventario: las unidades vuelven al stock." : "El pedido todavía no había tocado el inventario."} Los pagos registrados se conservan en el historial.</p>,
      confirmLabel: "Sí, cancelar pedido",
      danger: true,
    });
    if (ok) await run("cancel", deducted ? "Pedido cancelado y stock devuelto" : "Pedido cancelado");
  }

  async function pay() {
    const value = Number(amount);
    if (!Number.isInteger(value) || value <= 0) {
      notify("error", "Escribe cuánto pagó, solo números.");
      return;
    }
    const updated = await call(() => admin.addPayment(token, order.code, { amount: value, method }));
    if (updated) {
      onChanged(updated);
      setAmount("");
      notify("ok", updated.balance === 0 ? "Pedido pagado por completo" : `Pago registrado. Saldo: ${formatCOP(updated.balance)}`);
      refreshSummary();
    }
  }

  async function saveCustomer() {
    if (name.trim().length < 2) {
      notify("error", "El nombre debe tener al menos 2 letras.");
      return;
    }
    const updated = await call(() => admin.patchOrder(token, order.code, { customer_name: name, customer_phone: phone, note }));
    if (updated) {
      onChanged(updated);
      setEditing(false);
      notify("ok", "Datos actualizados");
    }
  }

  const customerLabel = order.customer.name || (order.source === "web" ? "Pedido de la web" : "Sin nombre");

  return (
    <li className={`adm-order is-${order.status}${open ? " is-open" : ""}`}>
      <button type="button" className="adm-order__head" onClick={onToggle} aria-expanded={open}>
        <b>{order.code}</b>
        <span className={`adm-pill is-st-${order.status}`}>{STATUS_LABEL[order.status]}</span>
        <span className={`adm-pill is-pay-${order.payment_status}`}>{PAY_LABEL[order.payment_status]}{order.payment_status === "partial" ? ` ${formatCOP(order.paid)}` : ""}</span>
        <span className="adm-order__who">{customerLabel}{order.source === "web" && <small> · desde la web</small>}</span>
        <time>{dateTime(order.created_at)}</time>
        <strong>{formatCOP(order.total)}</strong>
      </button>

      {open && (
        <div className="adm-order__body">
          <div className="adm-order__cols">
            <div>
              <h4>Productos</h4>
              <ul className="adm-lines">
                {order.items.map((i) => (
                  <li key={i.product_id + i.name}><span>{i.qty} × {i.name}</span><span>{formatCOP(i.price * i.qty)}</span></li>
                ))}
              </ul>
              <dl className="adm-totals">
                {(order.discount > 0 || order.shipping > 0) && (<><dt>Subtotal</dt><dd>{formatCOP(order.subtotal)}</dd></>)}
                {order.discount > 0 && (<><dt>Descuento</dt><dd>− {formatCOP(order.discount)}</dd></>)}
                {order.shipping > 0 && (<><dt>Envío</dt><dd>{formatCOP(order.shipping)}</dd></>)}
                <dt className="is-total">Total</dt><dd className="is-total">{formatCOP(order.total)}</dd>
                <dt>Pagado</dt><dd>{formatCOP(order.paid)}</dd>
                <dt>Saldo</dt><dd><b>{formatCOP(order.balance)}</b></dd>
              </dl>
            </div>

            <div>
              <h4>Cliente <button type="button" className="adm-link" onClick={() => setEditing((v) => !v)}>{editing ? "Cancelar" : "Editar"}</button></h4>
              {editing ? (
                <div className="adm-stack">
                  <label className="adm-field"><span>Nombre</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
                  <label className="adm-field"><span>Teléfono</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" /></label>
                  <label className="adm-field"><span>Nota</span><textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label>
                  <button type="button" className="adm-btn is-primary is-small" onClick={saveCustomer}>Guardar datos</button>
                </div>
              ) : (
                <>
                  <p>{order.customer.name || <span className="adm-help">Sin nombre</span>}</p>
                  <p>{order.customer.phone || <span className="adm-help">Sin teléfono</span>}</p>
                  <p className="adm-help">Canal: {CHANNELS.find((c) => c.key === order.channel)?.label}{order.source === "web" ? " · pedido del carrito" : " · registrado a mano"}</p>
                  {order.note && <p className="adm-note">«{order.note}»</p>}
                </>
              )}
              <h4>Línea de tiempo</h4>
              <ul className="adm-timeline">
                <li>Creado · {dateTime(order.created_at)}</li>
                {order.confirmed_at && <li>Confirmado (descontó inventario) · {dateTime(order.confirmed_at)}</li>}
                {order.delivered_at && <li>Entregado · {dateTime(order.delivered_at)}</li>}
                {order.cancelled_at && <li>Cancelado · {dateTime(order.cancelled_at)}</li>}
              </ul>
            </div>

            <div>
              <h4>Pagos</h4>
              {order.payments.length === 0 ? (
                <p className="adm-help">Todavía no hay pagos.</p>
              ) : (
                <ul className="adm-lines">
                  {order.payments.map((p, index) => (
                    <li key={index}><span>{METHODS.find((m) => m.key === p.method)?.label}{p.note && <small> · {p.note}</small>}<small> · {dateTime(p.at)}</small></span><span>{formatCOP(p.amount)}</span></li>
                  ))}
                </ul>
              )}
              {order.status !== "cancelled" && order.balance > 0 && (
                <div className="adm-stack">
                  <div className="adm-grid2">
                    <label className="adm-field"><span>Nuevo pago (COP)</span><input type="number" min={1} value={amount} onChange={(e) => setAmount(digits(e.target.value))} onKeyDown={(e) => e.key === "Enter" && pay()} placeholder={String(order.balance)} /></label>
                    <label className="adm-field"><span>Medio</span><select value={method} onChange={(e) => setMethod(e.target.value as PayMethod)}>{METHODS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select></label>
                  </div>
                  <div className="adm-row">
                    <button type="button" className="adm-btn is-small" onClick={pay}>Registrar pago</button>
                    <button type="button" className="adm-link" onClick={() => setAmount(String(order.balance))}>Pagar el saldo ({formatCOP(order.balance)})</button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="adm-order__actions">
            {order.status === "pending" && <button type="button" className="adm-btn is-primary" onClick={() => run("confirm", "Venta confirmada: inventario descontado")}>Confirmar venta</button>}
            {order.status === "confirmed" && <button type="button" className="adm-btn is-primary" onClick={() => run("deliver", "Pedido marcado como entregado")}>Marcar como entregado</button>}
            <button type="button" className="adm-btn" onClick={async () => { await navigator.clipboard?.writeText(order.summary_text).catch(() => undefined); notify("ok", "Resumen copiado"); }}>Copiar resumen</button>
            {wa && <a className="adm-btn" href={`https://wa.me/${wa}?text=${encodeURIComponent(order.summary_text)}`} target="_blank" rel="noreferrer">Escribir al cliente</a>}
            {order.status !== "cancelled" && <button type="button" className="adm-btn is-danger-outline" onClick={cancel}>Cancelar pedido…</button>}
          </div>
        </div>
      )}
    </li>
  );
}

export default function Orders({ initial }: { initial: { q?: string; status?: string } }) {
  const { token, call } = useAdmin();
  const [status, setStatus] = useState<OrderStatus | "">((STATUS.find((s) => s.key === initial.status)?.key as OrderStatus | "") ?? "");
  const [source, setSource] = useState("");
  const [query, setQuery] = useState(initial.q ?? "");
  const [openCode, setOpenCode] = useState<string | null>(null);
  const q = useDebounced(query, 250);
  const orders = useLoad(() => call(() => admin.orders(token, { status, source, q })), [status, source, q]);
  const list = orders.data ?? [];

  // Si llegaste buscando un código exacto (por ejemplo desde «Registrar pedido»), se abre solo.
  useEffect(() => {
    if (initial.q && orders.data?.length === 1) setOpenCode(orders.data[0].code);
  }, [initial.q, orders.data]);

  const replace = (updated: AdminOrder) => orders.setData((current) => current?.map((o) => (o.code === updated.code ? updated : o)));

  return (
    <section>
      <header className="adm-pagehead">
        <div>
          <h1>Pedidos</h1>
          <p className="adm-help">Los que llegan del carrito de la web y los que registras a mano.</p>
        </div>
      </header>

      <div className="adm-chips" role="tablist" aria-label="Estado del pedido">
        {STATUS.map((s) => (
          <button key={s.key} type="button" role="tab" aria-selected={status === s.key} className={status === s.key ? "is-active" : undefined} onClick={() => setStatus(s.key)}>{s.label}</button>
        ))}
      </div>
      <div className="adm-toolbar">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por código, nombre o teléfono" aria-label="Buscar pedido" />
        <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Origen">
          <option value="">Todos los orígenes</option>
          <option value="web">Desde la web</option>
          <option value="admin">Registrados a mano</option>
        </select>
        <span className="adm-count">{list.length} pedido{list.length === 1 ? "" : "s"}</span>
      </div>

      {orders.loading && !orders.data ? (
        <p className="adm-help">Cargando pedidos…</p>
      ) : list.length === 0 ? (
        <Empty title="No hay pedidos con estos filtros">Cuando alguien compre desde la web, o registres uno a mano, aparecerá aquí.</Empty>
      ) : (
        <ul className="adm-orders">
          {list.map((o) => (
            <OrderCard key={o.code} order={o} open={openCode === o.code} onToggle={() => setOpenCode((c) => (c === o.code ? null : o.code))} onChanged={replace} />
          ))}
        </ul>
      )}
    </section>
  );
}
