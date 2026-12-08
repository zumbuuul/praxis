import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": loadEnv(mode, process.cwd(), "PRAXIS_API_TARGET").PRAXIS_API_TARGET || "http://127.0.0.1:8000",
    },
  },
}));
