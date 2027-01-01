# @cursorless/lib-embed

The Cursorless engine for any JavaScript host: a web page, an Electron
renderer or main process, a worker, or Node. It runs the real engine and hat
allocator against an in-memory editor, so a page or app gets Cursorless hats
and commands without VS Code.

## Entry points

| Import                          | What                                                                                                                         | Needs                                      |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `@cursorless/lib-embed`         | `createSession`, hat data (`hatCss`, `hatSvg`, `hatColor`, `hatShapes`, `hatsByLine`, `defaultHatStyles`), `phraseToCommand` | nothing: no DOM, no Node APIs              |
| `@cursorless/lib-embed/hats`    | The hat data above on its own, so a page that only draws hats does not load the engine                                       | nothing: no DOM, no Node APIs              |
| `@cursorless/lib-embed/dom`     | `hatElement`, `renderLine`: draw hats into elements                                                                          | a `Document` you pass in (no globals read) |
| `@cursorless/lib-embed/queries` | `queryProvider`: Cursorless's `resources/queries/*.scm` files, inlined (about 41 KB gzip)                                    | nothing; only needed to parse code         |

- `createSession(text, { hatStyles?, cursor?, languageId?, treeSitter?, treeSitterQueryProvider? })`
  starts `lib-engine` on one document (plaintext unless `languageId` says
  otherwise) (`FakeIDE` + `InMemoryTextEditor`) and allocates hats.
  `state()` gives the text, the selected text and the hats (style, line,
  character, letter); `runCommand(command)` and `runPhrase("take air")` run a
  command and re-allocate hats; `allocateHats()` re-allocates after you change
  the text yourself.
- Hat colors and shape SVGs come from `@cursorless/command-visualizer/hats`
  (VS Code's config defaults and `resources/images/hats/*.svg`, with a drift
  test); names, spoken forms and sizes come from `lib-common`.
- `phraseToCommand` is a small grammar, `take|chuck|change [color] <letter word>`,
  using Cursorless's default letter and color words.

## Using it

- **Inside this monorepo** (e.g. `app-web-demo`): depend on
  `"@cursorless/lib-embed": "workspace:*"` and import the source; Vite,
  esbuild or tsx compile it.
- **Outside it** (any page, Electron, Node): install the package, whose
  `exports` point at `dist`: plain ES modules with types. The packages it is
  built from (`lib-common`, `lib-engine`, `command-visualizer`) are inlined into
  `dist`, declarations included; only `web-tree-sitter` and `vscode-uri` are
  installed alongside it. `pnpm -F @cursorless/lib-embed build` writes `dist`
  (`index.js`, `dom.js`, `queries.js`, their `.d.ts` files, and `chunk-*.js`
  shared code). It is not on npm: the `@cursorless` scope belongs to the
  upstream project. Install the `.tgz` attached to a
  [`lib-embed-v*` release](https://github.com/trillium/cursorless/releases)
  on this fork, or `pnpm -F @cursorless/lib-embed pack`. See
  [Embedding Cursorless](../app-web-docs/src/docs/contributing/embedding-cursorless.md).
  - web page: bundle it (Vite, esbuild) or serve `dist` and import it as a module
  - Electron renderer: the same, from the app's own files (no Node integration needed)
  - Electron main, a worker, or Node: `await import("@cursorless/lib-embed")`
- `"source"` export condition: inside this repository the entries also have a
  `source` condition that reads `src`. Vite (`resolve.conditions`) and tsc
  (`customConditions`) opt in, as `app-web-demo` does.

## Parsing code

Without a parser a session only knows plaintext scopes (token, line,
paragraph...). Scopes that need syntax (`take funk`, `take state`, `chuck arg`)
need a parser and Cursorless's queries, passed to `createSession`:

- `WebTreeSitter` (from `@cursorless/lib-embed`) wraps `web-tree-sitter`. Give it
  the URL of `web-tree-sitter.wasm` (the runtime) and, per language id, a grammar
  `.wasm` as a URL or bytes. It parses each document version once.
- `queryProvider` (from `@cursorless/lib-embed/queries`) serves the `.scm`
  files. It is a separate entry so pages that do not parse never load it.
- Grammar files come from `@cursorless/tree-sitter-wasms` (`out/tree-sitter-<name>.wasm`,
  e.g. `tree-sitter-typescript.wasm` for `typescript`). Host them yourself.

```ts
import { WebTreeSitter, createSession } from "@cursorless/lib-embed";
import { queryProvider } from "@cursorless/lib-embed/queries";

const session = await createSession(code, {
  languageId: "typescript",
  treeSitter: new WebTreeSitter({
    runtime: "/vendor/web-tree-sitter.wasm",
    grammars: { typescript: "/vendor/tree-sitter-typescript.wasm" },
  }),
  treeSitterQueryProvider: queryProvider,
});
await session.runCommand(takeFunkCommand); // selects the containing function
```

Host by host:

- **Web page**: pass URLs as above; serve `.wasm` as `application/wasm`. A
  bundler's asset import (Vite's `?url`) gives the URL. `app-web-demo` does this.
- **Electron renderer**: the same URLs, from the app's own files. A strict
  Content-Security-Policy needs `'wasm-unsafe-eval'` in `script-src`, or
  WebAssembly will not compile.
- **Electron main, a worker or Node**: omit `runtime` (the package finds its own
  file) and pass file paths or `Uint8Array` bytes as grammars. Node needs no flags.

Only the languages you list in `grammars` are parsed; other languages stay on
plaintext scopes.

The build is `--platform=neutral`: it uses no Node built-ins and reads no DOM
globals when imported. `pnpm -F @cursorless/lib-embed test:pack` packs the
package, installs the tarball in a scratch app, typechecks an import and runs
`createSession` in Node.
