import { defaultClientConditions, defineConfig } from "vite";

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  // lib-embed's "source" export condition points at src, so the demo builds
  // the workspace source instead of needing lib-embed's dist built first.
  resolve: { conditions: ["source", ...defaultClientConditions] },
  build: { outDir: "out", target: "es2022", chunkSizeWarningLimit: 4000 },
});
