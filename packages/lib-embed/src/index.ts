// @cursorless/lib-embed: the Cursorless engine for any JavaScript host.
//
// createSession runs lib-engine against an in-memory editor; the hat helpers
// describe the hats it allocates (colors, SVGs, CSS); phraseToCommand is a
// small spoken-form grammar for trying commands. Nothing here touches the DOM
// or Node APIs, so a web page, an Electron renderer or main process, a worker
// and Node can all import it. DOM drawing is in "@cursorless/lib-embed/dom".

export {
  InMemoryIDE,
  createSession,
  RecordingHats,
  type CursorlessSession,
  type RunResult,
  type SessionHat,
  type SessionOptions,
  type SessionState,
} from "./session";
export {
  defaultHatStyles,
  hatColor,
  hatCss,
  hatsByLine,
  hatShapes,
  hatSvg,
  splitHatStyle,
  type HatsByLine,
  type Theme,
} from "./hats";
export { ACTIONS, ALPHABET, COLORS, phraseToCommand } from "./phrases";
export {
  WebTreeSitter,
  type GrammarSource,
  type WebTreeSitterOptions,
} from "./webTreeSitter";
