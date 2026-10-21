import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ApiError } from "../api";
import type { StockStatus } from "../api";

// ------------------------------------------------------------------ contexto del panel

export type Tab = "resumen" | "productos" | "familias" | "registrar" | "pedidos" | "imagenes";

export interface ConfirmOptions {
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  /** Si se indica, la persona debe escribir este texto para poder confirmar (acciones irreversibles). */
  typeToConfirm?: string;
}

export interface AdminContext {
  token: string | null;
  /** Ejecuta una llamada a la API: avisa de los errores y, si la sesión caducó, vuelve al inicio de sesión. */
  call: <T>(run: () => Promise<T>) => Promise<T | undefined>;
  notify: (kind: "ok" | "error", text: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  go: (tab: Tab, params?: Record<string, string>) => void;
  /** Vuelve a pedir los contadores de la barra superior (pedidos pendientes, stock bajo). */
  refreshSummary: () => void;
}

const Ctx = createContext<AdminContext | null>(null);
export const AdminProvider = Ctx.Provider;

export function useAdmin(): AdminContext {
  const value = useContext(Ctx);
  if (!value) throw new Error("useAdmin debe usarse dentro del panel");
  return value;
}

// ------------------------------------------------------------------ avisos (toasts)

export interface Toast {
  id: number;
  kind: "ok" | "error";
  text: string;
}

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);
  const notify = useCallback((kind: Toast["kind"], text: string) => {
    const id = ++counter.current;
    setToasts((list) => [...list.slice(-3), { id, kind, text }]);
    window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), kind === "error" ? 8000 : 4500);
  }, []);
  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  return { toasts, notify, dismiss };
}

export function ToastStack({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="adm-toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`adm-toast is-${toast.kind}`} role={toast.kind === "error" ? "alert" : "status"}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => onDismiss(toast.id)} aria-label="Cerrar aviso">
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ confirmaciones

export function useConfirm() {
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ ...options, resolve })),
    [],
  );
  const dialog = pending ? (
    <ConfirmDialog
      {...pending}
      onClose={(ok) => {
        pending.resolve(ok);
        setPending(null);
      }}
    />
  ) : null;
  return { confirm, dialog };
}

function ConfirmDialog({ title, body, confirmLabel = "Confirmar", danger, typeToConfirm, onClose }: ConfirmOptions & { onClose: (ok: boolean) => void }) {
  const [typed, setTyped] = useState("");
  const ready = !typeToConfirm || typed.trim().toLowerCase() === typeToConfirm.trim().toLowerCase();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="adm-modal" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose(false)}>
      <div className="adm-modal__box" role="alertdialog" aria-modal="true" aria-labelledby="adm-confirm-title">
        <h2 id="adm-confirm-title">{title}</h2>
        {body && <div className="adm-modal__body">{body}</div>}
        {typeToConfirm && (
          <label className="adm-field">
            <span>
              Para confirmar, escribe <strong>{typeToConfirm}</strong>
            </span>
            <input value={typed} onChange={(event) => setTyped(event.target.value)} autoFocus autoComplete="off" />
          </label>
        )}
        <div className="adm-modal__actions">
          <button type="button" className="adm-btn" onClick={() => onClose(false)}>
            Cancelar
          </button>
          <button type="button" className={`adm-btn ${danger ? "is-danger" : "is-primary"}`} disabled={!ready} onClick={() => onClose(true)}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ cajón lateral

export function Drawer({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="adm-drawer-wrap">
      <div className="adm-drawer__scrim" onClick={onClose} aria-hidden="true" />
      <aside className={`adm-drawer${wide ? " is-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="adm-drawer__head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="adm-iconbtn" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </header>
        <div className="adm-drawer__body">{children}</div>
        {footer && <footer className="adm-drawer__foot">{footer}</footer>}
      </aside>
    </div>
  );
}

// ------------------------------------------------------------------ piezas pequeñas

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`adm-switch${checked ? " is-on" : ""}`}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

const STOCK_LABEL: Record<StockStatus, string> = {
  untracked: "Sin control",
  ok: "En stock",
  low: "Pocas unidades",
  out: "Agotado",
};

export function StockPill({ status, stock, hidden }: { status: StockStatus; stock: number | null; hidden?: boolean }) {
  if (hidden) return <span className="adm-pill is-hidden">Oculto</span>;
  return (
    <span className={`adm-pill is-${status}`}>
      {STOCK_LABEL[status]}
      {stock !== null && status !== "out" ? ` · ${stock}` : ""}
    </span>
  );
}

export function Thumb({ src, size = 48, alt = "" }: { src: string; size?: number; alt?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <span className="adm-thumb" style={{ width: size, height: size }}>
      {src && !failed ? <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} /> : <i aria-hidden="true">{failed ? "!" : "·"}</i>}
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="adm-empty">
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}

export function useDebounced<T>(value: T, ms = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** Hace una petición al montar (o cuando cambia `deps`) y entrega los datos con un `reload`. */
export function useLoad<T>(load: () => Promise<T | undefined>, deps: unknown[]) {
  const [data, setData] = useState<T | undefined>();
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    load().then((value) => {
      if (!cancelled) {
        if (value !== undefined) setData(value);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  return useMemo(() => ({ data, setData, loading, reload }), [data, loading, reload]);
}

export const digits = (value: string) => value.replace(/\D/g, "");

/** Número de WhatsApp colombiano: 10 dígitos que empiezan por 3 se completan con el 57. */
export function waNumber(phone: string): string | null {
  const d = digits(phone);
  if (d.length === 10 && d.startsWith("3")) return `57${d}`;
  if (d.length >= 11 && d.length <= 15) return d;
  return null;
}

export const dateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

export function errorText(error: unknown): string {
  return error instanceof ApiError ? error.message : "Ocurrió un error inesperado";
}
