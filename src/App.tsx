import { HashRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import Catalog from "./pages/Catalog";
import About from "./pages/About";
import Home from "./pages/Home";
import Wholesale from "./pages/Wholesale";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="catalogo" element={<Catalog />} />
          <Route path="mayoristas" element={<Wholesale />} />
          <Route path="nosotros" element={<About />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
