// The Cursorless engine running in a browser tab against an in-memory editor.
//
// The engine, the IDE and the editor are Cursorless's own (lib-engine's
// createCursorlessEngine, lib-common's FakeIDE and InMemoryTextEditor). This
// file only wires them together for a page: one plaintext document, hats
// recorded instead of drawn, and a command runner that reports the result.

import type {
  Disposable,
  EditableTextEditor,
  HatRange,
  Hats,
  HatStyleMap,
  Listener,
  RawTreeSitterQueryProvider,
  TextEditor,
  TreeSitter,
} from "@cursorless/lib-common";
import { FakeIDE, InMemoryTextEditor, Selection } from "@cursorless/lib-common";
import { createCursorlessEngine } from "@cursorless/lib-engine";
import { defaultHatStyles } from "./hats";
import { phraseToCommand } from "./phrases";

/** Keeps the hat ranges the engine allocates, so a page can draw them. */
export class RecordingHats implements Hats {
  isEnabled = true;
  hatRanges: HatRange[] = [];
  constructor(public enabledHatStyles: HatStyleMap = defaultHatStyles()) {}
  setHatRanges(hatRanges: HatRange[]): Promise<void> {
    this.hatRanges = hatRanges;
    return Promise.resolve();
  }
  onDidChangeEnabledHatStyles(_listener: Listener<[HatStyleMap]>): Disposable {
    return { dispose: () => undefined };
  }
  onDidChangeIsEnabled(_listener: Listener<[boolean]>): Disposable {
    return { dispose: () => undefined };
  }
}

/** A FakeIDE whose only editor is one in-memory document, plaintext unless a language is given. */
export class InMemoryIDE extends FakeIDE {
  editor: InMemoryTextEditor;
  constructor(
    content: string,
    cursor = { line: 0, character: 0 },
    languageId = "plaintext",
  ) {
    super();
    const { line, character } = cursor;
    this.editor = new InMemoryTextEditor({
      ide: this,
      languageId,
      content,
      selections: [new Selection(line, character, line, character)],
    });
  }
  override get activeTextEditor(): TextEditor | undefined {
    return this.editor;
  }
  override get activeEditableTextEditor(): EditableTextEditor | undefined {
    return this.editor;
  }
  override get visibleTextEditors(): TextEditor[] {
    return [this.editor];
  }
  override getEditableTextEditor(editor: TextEditor): EditableTextEditor {
    return editor as InMemoryTextEditor;
  }
}

export interface SessionHat {
  /** Hat style name, e.g. "default", "blue" or "blue-bolt". */
  style: string;
  line: number;
  /** UTF-16 offset in the line of the character wearing the hat. */
  character: number;
  /** The character (grapheme) wearing the hat. */
  char: string;
}

export interface SessionState {
  text: string;
  selections: string[];
  hats: SessionHat[];
}

export type RunResult =
  | { ok: true; state: SessionState }
  | { ok: false; error: string };

export interface CursorlessSession {
  ide: InMemoryIDE;
  hats: RecordingHats;
  engine: Awaited<ReturnType<typeof createCursorlessEngine>>;
  /** The document text, the selected text and the current hats. */
  state(): SessionState;
  /** Runs a Cursorless command object, then re-allocates hats. */
  runCommand(command: unknown): Promise<RunResult>;
  /** Runs a phrase from the small grammar in ./phrases. */
  runPhrase(phrase: string): Promise<RunResult>;
  /** Re-allocates hats, e.g. after the page changed the text by hand. */
  allocateHats(): Promise<void>;
}

export interface SessionOptions {
  /** Hat styles to allocate from; defaults to VS Code's defaults. */
  hatStyles?: HatStyleMap;
  /** Where the cursor sits; hats are ranked by distance from it. */
  cursor?: { line: number; character: number };
  /** The document's language, e.g. "typescript"; needs treeSitter for code scopes. */
  languageId?: string;
  /** A parser for code scopes (funk, state, arg...); none means plaintext scopes only. */
  treeSitter?: TreeSitter;
  /** Cursorless's .scm queries, read by file name. */
  treeSitterQueryProvider?: RawTreeSitterQueryProvider;
}

/** Starts the engine on `text` and allocates hats. Code scopes need `treeSitter`. */
export async function createSession(
  text: string,
  options: SessionOptions = {},
): Promise<CursorlessSession> {
  const ide = new InMemoryIDE(text, options.cursor, options.languageId);
  const hats = new RecordingHats(options.hatStyles);
  const engine = await createCursorlessEngine({
    ide,
    hats,
    treeSitter: options.treeSitter,
    treeSitterQueryProvider: options.treeSitterQueryProvider,
  });
  await engine.loadLanguage(ide.editor.document.languageId);

  // FakeIDE emits no change events, so hats are re-allocated by hand.
  const allocateHats = () => engine.hatTokenMap.allocateHats();

  const state = (): SessionState => {
    const doc = ide.editor.document;
    return {
      text: doc.getText(),
      selections: ide.editor.selections.map((s) => doc.getText(s)),
      hats: hats.hatRanges.map((h) => ({
        style: h.styleName,
        line: h.range.start.line,
        character: h.range.start.character,
        char: doc.getText(h.range),
      })),
    };
  };

  const runCommand = async (command: unknown): Promise<RunResult> => {
    try {
      await engine.commandApi.runCommandSafe(command);
      await allocateHats();
      return { ok: true, state: state() };
    } catch (error) {
      return { ok: false, error: (error as Error).message };
    }
  };

  const runPhrase = (phrase: string): Promise<RunResult> => {
    let command: unknown;
    try {
      command = phraseToCommand(phrase);
    } catch (error) {
      return Promise.resolve({ ok: false, error: (error as Error).message });
    }
    return runCommand(command);
  };

  await allocateHats();
  return { ide, hats, engine, state, runCommand, runPhrase, allocateHats };
}
