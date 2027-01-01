import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "node:path";

/**
 * Les pages sont prérendues : le HTML et la feuille de style suffisent au premier affichage.
 * En priorité basse, le JavaScript ne leur dispute plus le réseau au chargement.
 */
function scriptsEnPrioriteBasse(): Plugin {
  return {
    name: "scripts-en-priorite-basse",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler: (html) =>
        html.replace(/<(script type="module"|link rel="modulepreload")(?![^>]*fetchpriority)/g, '<$1 fetchpriority="low"'),
    },
  };
}

export default defineConfig({
  plugins: [react(), scriptsEnPrioriteBasse()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  server: { proxy: { "/api": "http://127.0.0.1:8787" } },
  build: { outDir: "dist", sourcemap: false },
});
