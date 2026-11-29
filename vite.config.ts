/// <reference types="vitest" />
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      // Link previews need absolute addresses: set VITE_SITE_URL (see README, Deploy).
      name: "site-url",
      transformIndexHtml: (html: string) => html.replaceAll("%SITE_URL%", (loadEnv(mode, process.cwd(), "VITE_").VITE_SITE_URL ?? "").replace(/\/+$/, "")),
    },
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script",
      manifest: {
        name: "Scroll Wrapped",
        short_name: "Scroll Wrapped",
        description: "Your Instagram, unwrapped. Runs 100% in your browser.",
        theme_color: "#0A0A12",
        background_color: "#0A0A12",
        display: "standalone",
        icons: [
          { src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff,woff2,json}"],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: "/index.html",
      },
    }),
  ],
  worker: { format: "es" },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx"],
    environment: "node",
    testTimeout: 30000,
  },
}));
