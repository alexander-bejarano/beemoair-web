import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// La página vive en beemoair.com/cabina/ y se sirve tal cual desde el repositorio.
export default defineConfig({
  base: "/cabina/",
  plugins: [react()],
  build: {
    outDir: "../cabina",
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
});
