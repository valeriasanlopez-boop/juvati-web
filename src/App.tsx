import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { pageView } from "./analytics";
import { CartProvider } from "./cart";
import { loadCatalog } from "./catalog";
import { Layout } from "./components/Layout";
import About from "./pages/About";
import Catalog from "./pages/Catalog";
import FamilyPage from "./pages/FamilyPage";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Wholesale from "./pages/Wholesale";

// El panel de administración pesa mucho y los visitantes nunca lo usan: se descarga solo al entrar a /admin.
const Admin = lazy(() => import("./pages/Admin"));

/** Envía una vista de página a Google Analytics en cada cambio de ruta (si está activo). */
function AnalyticsTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    pageView(pathname);
  }, [pathname]);
  return null;
}

/** Rutas de la web. Se usan igual en el navegador y al generar el HTML de cada página. */
export function AppRoutes() {
  return (
    <CartProvider>
      <AnalyticsTracker />
      <Routes>
        <Route
          path="admin"
          element={
            <Suspense fallback={null}>
              <Admin />
            </Suspense>
          }
        />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="catalogo" element={<Catalog />} />
          <Route path="catalogo/:slug" element={<FamilyPage />} />
          <Route path="mayoristas" element={<Wholesale />} />
          <Route path="nosotros" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/index.html" element={<Navigate to="/" replace />} />
      </Routes>
    </CartProvider>
  );
}

export default function App() {
  // Trae el catálogo e inventario vivos de la API; si no está disponible, la web usa el catálogo local.
  useEffect(() => {
    void loadCatalog();
  }, []);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
