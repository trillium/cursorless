# @cursorless/lib-embed

The Cursorless engine for any JavaScript host: a web page, an Electron
renderer or main process, a worker, or Node. It runs the real engine and hat
allocator against an in-memory editor, so a page or app gets Cursorless hats
and commands without VS Code.

## Entry points

| Import                       | What                                                                                                                         | Needs                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `@cursorless/lib-embed`      | `createSession`, hat data (`hatCss`, `hatSvg`, `hatColor`, `hatShapes`, `hatsByLine`, `defaultHatStyles`), `phraseToCommand` | nothing: no DOM, no Node APIs              |
| `@cursorless/lib-embed/hats` | The hat data above on its own, so a page that only draws hats does not load the engine                                       | nothing: no DOM, no Node APIs              |
| `@cursorless/lib-embed/dom`  | `hatElement`, `renderLine`: draw hats into elements                                                                          | a `Document` you pass in (no globals read) |

- `createSession(text, { hatStyles?, cursor? })` starts `lib-engine` on one
  plaintext document (`FakeIDE` + `InMemoryTextEditor`) and allocates hats.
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
- **Outside it** (any page, Electron, Node): `pnpm -F @cursorless/lib-embed build`
  writes plain ES modules with every dependency inlined to `dist/index.js` and
  `dist/dom.js` (shared code in a `chunk-*.js` next to them). Load them as
  modules:
  - web page: `<script type="module">import { createSession } from "/vendor/lib-embed/index.js"</script>`
  - Electron renderer: the same, from the app's own files (no Node integration needed)
  - Electron main, a worker, or Node: `await import("…/dist/index.js")`

The build is `--platform=neutral`: it uses no Node built-ins and reads no DOM
globals when imported. TypeScript types are only in `src/` for now.
