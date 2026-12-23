// Genera el HTML de cada página pública después de compilar (npm run build).
//
// Por qué: la web es una app React que se dibuja en el navegador. Google la entiende, pero casi todos los
// rastreadores de asistentes de IA no ejecutan JavaScript y verían una página vacía. Aquí se escribe el
// contenido real de cada página dentro de su HTML, junto con título, descripción y datos estructurados.
//
// Escribe en dist/: una carpeta con index.html por página, sitemap.xml, robots.txt, 404.html y _app.html.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const ssrDir = path.join(root, "dist-ssr");

const { render, familySlugs, SITE_URL } = await import(pathToFileURL(path.join(ssrDir, "entry-server.js")).href);
const template = await readFile(path.join(dist, "index.html"), "utf8");
if (!template.includes("<!--seo-head-->")) throw new Error("index.html no tiene el marcador <!--seo-head-->");
if (!template.includes('<div id="root"></div>')) throw new Error('index.html no tiene <div id="root"></div>');

// Etiqueta de medición escrita directamente en el HTML (no insertada por JavaScript): así la detectan
// Google Analytics y Tag Manager al verificar la instalación. Salen de VITE_GTM_ID o VITE_GA_ID (Vercel).
const gtmId = process.env.VITE_GTM_ID?.trim();
const gaId = process.env.VITE_GA_ID?.trim();
const analyticsHead = gtmId
  ? `<script async src="https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
    </script>`
  : gaId
    ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${gaId.replace(/'/g, "")}', { send_page_view: false });
    </script>`
    : "";

const fillShell = (head, withAnalytics = true) =>
  template.replace("<!--seo-head-->", withAnalytics && analyticsHead ? `${head}\n    ${analyticsHead}` : head);

// Páginas sin contenido propio: el navegador las dibuja. Nunca se indexan.
const noindexHead = '<meta data-seo name="robots" content="noindex, nofollow" />';
const shell = fillShell(noindexHead);
await writeFile(path.join(dist, "_app.html"), shell); // colecciones nuevas creadas desde /admin (ver vercel.json)
await writeFile(path.join(dist, "404.html"), shell);
await mkdir(path.join(dist, "admin"), { recursive: true });
await writeFile(path.join(dist, "admin", "index.html"), fillShell(noindexHead, false)); // el panel no se mide

const slugs = familySlugs();
const routes = ["/", "/catalogo", "/mayoristas", "/nosotros", ...slugs.map((slug) => `/catalogo/${slug}`)];

for (const route of routes) {
  const { html, head } = render(route);
  const page = template
    // Se quitan el título y la descripción genéricos de la plantilla: cada página trae los suyos.
    .replace(/<title>[\s\S]*?<\/title>\s*/, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>\s*/, "")
    .replace("<!--seo-head-->", analyticsHead ? `${head}\n    ${analyticsHead}` : head)
    .replace('<div id="root"></div>', `<div id="root">${html}</div>`);
  const file = route === "/" ? path.join(dist, "index.html") : path.join(dist, route, "index.html");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, page);
}

const today = new Date().toISOString().slice(0, 10);
const priority = (route) => (route === "/" ? "1.0" : route.split("/").length > 2 ? "0.6" : "0.8");
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map((route) => `  <url><loc>${SITE_URL}${route === "/" ? "/" : route}</loc><lastmod>${today}</lastmod><priority>${priority(route)}</priority></url>`)
  .join("\n")}
</urlset>
`;
await writeFile(path.join(dist, "sitemap.xml"), sitemap);
await writeFile(
  path.join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
);

await rm(ssrDir, { recursive: true, force: true });
console.log(
  `Prerender: ${routes.length} páginas + sitemap.xml, robots.txt, 404.html (sitio: ${SITE_URL}; medición: ${gtmId ? `Tag Manager ${gtmId}` : gaId ? `GA4 ${gaId}` : "desactivada"})`,
);
