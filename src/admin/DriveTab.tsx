import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { admin } from "../api";
import { DrivePicker } from "./DrivePicker";
import { useAdmin, useLoad } from "./ui";

export default function DriveTab() {
  const { token, call, notify, confirm } = useAdmin();
  const info = useLoad(() => call(() => admin.driveStatus(token)), []);
  const [params, setParams] = useSearchParams();
  const status = info.data;
  const [browsing, setBrowsing] = useState(false);

  // Retorno desde Google: /admin?s=imagenes&drive=ok
  useEffect(() => {
    const result = params.get("drive");
    if (!result) return;
    notify(result === "ok" ? "ok" : "error", result === "ok" ? "Google Drive conectado" : `No se pudo conectar Drive: ${params.get("motivo") ?? "error desconocido"}`);
    const next = new URLSearchParams(params);
    next.delete("drive");
    next.delete("motivo");
    setParams(next, { replace: true });
    info.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function connect() {
    const result = await call(() => admin.driveConnect(token));
    if (result) window.location.href = result.auth_url;
  }

  async function disconnect() {
    const ok = await confirm({ title: "Desconectar Google Drive", body: <p>Las imágenes ya subidas siguen en tu Drive y en la tienda. Solo dejarás de poder subir nuevas hasta volver a conectar.</p>, confirmLabel: "Desconectar", danger: true });
    if (ok && (await call(() => admin.driveDisconnect(token)))) {
      notify("ok", "Drive desconectado");
      info.reload();
    }
  }

  const copy = async (text: string) => {
    await navigator.clipboard?.writeText(text).catch(() => undefined);
    notify("ok", "Copiado");
  };

  return (
    <section>
      <header className="adm-pagehead">
        <div>
          <h1>Imágenes (Google Drive)</h1>
          <p className="adm-help">Las fotos nuevas se guardan en una carpeta propia de tu Drive, con acceso por enlace.</p>
        </div>
      </header>

      {!status ? (
        <p className="adm-help">Consultando…</p>
      ) : (
        <div className="adm-card adm-drive">
          {!status.configured ? (
            <p className="adm-error">Faltan ID_GOOGLE_CLIENT y SECRET_GOOGLE_CLIENT en el servidor.</p>
          ) : status.connected ? (
            <>
              <p><span className="adm-pill is-ok">Conectado</span> {status.email ?? ""}</p>
              {status.can_browse ? (
                <p className="adm-help">Puedes usar cualquier imagen o video de tu Drive, con sus mismas carpetas. Las fotos que subas desde aquí van a «Juvatí - Imágenes». Al elegir un archivo se deja accesible por enlace.</p>
              ) : (
                <p className="adm-callout">Esta conexión es antigua y no puede ver tus carpetas. Desconecta y vuelve a conectar para dar el permiso de lectura.</p>
              )}
              <div className="adm-row">
                {status.can_browse && <button type="button" className="adm-btn is-primary" onClick={() => setBrowsing(true)}>Explorar mi Drive</button>}
                <button type="button" className="adm-btn" onClick={disconnect}>Desconectar</button>
              </div>
              {browsing && <DrivePicker onClose={() => setBrowsing(false)} />}
            </>
          ) : (
            <>
              <p><span className="adm-pill is-low">Sin conectar</span></p>
              {status.dev_storage && <p className="adm-callout">Mientras tanto, en modo local las fotos que subas se guardan en tu computador (carpeta <code>uploads</code>) para que puedas probar.</p>}
              <div className="adm-row"><button type="button" className="adm-btn is-primary" onClick={connect}>Conectar Google Drive</button></div>

              <h4>Si Google muestra «Error 400: redirect_uri_mismatch»</h4>
              <p className="adm-help">Google no tiene autorizada esta dirección de retorno. Agrégala exactamente así:</p>
              <div className="adm-copy">
                <code>{status.redirect_uri}</code>
                <button type="button" className="adm-btn is-small" onClick={() => copy(status.redirect_uri)}>Copiar</button>
              </div>
              <ol className="adm-steps">
                <li>Abre <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer">Credenciales en Google Cloud</a> y entra al ID de cliente OAuth de la tienda.</li>
                <li>Verifica que el tipo sea <b>Aplicación web</b>.</li>
                <li>En <b>URI de redireccionamiento autorizados</b> pulsa «Agregar URI», pega la dirección de arriba y guarda.</li>
                <li>Espera unos minutos y vuelve a pulsar «Conectar Google Drive».</li>
                <li>Habilita la <b>Google Drive API</b> y, si la app está en modo «Pruebas», agrega tu correo como usuario de prueba.</li>
              </ol>
            </>
          )}
        </div>
      )}
    </section>
  );
}
