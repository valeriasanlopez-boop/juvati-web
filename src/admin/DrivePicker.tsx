import { useEffect, useState } from "react";
import { admin } from "../api";
import type { DriveItem, DriveListing, DriveSelection } from "../api";
import { useAdmin } from "./ui";

const ROOT = "root";

/** Explorador de Google Drive: muestra las mismas carpetas del Drive y solo sus imágenes o videos. */
export function DrivePicker({
  kind = "all",
  onPick,
  onPickMany,
  onClose,
}: {
  kind?: "all" | "image" | "video";
  /** Sin `onPick`, el explorador solo sirve para mirar y copiar el enlace. */
  onPick?: (file: DriveSelection) => void;
  /** Selección múltiple: se marcan varias y se confirman juntas. */
  onPickMany?: (files: DriveSelection[]) => void;
  onClose: () => void;
}) {
  const { token, call, notify } = useAdmin();
  const [folder, setFolder] = useState(ROOT);
  const [listing, setListing] = useState<DriveListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [marked, setMarked] = useState<DriveItem[]>([]);
  const multiple = Boolean(onPickMany);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    void call(() => admin.driveBrowse(token, folder, kind)).then((data) => {
      if (!alive) return;
      if (data) setListing(data);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder, kind, token]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function confirmMany() {
    if (!onPickMany || !marked.length) return;
    setBusy("many");
    const done: DriveSelection[] = [];
    for (const item of marked) {
      const file = await call(() => admin.driveSelect(token, item.id));
      if (file) done.push(file);
    }
    setBusy(null);
    if (done.length) onPickMany(done);
  }

  async function choose(item: DriveItem) {
    if (multiple) {
      setMarked((current) => (current.some((m) => m.id === item.id) ? current.filter((m) => m.id !== item.id) : [...current, item]));
      return;
    }
    setBusy(item.id);
    const file = await call(() => admin.driveSelect(token, item.id));
    setBusy(null);
    if (!file) return;
    if (onPick) {
      onPick(file);
    } else {
      await navigator.clipboard?.writeText(file.url).catch(() => undefined);
      notify("ok", "Enlace copiado");
    }
  }

  const folders = listing?.items.filter((item) => item.kind === "folder") ?? [];
  const files = listing?.items.filter((item) => item.kind !== "folder") ?? [];

  return (
    <div className="adm-modal" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="adm-modal__box adm-picker" role="dialog" aria-modal="true" aria-label="Elegir desde Google Drive">
        <div className="adm-picker__head">
          <h2>Mi Google Drive</h2>
          <button type="button" className="adm-btn is-quiet" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <nav className="adm-picker__trail" aria-label="Ruta">
          <button type="button" className="adm-link" onClick={() => setFolder(ROOT)}>
            Mi unidad
          </button>
          <button type="button" className="adm-link" onClick={() => setFolder("shared")}>
            Compartidos conmigo
          </button>
          {listing?.trail.map((step) => (
            <span key={step.id}>
              {" / "}
              <button type="button" className="adm-link" onClick={() => setFolder(step.id)}>
                {step.name}
              </button>
            </span>
          ))}
        </nav>

        <div className="adm-picker__body">
          {loading && <p className="adm-help">Leyendo tu Drive…</p>}
          {!loading && listing && !listing.items.length && <p className="adm-help">Esta carpeta no tiene subcarpetas, imágenes ni videos.</p>}
          {!loading && folders.length > 0 && (
            <ul className="adm-picker__folders">
              {folders.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => setFolder(item.id)}>
                    <span aria-hidden>📁</span> {item.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!loading && files.length > 0 && (
            <ul className="adm-picker__grid">
              {files.map((item) => (
                <li key={item.id}>
                  <button type="button" disabled={busy !== null} onClick={() => choose(item)} title={item.name} aria-pressed={multiple ? marked.some((m) => m.id === item.id) : undefined} className={marked.some((m) => m.id === item.id) ? "is-marked" : undefined}>
                    <span className="adm-picker__thumb">
                      {item.thumb ? <img src={item.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span>{item.kind === "video" ? "Video" : "Imagen"}</span>}
                      {item.kind === "video" && <em>Video</em>}
                      {busy === item.id && <b>Preparando…</b>}
                      {marked.some((m) => m.id === item.id) && <i>{marked.findIndex((m) => m.id === item.id) + 1}</i>}
                    </span>
                    <span className="adm-picker__name">{item.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {listing?.truncated && <p className="adm-help">Hay más archivos de los que se muestran. Entra a una subcarpeta para verlos.</p>}
        </div>

        {multiple && (
          <div className="adm-row adm-picker__confirm">
            <span className="adm-help">{marked.length ? `${marked.length} seleccionadas, en el orden en que las marcaste` : "Toca las fotos que quieras usar"}</span>
            <button type="button" className="adm-btn is-primary" disabled={!marked.length || busy !== null} onClick={confirmMany}>
              {busy === "many" ? "Preparando…" : marked.length ? `Usar ${marked.length} ${marked.length === 1 ? "foto" : "fotos"}` : "Usar fotos"}
            </button>
          </div>
        )}
        <p className="adm-help">
          {multiple || onPick ? "Al elegir un archivo se deja accesible por enlace para mostrarlo en la tienda." : "Pulsa un archivo para copiar su enlace; queda accesible por enlace."}
        </p>
      </div>
    </div>
  );
}
