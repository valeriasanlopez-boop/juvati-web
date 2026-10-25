import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/** Selector de cantidad: − y + para ajustes cortos; al tocar el número se abre un teclado numérico. */
export function QtyField({
  value,
  onChange,
  onConfirm,
  min = 1,
  max = 9999,
  label = "Cantidad",
  className = "",
  children,
}: {
  value: number;
  onChange: (value: number) => void;
  /** Si se da, «OK» del teclado confirma la cantidad con esta acción (p. ej. agregarla al carrito). */
  onConfirm?: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
  className?: string;
  /** Acciones extra al lado, como la papelera del carrito. */
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const shown = draft === "" ? String(value) : draft;

  const press = (digit: string) => setDraft((d) => (d.length >= String(max).length ? d : d === "0" ? digit : d + digit));
  const commit = () => {
    const n = clamp(draft === "" ? value : Number(draft));
    if (onConfirm) onConfirm(n);
    else if (draft !== "") onChange(n);
    setOpen(false);
  };

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"];

  return (
    <div className={`qty ${className}`.trim()} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(clamp(value - 1))} disabled={value <= min} aria-label="Una menos">
        −
      </button>
      <button
        type="button"
        className="qty__num"
        onClick={() => {
          setDraft("");
          setOpen(true);
        }}
        aria-label={`${label}: ${value}. Toca para escribir otra cantidad`}
        title="Toca para escribir una cantidad"
      >
        {value}
      </button>
      <button type="button" onClick={() => onChange(clamp(value + 1))} disabled={value >= max} aria-label="Una más">
        +
      </button>
      {children}

      <dialog
        ref={ref}
        className="keypad"
        aria-label="Escribir cantidad"
        onClose={(event) => {
          event.stopPropagation(); // que el cierre del teclado no cierre la ficha que lo contiene
          setOpen(false);
        }}
        onCancel={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.target === ref.current && setOpen(false)}
        onKeyDown={(event) => {
          if (/^\d$/.test(event.key)) press(event.key);
          else if (event.key === "Backspace") setDraft((d) => d.slice(0, -1));
          else if (event.key === "Enter") {
            event.preventDefault();
            commit();
          }
        }}
      >
        <div className="keypad__box">
          <p className="keypad__title">{label}</p>
          <output className="keypad__display" aria-live="polite">
            {shown}
          </output>
          <p className="keypad__hint">{max < 9999 ? `Máximo ${max}` : `Mínimo ${min}`}</p>
          <div className="keypad__grid">
            {keys.map((key) => (
              <button
                key={key}
                type="button"
                className={key === "OK" ? "is-ok" : key === "⌫" ? "is-back" : undefined}
                aria-label={key === "⌫" ? "Borrar" : key === "OK" ? "Aceptar" : undefined}
                onClick={() => (key === "OK" ? commit() : key === "⌫" ? setDraft((d) => d.slice(0, -1)) : press(key))}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </div>
  );
}
