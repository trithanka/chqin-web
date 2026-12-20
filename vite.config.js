import { defineConfig } from "vite";

// Static page: the design kit lives in public/assets and is served as plain files.
export default defineConfig({
  server: { port: 3001, allowedHosts: [".trycloudflare.com"] },
  build: { modulePreload: { polyfill: false } },
});
