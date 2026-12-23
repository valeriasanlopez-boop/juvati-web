import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { track } from "../analytics";
import { useCart } from "../cart";
import { QtyField } from "./QtyField";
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
import { familyDescription } from "../structured";
import type { Family } from "../types";

/** Ficha del catálogo. Cada ficha es un enlace real a su página (/catalogo/nombre), no un botón. */
export function FamilyCard({ family }: { family: Family }) {
  useCatalog();
  const { add } = useCart();
  const count = family.variants.length;
  const single = count === 1;
  const soldOut = !familyAvailable(family);
  const href = `/catalogo/${family.slug}`;
  return (
    <article className="fcard">
      <div className="fcard__media">
        <Link to={href} className="fcard__cover" tabIndex={-1}>
          <img src={coverOf(family)} alt={`${family.name} artesanales al por mayor`} loading="lazy" />
        </Link>
        {soldOut ? (
          <span className="fcard__tag">Agotado</span>
        ) : (
          !single && <span className="fcard__tag">{count} modelos</span>
        )}
        {single ? (
          <button type="button" className="fcard__cta" disabled={soldOut} onClick={() => add(family.variants[0].id)}>
            {soldOut ? "Agotado" : "Agregar al carrito"}
          </button>
        ) : (
          <Link to={href} className="fcard__cta">
            Ver {count} modelos
          </Link>
        )}
      </div>
      <Link to={href} className="fcard__info">
        <span className="fcard__section">{sectionLabel[family.section]}</span>
        <span className="fcard__name">{family.name}</span>
        <span className="fcard__price">Desde {formatCOP(minPrice(family))}</span>
      </Link>
    </article>
  );
}

/** Detalle de una colección: foto grande, modelos, carrito y botón directo a WhatsApp. */
export function FamilyDetail({ family }: { family: Family }) {
  useCatalog();
  const { add, lines, count, setOpen } = useCart();
  const [added, setAdded] = useState(0);
  const [qty, setQty] = useState(1);
  const [variantId, setVariantId] = useState(
    () => (family.variants.find((v) => isAvailable(byId(v.id))) ?? family.variants[0]).id,
  );
  const [shot, setShot] = useState(0);

  useEffect(() => {
    setShot(0);
    setQty(1);
  }, [variantId]);
  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(0), 1600);
    return () => window.clearTimeout(timer);
  }, [added]);
  const inCart = lines[variantId] ?? 0;

  const product = byId(variantId);
  const photos = [product.image, ...(product.images ?? [])].filter(Boolean);
  const stockLeft = typeof product.stock === "number" ? Math.max(0, product.stock - inCart) : 9999;
  const multiple = family.variants.length > 1;
  const available = isAvailable(product);

  return (
    <div className="fdialog__body">
      <div className="fdialog__image">
        <img src={photos[shot] ?? product.image} alt={`${product.name} · ${family.name} Juvatí`} />
        {photos.length > 1 && (
          <ul className="fdialog__shots" aria-label="Fotos">
            {photos.map((url, index) => (
              <li key={url}>
                <button
                  type="button"
                  className={index === shot ? "is-active" : undefined}
                  aria-label={`Foto ${index + 1}`}
                  aria-pressed={index === shot}
                  onClick={() => setShot(index)}
                >
                  <img src={url} alt="" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="fdialog__info">
        <h1>{family.name}</h1>
        <p className="fdialog__price">
          {formatCOP(product.price)}
          {!available && <span className="fdialog__soldout"> · Agotado</span>}
          {available && typeof product.stock === "number" && product.stock <= 5 && (
            <span className="fdialog__few"> · {product.stock === 1 ? "Queda 1 unidad" : `Quedan ${product.stock} unidades`}</span>
          )}
        </p>
        <p className="fdialog__desc">{familyDescription(family)}</p>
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
                    {(lines[variant.id] ?? 0) > 0 && (
                      <b className="fdialog__badge" key={lines[variant.id]}>
                        {lines[variant.id]}
                      </b>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="fdialog__note">Pedidos mayoristas desde 24 unidades. Te confirmamos el valor final por WhatsApp.</p>
        <div className="fdialog__buy">
          <QtyField
            className="fdialog__stepper"
            value={qty}
            onChange={setQty}
            onConfirm={(n) => {
              if (!available || stockLeft <= 0) return;
              add(product.id, false, n);
              setAdded(Date.now());
              setQty(1);
            }}
            min={1}
            max={Math.max(1, stockLeft)}
          />
          <button
            type="button"
            className={`btn btn--plum fdialog__add${added ? " is-added" : ""}`}
            disabled={!available || stockLeft <= 0}
            onClick={() => {
              add(product.id, false, qty);
              setQty(1);
              setAdded(Date.now());
            }}
          >
            {!available || stockLeft <= 0
              ? available
                ? "Ya llevas todo el stock"
                : "Agotado"
              : added
                ? "✓ Añadido al carrito"
                : inCart > 0
                  ? "Agregar otro"
                  : "Agregar al carrito"}
          </button>
        </div>
        <p className="fdialog__status" role="status" aria-live="polite">
          {count > 0 && (
            <>
              {inCart > 0 && <span>Llevas {inCart} de este modelo · </span>}
              <button type="button" className="fdialog__cartlink" onClick={() => setOpen(true)}>
                Ver carrito ({count})
              </button>
            </>
          )}
        </p>
        <a
          className="fdialog__alt"
          href={whatsappLink(quoteMessage(family, variantId))}
          target="_blank"
          rel="noreferrer"
          onClick={() => track("generate_lead", { source: "ficha", item_name: family.name })}
        >
          Cotizar solo este por WhatsApp
        </a>
      </div>
    </div>
  );
}
