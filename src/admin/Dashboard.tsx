import { useState } from "react";
import { admin } from "../api";
import type { AdminOrder, AdminProduct } from "../api";
import { formatCOP } from "../catalog";
import { Empty, StockPill, Thumb, dateTime, useAdmin, useLoad } from "./ui";

function Stat({ label, value, hint, tone, onClick }: { label: string; value: string | number; hint?: string; tone?: "warn" | "bad" | "good"; onClick?: () => void }) {
  return (
    <button type="button" className={`adm-stat${tone ? ` is-${tone}` : ""}`} onClick={onClick}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </button>
  );
}

function RestockRow({ product, onDone }: { product: AdminProduct; onDone: () => void }) {
  const { token, call, notify } = useAdmin();
  const [qty, setQty] = useState("");
  async function add() {
    const n = Number(qty);
    if (!Number.isInteger(n) || n <= 0) {
      notify("error", "Escribe cuántas unidades llegaron (un número mayor que 0).");
      return;
    }
    if (await call(() => admin.stock(token, product.id, { delta: n, reason: "Reposición", kind: "entrada" }))) {
      notify("ok", `+${n} para «${product.name}»`);
      setQty("");
      onDone();
    }
  }
  return (
    <li>
      <Thumb src={product.image} size={44} />
      <div>
        <b>{product.name}</b>
        <small>{product.variant_label}</small>
      </div>
      <StockPill status={product.stock_status} stock={product.stock} />
      <span className="adm-inline">
        <input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="+ cant." aria-label={`Unidades que llegaron de ${product.name}`} />
        <button type="button" className="adm-btn is-small" onClick={add}>Entró</button>
      </span>
    </li>
  );
}

export default function Dashboard() {
  const { token, call, notify, go, refreshSummary } = useAdmin();
  const summary = useLoad(() => call(() => admin.summary(token)), []);
  const pending = useLoad(() => call(() => admin.orders(token, { status: "pending" })), []);
  const s = summary.data;

  const refresh = () => {
    summary.reload();
    pending.reload();
    refreshSummary();
  };

  async function confirmOrder(order: AdminOrder) {
    if (await call(() => admin.orderAction(token, order.code, "confirm"))) {
      notify("ok", `${order.code} confirmado: inventario descontado`);
      refresh();
    }
  }

  if (!s) return <p className="adm-help">{summary.loading ? "Cargando resumen…" : "No se pudo cargar el resumen."}</p>;

  return (
    <section>
      <header className="adm-pagehead">
        <div>
          <h1>Resumen</h1>
          <p className="adm-help">Lo que necesita tu atención hoy.</p>
        </div>
        <div className="adm-row">
          <button type="button" className="adm-btn" onClick={() => go("productos", { nuevo: "1" })}>+ Nuevo producto</button>
          <button type="button" className="adm-btn is-primary" onClick={() => go("registrar")}>Registrar pedido</button>
        </div>
      </header>

      <div className="adm-stats">
        <Stat label="Pedidos por confirmar" value={s.orders.pending} hint={s.orders.pending ? formatCOP(s.orders.pending_value) : "Todo al día"} tone={s.orders.pending ? "warn" : "good"} onClick={() => go("pedidos", { estado: "pending" })} />
        <Stat label="Agotados" value={s.products.out_of_stock} hint="Se muestran como «Agotado»" tone={s.products.out_of_stock ? "bad" : "good"} onClick={() => go("productos", { estado: "out" })} />
        <Stat label="Pocas unidades" value={s.products.low_stock} hint="Por debajo de su aviso" tone={s.products.low_stock ? "warn" : "good"} onClick={() => go("productos", { estado: "low" })} />
        <Stat label="Ventas del mes" value={formatCOP(s.orders.month_sales)} hint={`${s.orders.month_count} pedido${s.orders.month_count === 1 ? "" : "s"} confirmado${s.orders.month_count === 1 ? "" : "s"}`} onClick={() => go("pedidos", { estado: "confirmed" })} />
        <Stat label="Por cobrar" value={formatCOP(s.orders.receivable)} hint="Saldos pendientes de pedidos confirmados" tone={s.orders.receivable ? "warn" : undefined} onClick={() => go("pedidos")} />
        <Stat label="Productos en la tienda" value={s.products.visible} hint={`${s.products.hidden} ocultos · ${s.products.tracked} con inventario`} onClick={() => go("productos")} />
      </div>

      <div className="adm-dash">
        <section className="adm-card">
          <h3>Necesitan reposición</h3>
          {s.restock.length === 0 ? (
            <Empty title="Nada por reponer">Los productos con control de inventario están por encima de su aviso.</Empty>
          ) : (
            <ul className="adm-restock">
              {s.restock.map((p) => <RestockRow key={p.id} product={p} onDone={refresh} />)}
            </ul>
          )}
        </section>

        <section className="adm-card">
          <h3>Pedidos por confirmar</h3>
          {!pending.data || pending.data.length === 0 ? (
            <Empty title="No hay pedidos pendientes">Los del carrito de la web y los que dejes pendientes aparecen aquí.</Empty>
          ) : (
            <ul className="adm-pendinglist">
              {pending.data.slice(0, 6).map((o) => (
                <li key={o.code}>
                  <div>
                    <b>{o.code}</b> · {o.customer.name || "Pedido de la web"}
                    <small>{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</small>
                  </div>
                  <strong>{formatCOP(o.total)}</strong>
                  <button type="button" className="adm-btn is-small is-primary" onClick={() => confirmOrder(o)}>Confirmar</button>
                  <button type="button" className="adm-link" onClick={() => go("pedidos", { q: o.code })}>Ver</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="adm-card">
        <h3>Últimos movimientos de inventario</h3>
        {s.movements.length === 0 ? (
          <p className="adm-help">Todavía no hay movimientos.</p>
        ) : (
          <ul className="adm-history is-wide">
            {s.movements.map((m, i) => (
              <li key={i}>
                <b className={m.delta >= 0 ? "is-plus" : "is-minus"}>{m.delta > 0 ? `+${m.delta}` : m.delta}</b>
                <span>{m.product_name} <em>· {m.reason}{m.order_code ? ` · ${m.order_code}` : ""}</em></span>
                <small>{m.balance !== null && `Quedaron ${m.balance} · `}{dateTime(m.at)}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
