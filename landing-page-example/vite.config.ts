import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 4173,
    allowedHosts: ["terminal.local"],
  },
  preview: { host: "0.0.0.0", port: 4173 },
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks: {
          motion: ["motion"],
          three: ["three"],
        },
      },
    },
  },
});
