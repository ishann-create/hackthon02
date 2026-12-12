import "dotenv/config";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ["recharts"],
          animation: ["motion/react"],
          validation: ["zod", "react-hook-form"],
        },
      },
    },
  },
  server: {
    proxy: { "/api": "http://localhost:" + (process.env.PORT || 3001) },
  },
});
