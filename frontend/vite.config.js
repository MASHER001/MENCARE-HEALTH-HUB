import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite config for MenCare Health Hub.
// The /api proxy only affects local development. During development, requests
// to /api/* are forwarded to the FastAPI backend (default http://localhost:8000).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
  },
});
