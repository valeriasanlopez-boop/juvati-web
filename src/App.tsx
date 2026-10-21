import { useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CartProvider } from "./cart";
import { loadCatalog } from "./catalog";
import { Layout } from "./components/Layout";
import About from "./pages/About";
import Admin from "./pages/Admin";
import Catalog from "./pages/Catalog";
import Home from "./pages/Home";
import Wholesale from "./pages/Wholesale";

export default function App() {
  // Trae el catálogo e inventario vivos de la API; si no está disponible, la web usa el catálogo local.
  useEffect(() => {
    void loadCatalog();
  }, []);

  return (
    <BrowserRouter>
      <CartProvider>
        <Routes>
          <Route path="admin" element={<Admin />} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="catalogo" element={<Catalog />} />
            <Route path="mayoristas" element={<Wholesale />} />
            <Route path="nosotros" element={<About />} />
          </Route>
        </Routes>
      </CartProvider>
    </BrowserRouter>
  );
}
