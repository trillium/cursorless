# Embedding Cursorless in a web or Electron app

`@cursorless/lib-embed` runs the Cursorless engine and hat allocator in any
JavaScript host, without VS Code: a web page, an Electron renderer, an Electron
main process, a worker or Node. The package is typed and built as plain ES
modules. Its README lists the API; this page covers getting it into an app.

## Install

The package is not on npm: the `@cursorless` scope belongs to the upstream
project. Each fork release attaches the packed file, so install that:

```sh
npm install https://github.com/trillium/cursorless/releases/download/lib-embed-v0.1.0/cursorless-lib-embed-0.1.0.tgz
```

`pnpm add` and `yarn add` take the same URL. The install also brings
`web-tree-sitter` and `vscode-uri`, the only dependencies; the engine, the
common library and the hat code are inside the package's `dist`, types
included, because those workspace packages are not published.

To build the file from a checkout instead: `pnpm -F @cursorless/lib-embed build`
writes `dist`, and `pnpm -F @cursorless/lib-embed pack` writes the `.tgz`.

## Entry points

| Import                          | Use                                          |
| ------------------------------- | -------------------------------------------- |
| `@cursorless/lib-embed`         | `createSession`, hat data, `phraseToCommand` |
| `@cursorless/lib-embed/dom`     | draw hats into elements of a `Document`      |
| `@cursorless/lib-embed/queries` | Cursorless's tree-sitter queries, to parse   |

Every entry has `types`, so `moduleResolution` `bundler`, `node16` or `nodenext`
finds the declarations.

## Web page

Bundle the package (Vite, esbuild and webpack all work) or serve the files in
`dist` and import them as modules. To parse code, serve `web-tree-sitter.wasm`
and one grammar `.wasm` per language (from `@cursorless/tree-sitter-wasms`) as
`application/wasm`, and pass their URLs to `WebTreeSitter`. The README shows
the call; `packages/app-web-demo` is a working page.

## Electron

- **Renderer**: the same as a web page, loading files from the app's own files.
  A strict Content-Security-Policy needs `'wasm-unsafe-eval'` in `script-src`,
  or the grammars will not compile. No Node integration is needed.
- **Main process**: import the package like Node and pass grammar file paths or
  bytes; omit `runtime` and the package finds its own `web-tree-sitter.wasm`.

## Working on the package

Inside this repository the package's exports also have a `source` condition
that reads `src`, so the demo and tests run without building. A Vite config sets
`resolve.conditions` to include `source` and a tsconfig sets `customConditions`
to `["source"]`.

`pnpm -F @cursorless/lib-embed test:pack` is what the Lint job runs. It builds
and packs the package, installs the `.tgz` in a scratch app, checks that no
declaration imports an unpublished workspace package, typechecks imports of
all three entries and runs `createSession` in Node. It needs network access to
install `web-tree-sitter` and `vscode-uri`.

tsup builds the declarations with the TypeScript 5 API (TypeScript 7, which the
rest of the repository uses, does not have it), so `lib-embed` has its own
TypeScript 5 dev dependency and `.syncpackrc.json` exempts that entry.

## Releasing

After the change is merged, tag the merge commit `lib-embed-vX.Y.Z` on the fork
and create a GitHub release with the packed file attached:

```sh
pnpm -F @cursorless/lib-embed build
pnpm -F @cursorless/lib-embed pack --pack-destination /tmp/lib-embed
git tag lib-embed-v0.1.0 && git push origin lib-embed-v0.1.0
gh release create lib-embed-v0.1.0 /tmp/lib-embed/*.tgz --title "lib-embed v0.1.0"
```
