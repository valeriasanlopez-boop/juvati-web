import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import { initAnalytics } from "./analytics";
import "./styles.css";

// Las primeras versiones usaban rutas con "#" (/#/catalogo). Se convierten a rutas directas (/catalogo).
if (location.hash.startsWith("#/")) {
  history.replaceState(null, "", location.hash.slice(1));
}

initAnalytics();

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// Las páginas públicas llegan con su HTML ya generado (scripts/prerender.mjs): se "hidratan".
// Las demás (/admin, 404) llegan vacías y se dibujan directamente.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
