import { defineConfig } from "tsup";

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  entry: ["src/index.ts", "src/hats.ts", "src/dom.ts", "src/queries.ts"],
  format: ["esm"],
  platform: "neutral",
  target: "es2022",
  splitting: true,
  sourcemap: true,
  minify: true,
  clean: true,
  // lib-common, lib-engine and command-visualizer are not published, so the
  // code and the declarations of each must live inside dist.
  noExternal: [/^@cursorless\//u],
  // web-tree-sitter and vscode-uri are published, so they stay ordinary
  // dependencies. The host passes web-tree-sitter its wasm, so the app's own
  // copy must be the one that runs.
  external: ["web-tree-sitter", "vscode-uri"],
  // TypeScript treats a package reached through node_modules as external and
  // leaves its import in the .d.ts; mapping the workspace packages to their
  // source makes the declarations get inlined.
  dts: {
    compilerOptions: {
      paths: {
        "@cursorless/lib-common": ["../lib-common/src/index.ts"],
        "@cursorless/lib-engine": ["../lib-engine/src/index.ts"],
        "@cursorless/command-visualizer/hats": [
          "../command-visualizer/src/hats.ts",
        ],
      },
    },
  },
  define: { "process.env.NODE_ENV": '"production"' },
  esbuildOptions(options) {
    options.mainFields = ["module", "main"];
    options.external = [
      ...(options.external ?? []),
      "fs/promises",
      "module",
      "fs",
      "path",
      "url",
    ];
  },
});
