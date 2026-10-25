import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { admin, adminLogin, ApiError, apiEnabled } from "../api";
import type { SessionInfo, Summary } from "../api";
import Dashboard from "../admin/Dashboard";
import DriveTab from "../admin/DriveTab";
import Families from "../admin/Families";
import NewOrder from "../admin/NewOrder";
import Orders from "../admin/Orders";
import Products from "../admin/Products";
import { AdminProvider, ToastStack, useConfirm, useToasts } from "../admin/ui";
import type { AdminContext, Tab } from "../admin/ui";
import "../admin/admin.css";

const TOKEN_KEY = "juvati.admin.token";

// La sesión vive solo en esta pestaña: al cerrarla hay que volver a entrar con la clave maestra.
const readToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
const writeToken = (token: string | null) => {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* sin almacenamiento: la sesión dura mientras la página siga abierta */
  }
};

/** Evita que buscadores indexen la página de administración. */
function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    const previous = document.title;
    document.title = "Administración | Juvatí";
    return () => {
      meta.remove();
      document.title = previous;
    };
  }, []);
}

// ------------------------------------------------------------------ inicio de sesión

/** Convierte cualquier fallo del inicio de sesión en un aviso claro para quien está entrando. */
function loginMessage(error: unknown): { text: string; lockedFor?: number } {
  if (!(error instanceof ApiError)) return { text: "Ocurrió un error inesperado. Inténtalo de nuevo." };
  const { code, message, attempts_left: left, retry_after: retry } = error.detail;
  switch (code) {
    case "empty_key":
      return { text: "No hay nada escrito. Escribe la clave maestra." };
    case "wrong_key":
      return { text: `La clave es incorrecta. Te quedan ${left} ${left === 1 ? "intento" : "intentos"}.` };
    case "locked":
      return { text: message ?? "Demasiados intentos. El acceso está bloqueado por un rato.", lockedFor: retry ?? 900 };
    case "not_configured":
      return { text: "El servidor no tiene configurado el acceso de administración. Revisa su configuración." };
    default:
      return error.status === 0
        ? { text: "No se pudo conectar con el servidor. Comprueba tu conexión o que la API esté encendida." }
        : { text: message ?? `Error ${error.status}. Inténtalo de nuevo.` };
  }
}

function Login({ onLogin, flash, keySource }: { onLogin: (token: string) => void; flash: string; keySource: SessionInfo["key_source"] }) {
  const [key, setKey] = useState("");
  const [message, setMessage] = useState(flash);
  const [lockedFor, setLockedFor] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (lockedFor <= 0) return;
    const timer = window.setInterval(() => setLockedFor((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [lockedFor]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || lockedFor > 0) return;
    // El aviso de "nada escrito" sale aquí mismo, sin molestar al servidor ni gastar un intento.
    if (key.trim() === "") {
      setMessage("No hay nada escrito. Escribe la clave maestra.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { token } = await adminLogin(key);
      writeToken(token);
      onLogin(token);
    } catch (error) {
      const result = loginMessage(error);
      setMessage(result.text);
      if (result.lockedFor) setLockedFor(result.lockedFor);
      setKey("");
    } finally {
      setBusy(false);
    }
  }

  const minutes = Math.floor(lockedFor / 60);
  const seconds = String(lockedFor % 60).padStart(2, "0");

  return (
    <main className="adm-login">
      <form onSubmit={submit} noValidate>
        <Link className="wordmark" to="/" aria-label="Volver al sitio">
          Juvatí
        </Link>
        <h1>Administración</h1>
        <label>
          <span>Clave maestra</span>
          <input
            type="password"
            value={key}
            onChange={(event) => {
              setKey(event.target.value);
              if (lockedFor === 0) setMessage("");
            }}
            autoComplete="current-password"
            autoFocus
            disabled={lockedFor > 0}
            aria-invalid={message !== "" && lockedFor === 0}
          />
        </label>
        {message && (
          <p className="adm-error" role="alert">
            {message}
            {lockedFor > 0 && ` Vuelve a intentarlo en ${minutes}:${seconds}.`}
          </p>
        )}
        <button className="btn btn--plum" type="submit" disabled={busy || lockedFor > 0}>
          {busy ? "Entrando…" : lockedFor > 0 ? `Bloqueado ${minutes}:${seconds}` : "Entrar"}
        </button>
        <p className="adm-muted">Tras varios intentos fallidos el acceso se bloquea unos minutos.</p>
        {keySource === "generated" && (
          <p className="adm-muted">
            Este servidor generó la clave automáticamente la primera vez. Está en los registros (logs) del servidor, donde se
            mostró una sola vez.
          </p>
        )}
      </form>
    </main>
  );
}

// ------------------------------------------------------------------ panel

const TABS: { key: Tab; label: string }[] = [
  { key: "resumen", label: "Resumen" },
  { key: "productos", label: "Productos" },
  { key: "familias", label: "Colecciones" },
  { key: "registrar", label: "Registrar pedido" },
  { key: "pedidos", label: "Pedidos" },
  { key: "imagenes", label: "Imágenes" },
];

function Shell({ token, localMode, onLogout }: { token: string | null; localMode: boolean; onLogout: (reason?: "expired") => void }) {
  const [params, setParams] = useSearchParams();
  const { toasts, notify, dismiss } = useToasts();
  const { confirm, dialog } = useConfirm();
  const [summary, setSummary] = useState<Summary | undefined>();

  // Al volver de Google tras conectar Drive la URL trae ?drive=ok; se muestra esa pestaña.
  const requested = params.get("drive") ? "imagenes" : (params.get("s") as Tab | null);
  const tab: Tab = TABS.some((t) => t.key === requested) ? (requested as Tab) : "resumen";

  const go = useCallback(
    (next: Tab, extra: Record<string, string> = {}) => {
      setParams({ s: next, ...extra });
      window.scrollTo({ top: 0 });
    },
    [setParams],
  );

  // Cualquier llamada que devuelva 401 cierra la sesión; el resto de errores se muestran como aviso.
  const call = useCallback<AdminContext["call"]>(
    async (run) => {
      try {
        return await run();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401 && !localMode) {
          writeToken(null);
          onLogout("expired");
        } else {
          notify("error", error instanceof ApiError ? (error.status === 0 ? "No se pudo conectar con el servidor. Revisa que la API esté encendida." : error.message) : "Ocurrió un error inesperado");
        }
        return undefined;
      }
    },
    [notify, onLogout, localMode],
  );

  const refreshSummary = useCallback(() => {
    admin.summary(token).then(setSummary).catch(() => undefined);
  }, [token]);
  useEffect(refreshSummary, [refreshSummary]);

  const ctx = useMemo<AdminContext>(() => ({ token, call, notify, confirm, go, refreshSummary }), [token, call, notify, confirm, go, refreshSummary]);

  const badge = (key: Tab) => {
    if (!summary) return 0;
    if (key === "pedidos") return summary.orders.pending;
    if (key === "productos") return summary.products.out_of_stock + summary.products.low_stock;
    return 0;
  };
  const initial = { status: params.get("estado") ?? undefined, family: params.get("familia") ?? undefined, q: params.get("q") ?? undefined, nuevo: params.get("nuevo") ?? undefined };

  return (
    <AdminProvider value={ctx}>
      <div className="adm">
        <header className="adm-top">
          <Link className="wordmark" to="/" aria-label="Volver a la tienda">Juvatí</Link>
          <nav aria-label="Secciones de administración">
            {TABS.map((t) => (
              <button key={t.key} type="button" className={tab === t.key ? "is-active" : undefined} aria-current={tab === t.key ? "page" : undefined} onClick={() => go(t.key)}>
                {t.label}
                {badge(t.key) > 0 && <b className="adm-badge" aria-label={`${badge(t.key)} por revisar`}>{badge(t.key)}</b>}
              </button>
            ))}
          </nav>
          <div className="adm-top__end">
            <a className="adm-link" href="/" target="_blank" rel="noreferrer">Ver tienda ↗</a>
            {!localMode && (
              <button type="button" className="adm-link" onClick={() => { writeToken(null); onLogout(); }}>Salir</button>
            )}
          </div>
        </header>

        {localMode && (
          <p className="adm-banner" role="note">Modo local: aquí no se pide la clave maestra. En la nube, /admin siempre la exige.</p>
        )}

        <main className="adm-main" key={params.toString()}>
          {tab === "resumen" && <Dashboard />}
          {tab === "productos" && <Products initial={initial} />}
          {tab === "familias" && <Families />}
          {tab === "registrar" && <NewOrder />}
          {tab === "pedidos" && <Orders initial={initial} />}
          {tab === "imagenes" && <DriveTab />}
        </main>
      </div>
      <ToastStack toasts={toasts} onDismiss={dismiss} />
      {dialog}
    </AdminProvider>
  );
}

type Gate = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; info: SessionInfo };

export default function Admin() {
  useNoIndex();
  const [token, setToken] = useState<string | null>(readToken);
  const [gate, setGate] = useState<Gate>({ status: "loading" });
  const [flash, setFlash] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Antes de nada se le pregunta a la API si debe pedir clave: en local no, en la nube siempre.
  useEffect(() => {
    if (!apiEnabled) return;
    let cancelled = false;
    setGate({ status: "loading" });
    admin
      .session()
      .then((info) => !cancelled && setGate({ status: "ready", info }))
      .catch((error: unknown) => {
        if (cancelled) return;
        const result = loginMessage(error);
        setGate({ status: "error", message: result.text });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const logout = (reason?: "expired") => {
    setToken(null);
    setFlash(reason === "expired" ? "Tu sesión expiró. Vuelve a entrar con la clave maestra." : "");
  };

  if (!apiEnabled) {
    return (
      <main className="adm-login">
        <div>
          <h1>Administración</h1>
          <p className="adm-muted">
            La API no está configurada en esta versión de la web. Define <code>VITE_API_URL</code> y vuelve a desplegar.
          </p>
          <Link to="/">Volver al sitio</Link>
        </div>
      </main>
    );
  }
  if (gate.status === "loading") {
    return (
      <main className="adm-login">
        <p className="adm-muted">Conectando con el servidor…</p>
      </main>
    );
  }
  if (gate.status === "error") {
    return (
      <main className="adm-login">
        <div>
          <h1>Administración</h1>
          <p className="adm-error" role="alert">
            {gate.message}
          </p>
          <button type="button" className="btn btn--plum" onClick={() => setAttempt((n) => n + 1)}>
            Reintentar
          </button>
        </div>
      </main>
    );
  }
  if (!gate.info.auth_required) return <Shell token={null} localMode onLogout={logout} />;
  return token ? (
    <Shell token={token} localMode={false} onLogout={logout} />
  ) : (
    <Login onLogin={setToken} flash={flash} keySource={gate.info.key_source} />
  );
}
