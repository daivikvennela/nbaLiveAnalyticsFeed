import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";
import path from "node:path";

export default defineConfig({
  plugins: [react(), cloudflare()],
  resolve: {
    alias: {
      "@web": path.resolve(import.meta.dirname, "web"),
      "@fixtures": path.resolve(import.meta.dirname, "fixtures"),
    },
  },
});
