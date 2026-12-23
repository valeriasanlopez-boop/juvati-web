// Entrada para generar el HTML de cada página al compilar (la usa scripts/prerender.mjs).
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { AppRoutes } from "./App";
import { allFamilies } from "./catalog";
import { headToHtml, HeadContext, SITE_URL } from "./seo";
import type { HeadBag } from "./seo";

export { SITE_URL };

/** Colecciones del catálogo incluido en el código: cada una tiene su página /catalogo/<slug>. */
export const familySlugs = () => allFamilies().map((family) => family.slug);

export function render(url: string) {
  const bag: HeadBag = { tags: [] };
  const html = renderToString(
    <HeadContext.Provider value={bag}>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </HeadContext.Provider>,
  );
  return { html, head: headToHtml(bag.tags) };
}
