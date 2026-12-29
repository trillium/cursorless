import { defineConfig } from "vite";

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  build: { outDir: "out", target: "es2022", chunkSizeWarningLimit: 4000 },
});
