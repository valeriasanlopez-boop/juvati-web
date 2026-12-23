import { Link } from "react-router-dom";
import { Seo } from "../seo";

/** Página no encontrada. No se indexa: Google solo debe ver las páginas reales. */
export default function NotFound() {
  return (
    <section className="page-title">
      <Seo
        title="Página no encontrada | Juvatí"
        description="La página que buscas no existe. Revisa el catálogo de Juvatí o escríbenos por WhatsApp."
        path="/404"
        noindex
      />
      <h1>No encontramos esta página</h1>
      <p>Puede que el enlace haya cambiado. Puedes volver al inicio o ver el catálogo completo.</p>
      <Link className="btn btn--sand" to="/catalogo">
        Ver el catálogo
      </Link>
    </section>
  );
}
