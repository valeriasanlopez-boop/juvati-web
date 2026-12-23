import { QtyField } from "./components/QtyField";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { track } from "./analytics";
import { ApiError, apiEnabled, createOrder } from "./api";
import { findProduct, formatCOP, loadCatalog, useCatalog, whatsappLink } from "./catalog";

// Carrito del visitante. Guarda ids y cantidades en el navegador. Al pulsar "Comprar" crea el pedido en
// la API (si está configurada) y abre WhatsApp con el resumen para concretar la compra por ahí.
type Lines = Record<number, number>;

interface CartValue {
  lines: Lines;
  count: number;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Suma una unidad. Por defecto abre el carrito; con `openCart` en false solo suma. */
  add: (id: number, openCart?: boolean, qty?: number) => void;
  setQty: (id: number, qty: number) => void;
  clear: () => void;
}

const STORAGE_KEY = "juvati.cart.v2";
const CartContext = createContext<CartValue | null>(null);

function load(): Lines {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Lines) : {};
  } catch {
    return {};
  }
}

/** Tope de unidades por producto: el stock disponible si hay control, o un máximo razonable. */
const maxFor = (id: number) => {
  const stock = findProduct(id)?.stock;
  return typeof stock === "number" ? stock : 9999;
};

export function CartProvider({ children }: { children: ReactNode }) {
  // El HTML generado al compilar siempre trae el carrito vacío; el guardado se lee justo después de montar.
  const [lines, setLines] = useState<Lines>({});
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setLines(load());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* el almacenamiento puede estar bloqueado; el carrito sigue en memoria */
    }
  }, [lines, loaded]);

  const add = useCallback((id: number, openCart = true, qty = 1) => {
    const product = findProduct(id);
    track("add_to_cart", {
      currency: "COP",
      value: (product?.price ?? 0) * Math.max(1, qty),
      items: [{ item_id: String(id), item_name: product?.name ?? String(id), price: product?.price ?? 0, quantity: Math.max(1, qty) }],
    });
    setLines((current) => ({ ...current, [id]: Math.min((current[id] ?? 0) + Math.max(1, qty), maxFor(id)) }));
    if (openCart) setOpen(true);
  }, []);

  const setQty = useCallback((id: number, qty: number) => {
    setLines((current) => {
      const next = { ...current };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(qty, maxFor(id));
      return next;
    });
  }, []);

  const clear = useCallback(() => setLines({}), []);

  const value = useMemo<CartValue>(
    () => ({ lines, count: Object.values(lines).reduce((sum, qty) => sum + qty, 0), open, setOpen, add, setQty, clear }),
    [lines, open, add, setQty, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de CartProvider");
  return ctx;
}

interface Line {
  id: number;
  name: string;
  image: string;
  price: number;
  qty: number;
  stock: number | null | undefined;
  unavailable: boolean;
}

/** Mensaje de respaldo cuando la API no responde: mismo formato que el que arma el servidor. */
function localMessage(lines: Line[], total: number) {
  const rows = lines.map((l) => `• ${l.qty} × ${l.name}  (${formatCOP(l.price)})`);
  return ["Hola Juvatí, quiero hacer este pedido:", "", ...rows, "", `Total de referencia: ${formatCOP(total)}`, "", "¿Me confirman disponibilidad, tiempos y forma de pago?"].join("\n");
}

export function CartDrawer() {
  useCatalog();
  const { lines, count, open, setOpen, setQty, clear } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ code: string | null; url: string } | null>(null);

  const entries: Line[] = Object.entries(lines).flatMap(([id, qty]) => {
    const product = findProduct(Number(id));
    return product
      ? [{ id: product.id, name: product.name, image: product.image, price: product.price, qty, stock: product.stock, unavailable: product.available === false }]
      : [];
  });
  const total = entries.reduce((sum, line) => sum + line.price * line.qty, 0);
  const blocked = entries.some((line) => line.unavailable);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) {
      setError("");
      setSent(null);
    }
  }, [open]);

  async function buy() {
    setError("");
    setBusy(true);
    // La pestaña se abre ya, dentro del clic, para que el navegador no la bloquee tras la espera de la API.
    const popup = window.open("", "_blank");
    let url = whatsappLink(localMessage(entries, total));
    let code: string | null = null;
    try {
      if (apiEnabled) {
        const order = await createOrder(entries.map((l) => ({ product_id: l.id, qty: l.qty })));
        code = order.code;
        url = order.whatsapp_url ?? url;
      }
    } catch (failure) {
      // Si el pedido no es válido (agotado, retirado) no se envía nada y se actualiza el catálogo.
      if (failure instanceof ApiError && (failure.status === 409 || failure.status === 404)) {
        popup?.close();
        setError(failure.message);
        setBusy(false);
        void loadCatalog();
        return;
      }
      // Cualquier otro fallo (sin conexión, servidor caído): el pedido igual sale por WhatsApp.
    }
    track("generate_lead", { source: "carrito", currency: "COP", value: total, order_code: code ?? "" });
    if (popup) popup.location.href = url;
    else window.location.href = url;
    clear();
    setSent({ code, url });
    setBusy(false);
  }

  return (
    <>
      <div className={`scrim${open ? " is-open" : ""}`} onClick={() => setOpen(false)} aria-hidden="true" />
      <aside className={`drawer${open ? " is-open" : ""}`} aria-label="Carrito" aria-hidden={!open}>
        <header className="drawer__head">
          <h2>Tu carrito ({count})</h2>
          <button type="button" onClick={() => setOpen(false)}>
            Cerrar
          </button>
        </header>

        {sent ? (
          <div className="drawer__sent">
            <h3>Pedido enviado</h3>
            <p>
              {sent.code ? `Tu pedido ${sent.code} ya salió` : "Tu pedido ya salió"} hacia WhatsApp. Termina la
              conversación allí para confirmar disponibilidad y forma de pago.
            </p>
            <a className="btn btn--plum" href={sent.url} target="_blank" rel="noreferrer">
              Abrir WhatsApp otra vez
            </a>
          </div>
        ) : entries.length === 0 ? (
          <p className="drawer__empty">
            Aún no has agregado productos. Elige del catálogo y envía tu pedido completo por WhatsApp en un solo paso.
          </p>
        ) : (
          <>
            <ul className="drawer__lines">
              {entries.map((line) => (
                <li key={line.id}>
                  <img src={line.image} alt="" loading="lazy" />
                  <div>
                    <p className="drawer__name">{line.name}</p>
                    <p className="drawer__price">
                      {line.unavailable ? "Agotado" : `${formatCOP(line.price)} c/u`}
                    </p>
                    <QtyField
                      value={line.qty}
                      onChange={(n) => setQty(line.id, n)}
                      min={1}
                      max={typeof line.stock === "number" ? Math.max(1, line.stock) : 9999}
                      label={`Cantidad de ${line.name}`}
                    >
                      <button type="button" className="qty__trash" onClick={() => setQty(line.id, 0)} aria-label={`Quitar ${line.name} del carrito`} title="Quitar del carrito">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                        </svg>
                      </button>
                    </QtyField>
                  </div>
                  <p className="drawer__sub">{formatCOP(line.price * line.qty)}</p>
                </li>
              ))}
            </ul>
            <footer className="drawer__foot">
              <p className="drawer__total">
                <span>Total de referencia</span>
                <strong>{formatCOP(total)}</strong>
              </p>
              <p className="drawer__hint">
                Los pedidos mayoristas parten de 24 unidades. El valor final y el pago los confirmamos por WhatsApp.
              </p>
              {error && (
                <p className="drawer__error" role="alert">
                  {error}
                </p>
              )}
              {blocked && <p className="drawer__error">Quita los productos agotados para continuar.</p>}
              <button type="button" className="btn btn--plum" onClick={buy} disabled={busy || blocked}>
                {busy ? "Enviando…" : "Comprar por WhatsApp"}
              </button>
              <button type="button" className="drawer__clear" onClick={clear}>
                Vaciar carrito
              </button>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}
