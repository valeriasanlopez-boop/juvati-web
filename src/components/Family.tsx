import { useEffect, useRef, useState } from "react";
import { useCart } from "../cart";
import {
  byId,
  coverOf,
  familyAvailable,
  formatCOP,
  isAvailable,
  minPrice,
  quoteMessage,
  sectionLabel,
  useCatalog,
  whatsappLink,
} from "../catalog";
import type { Family } from "../types";

/** Ficha del catálogo. Al pasar el cursor sube una barra con la acción directa, como en Earl of East. */
export function FamilyCard({ family, onOpen }: { family: Family; onOpen: (family: Family) => void }) {
  useCatalog();
  const { add } = useCart();
  const count = family.variants.length;
  const single = count === 1;
  const soldOut = !familyAvailable(family);
  return (
    <article className="fcard">
      <div className="fcard__media" onClick={() => onOpen(family)}>
        <img src={coverOf(family)} alt="" loading="lazy" />
        {soldOut ? (
          <span className="fcard__tag">Agotado</span>
        ) : (
          !single && <span className="fcard__tag">{count} modelos</span>
        )}
        {single ? (
          <button
            type="button"
            className="fcard__cta"
            disabled={soldOut}
            onClick={(event) => {
              event.stopPropagation();
              add(family.variants[0].id);
            }}
          >
            {soldOut ? "Agotado" : "Agregar al carrito"}
          </button>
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

/** Detalle de una familia: foto grande, modelos, carrito y botón directo a WhatsApp. */
export function FamilyDialog({ family, onClose }: { family: Family | null; onClose: () => void }) {
  useCatalog();
  const { add } = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  const [variantId, setVariantId] = useState(0);
  const [shot, setShot] = useState(0);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (family) {
      const first = family.variants.find((v) => isAvailable(byId(v.id))) ?? family.variants[0];
      setVariantId(first.id);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [family]);

  useEffect(() => setShot(0), [variantId, family]);

  const product = family && variantId ? byId(variantId) : null;
  const photos = product ? [product.image, ...(product.images ?? [])].filter(Boolean) : [];
  const multiple = (family?.variants.length ?? 0) > 1;
  const available = isAvailable(product ?? undefined);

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
            <img src={photos[shot] ?? product.image} alt={product.name} />
            {photos.length > 1 && (
              <ul className="fdialog__shots" aria-label="Fotos">
                {photos.map((url, index) => (
                  <li key={url}>
                    <button type="button" className={index === shot ? "is-active" : undefined} aria-label={`Foto ${index + 1}`} aria-pressed={index === shot} onClick={() => setShot(index)}>
                      <img src={url} alt="" loading="lazy" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="fdialog__info">
            <button type="button" className="fdialog__close" onClick={onClose}>
              Cerrar
            </button>
            <h2>{family.name}</h2>
            <p className="fdialog__price">
              {formatCOP(product.price)}
              {!available && <span className="fdialog__soldout"> · Agotado</span>}
              {available && typeof product.stock === "number" && product.stock <= 5 && (
                <span className="fdialog__few"> · {product.stock === 1 ? "Queda 1 unidad" : `Quedan ${product.stock} unidades`}</span>
              )}
            </p>
            {family.description && <p className="fdialog__desc">{family.description}</p>}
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
            <button
              type="button"
              className="btn btn--plum"
              disabled={!available}
              onClick={() => {
                onClose();
                add(product.id);
              }}
            >
              {available ? "Agregar al carrito" : "Agotado"}
            </button>
            <a
              className="fdialog__alt"
              href={whatsappLink(quoteMessage(family, variantId))}
              target="_blank"
              rel="noreferrer"
            >
              Cotizar solo este por WhatsApp
            </a>
          </div>
        </div>
      )}
    </dialog>
  );
}
