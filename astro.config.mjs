import { defineConfig } from "astro/config";

// BASE permite publicar la tienda dentro de una carpeta: BASE=/tienda npm run build
export default defineConfig({ base: process.env.BASE ?? "/", build: { format: "file" }, devToolbar: { enabled: false }, vite: { build: { assetsInlineLimit: 0 } } });
