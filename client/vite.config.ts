import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import path from "path"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  optimizeDeps: {
    include: ["recharts"],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/react-router")
          ) {
            return "react-vendor"
          }
          if (id.includes("node_modules/recharts")) {
            return "charts-vendor"
          }
          if (id.includes("node_modules/maplibre-gl")) {
            return "map-vendor"
          }
          if (id.includes("node_modules/socket.io-client")) {
            return "socket-vendor"
          }
        },
      },
    },
  },
})
