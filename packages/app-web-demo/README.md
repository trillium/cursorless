# Cursorless in the browser (demo page)

A page that runs the Cursorless engine in the tab, built on
`@cursorless/lib-embed`: type a document, see its hats, and run
`take|chuck|change [color] <letter word>` or raw command JSON against it.

    pnpm -F @cursorless/app-web-demo dev
    pnpm -F @cursorless/app-web-demo build && pnpm -F @cursorless/app-web-demo test:e2e

The e2e test drives the built page in Chromium. Set `CHROMIUM_PATH` to use a
Chromium you already have instead of the one Playwright downloads.

Choosing TypeScript as the language loads a parser, the TypeScript grammar and
Cursorless's queries, so code scopes work (paste a command's JSON to run
`take funk`). The phrase box has no scope words.

Not supported: full spoken forms (they need the Talon phrase layer), typing
text after `change`, other actions, more than one document.
