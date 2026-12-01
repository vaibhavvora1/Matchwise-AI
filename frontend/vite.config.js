import process from "node:process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],

    server: {
      host: "0.0.0.0",
      port: 5173,
      strictPort: true,
      // Local clients that use the relative /api fallback can proxy to a
      // development backend. VITE_API_URL clients call their configured API.
      proxy: {
        "/api": {
          target: process.env.API_PROXY_TARGET || "http://localhost:3000",
          changeOrigin: true,
          secure: true,
        },
      },
    },

    build: {
      target: "esnext",
      cssCodeSplit: true,
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (id.includes("framer-motion")) return "vendor-framer";
              if (id.includes("gsap")) return "vendor-gsap";
              if (id.includes("jspdf") || id.includes("html2canvas"))
                return "vendor-pdf";
              if (
                id.includes("react-dom") ||
                id.includes("/react/") ||
                id.includes("react-router")
              ) {
                return "vendor-react";
              }

              // Split remaining vendor code by top-level package name.
              const match = id.match(
                /node_modules\/(\.pnpm\/)?(@[^/]+\/[^/]+|[^/]+)/,
              );
              const pkgName = match ? match[2].replace("@", "") : "misc";
              return `vendor-${pkgName}`;
            }
          },
        },
      },
    },
  };
});
