import { useEffect, useRef, useState } from "react";
import { byId, coverOf, formatCOP, minPrice, quoteMessage, sectionLabel, whatsappLink } from "../catalog";
import type { Family } from "../types";

/** Ficha del catálogo. Al pasar el cursor sube una barra con la acción directa, como en Earl of East. */
export function FamilyCard({ family, onOpen }: { family: Family; onOpen: (family: Family) => void }) {
  const count = family.variants.length;
  const single = count === 1;
  return (
    <article className="fcard">
      <div className="fcard__media" onClick={() => onOpen(family)}>
        <img src={coverOf(family)} alt="" loading="lazy" />
        {!single && <span className="fcard__tag">{count} modelos</span>}
        {single ? (
          <a
            className="fcard__cta"
            href={whatsappLink(quoteMessage(family, family.variants[0].id))}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
          >
            Cotizar por WhatsApp
          </a>
        ) : (
          <button type="button" className="fcard__cta" onClick={() => onOpen(family)}>
            Ver {count} modelos
          </button>
        )}
      </div>
      <button type="button" className="fcard__info" onClick={() => onOpen(family)}>
        <span className="fcard__section">{sectionLabel[family.section]}</span>
        <span className="fcard__name">{family.name}</span>
        <span className="fcard__price">Desde {formatCOP(minPrice(family))}</span>
      </button>
    </article>
  );
}

/** Detalle de una familia: foto grande, modelos y botón directo a WhatsApp. */
export function FamilyDialog({ family, onClose }: { family: Family | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [variantId, setVariantId] = useState(0);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (family) {
      setVariantId(family.variants[0].id);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [family]);

  const product = family && variantId ? byId(variantId) : null;
  const multiple = (family?.variants.length ?? 0) > 1;

  return (
    <dialog
      ref={ref}
      className="fdialog"
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      aria-label={family?.name}
    >
      {family && product && (
        <div className="fdialog__body">
          <div className="fdialog__image">
            <img src={product.image} alt={product.name} />
          </div>
          <div className="fdialog__info">
            <button type="button" className="fdialog__close" onClick={onClose}>
              Cerrar
            </button>
            <h2>{family.name}</h2>
            <p className="fdialog__price">{formatCOP(product.price)}</p>
            {multiple && (
              <ul className="fdialog__variants" aria-label="Modelos">
                {family.variants.map((variant) => {
                  const item = byId(variant.id);
                  return (
                    <li key={variant.id}>
                      <button
                        type="button"
                        className={variant.id === variantId ? "is-active" : undefined}
                        aria-pressed={variant.id === variantId}
                        onClick={() => setVariantId(variant.id)}
                      >
                        <img src={item.image} alt="" loading="lazy" />
                        <span>{variant.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="fdialog__note">Pedidos mayoristas desde 24 unidades. Te confirmamos el valor final por WhatsApp.</p>
            <a
              className="btn btn--plum"
              href={whatsappLink(quoteMessage(family, variantId))}
              target="_blank"
              rel="noreferrer"
            >
              Cotizar por WhatsApp
            </a>
          </div>
        </div>
      )}
    </dialog>
  );
}
