import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  server: { port: 5173 },
  // La compilación para generar HTML (vite build --ssr) no debe copiar de nuevo la carpeta public.
  build: { copyPublicDir: !isSsrBuild },
}));
