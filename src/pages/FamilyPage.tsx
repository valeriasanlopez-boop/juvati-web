import { Link, useParams } from "react-router-dom";
import { FamilyCard, FamilyDetail } from "../components/Family";
import { allFamilies, byId, findFamily, isSettled, sectionLabel, useCatalog } from "../catalog";
import { Seo } from "../seo";
import { breadcrumbLd, familySnippet, productLd } from "../structured";
import NotFound from "./NotFound";

/** Página propia de cada colección: /catalogo/velas-de-flores. Es lo que Google indexa y lo que se comparte. */
export default function FamilyPage() {
  const { slug = "" } = useParams();
  useCatalog();
  const family = findFamily(slug);

  if (!family) {
    // Colecciones creadas en /admin después de la última compilación llegan desde la API: se espera a que cargue.
    if (!isSettled()) {
      return (
        <section className="fpage">
          <Seo title="Juvatí" description="Catálogo mayorista de Juvatí." path={`/catalogo/${slug}`} noindex />
          <p className="catalog__empty">Cargando…</p>
        </section>
      );
    }
    return <NotFound />;
  }

  const related = allFamilies()
    .filter((f) => f.section === family.section && f.slug !== family.slug)
    .slice(0, 4);
  const path = `/catalogo/${family.slug}`;
  const cover = byId(family.cover ?? family.variants[0].id).image;

  return (
    <section className="fpage">
      <Seo
        title={`${family.name} al por mayor | Juvatí, Medellín`}
        description={familySnippet(family)}
        path={path}
        image={cover}
        type="product"
        jsonLd={[
          productLd(family),
          breadcrumbLd([
            { name: "Inicio", path: "/" },
            { name: "Catálogo", path: "/catalogo" },
            { name: family.name, path },
          ]),
        ]}
      />
      <nav className="fpage__crumbs" aria-label="Ruta">
        <Link to="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <Link to="/catalogo">Catálogo</Link>
        <span aria-hidden="true">/</span>
        <span>{family.name}</span>
      </nav>
      <FamilyDetail key={family.slug} family={family} />
      {related.length > 0 && (
        <div className="fpage__related">
          <h2>Más de {sectionLabel[family.section].toLowerCase()}</h2>
          <ul className="catalog__grid">
            {related.map((item) => (
              <li key={item.slug}>
                <FamilyCard family={item} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
