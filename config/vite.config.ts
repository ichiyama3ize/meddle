import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  // 開発サーバー設定
  server: {
    port: Number(process.env.VITE_PORT) || 5173,
    host: process.env.VITE_HOST || "0.0.0.0",
    strictPort: true,
    // Docker環境でのホットリロード確実化
    watch: {
      usePolling: true,
      interval: 1000,
    },
  },

  // Path aliases
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "../src"),
    },
  },

  // ビルド設定
  build: {
    target: "esnext",
    minify: process.env.NODE_ENV === "production" ? "esbuild" : false,
    sourcemap: process.env.NODE_ENV !== "production",
  },

  // Vitest configuration
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
  },
});
