// The web demo page: a document, its hats and a command box, all from
// @cursorless/lib-embed. This file is only the page's wiring.

import runtimeUrl from "web-tree-sitter/web-tree-sitter.wasm?url";
import type { CursorlessSession, RunResult } from "@cursorless/lib-embed";
import {
  WebTreeSitter,
  createSession,
  hatCss,
  hatsByLine,
  phraseToCommand,
} from "@cursorless/lib-embed";
import { renderLine } from "@cursorless/lib-embed/dom";
import typescriptGrammarUrl from "@cursorless/tree-sitter-wasms/out/tree-sitter-typescript.wasm?url";

let session: CursorlessSession;
const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

const style = document.createElement("style");
style.textContent = hatCss();
document.head.append(style);

/** Code scopes (take funk, take state) need a parser; plaintext needs none. */
async function load(text: string, languageId = "plaintext") {
  if (languageId === "typescript") {
    // The queries are a separate chunk, fetched only when code is parsed.
    const { queryProvider } = await import("@cursorless/lib-embed/queries");
    session = await createSession(text, {
      languageId,
      treeSitter: new WebTreeSitter({
        runtime: runtimeUrl,
        grammars: { typescript: typescriptGrammarUrl },
      }),
      treeSitterQueryProvider: queryProvider,
    });
  } else {
    session = await createSession(text);
  }
  render();
}

function render() {
  const editor = session.ide.editor;
  const doc = editor.document;
  const hats = hatsByLine(session.state().hats);
  const sels = editor.selections.map((s) => [
    doc.offsetAt(s.start),
    doc.offsetAt(s.end),
  ]);
  const el = $("doc");
  el.textContent = "";
  let lineStart = 0;
  for (const [line, lineText] of doc.getText().split("\n").entries()) {
    if (line > 0) {
      el.append("\n");
    }
    const start = lineStart;
    const lineEl = document.createElement("span");
    renderLine(lineEl, lineText, hats.get(line), {
      selected: (character) =>
        sels.some(([a, b]) => start + character >= a && start + character < b),
    });
    el.append(lineEl);
    lineStart += lineText.length + 1;
  }
}

// Strings are matched first, so digits and words inside them are never re-tokenized.
const JSON_TOKEN =
  /("(?:[^"\\]|\\.)*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/gu;

function tokenClass(m: RegExpMatchArray): string {
  if (m[1] != null) {
    return m[2] == null ? "json-str" : "json-key";
  }
  return /^[tfn]/u.test(m[0]) ? "json-lit" : "json-num";
}

/** Shows `value` as indented JSON with token spans; text nodes only, so pasted JSON cannot inject markup. */
function showJson(el: HTMLElement, value: unknown) {
  const text = JSON.stringify(value, null, 2);
  el.textContent = "";
  let last = 0;
  for (const m of text.matchAll(JSON_TOKEN)) {
    el.append(text.slice(last, m.index));
    const span = document.createElement("span");
    span.className = tokenClass(m);
    span.textContent = m[1] ?? m[0];
    el.append(span, m[2] ?? "");
    last = m.index + m[0].length;
  }
  el.append(text.slice(last));
}

function showResult(result: RunResult): RunResult {
  const status = $("status");
  if (result.ok) {
    render();
    status.className = "ok";
    status.textContent = `ok: ${JSON.stringify(result.state)}`;
  } else {
    status.className = "err";
    status.textContent = `error: ${result.error}`;
  }
  return result;
}

const runCommand = async (command: unknown) => {
  showJson($("last"), command);
  return showResult(await session.runCommand(command));
};

const runPhrase = (phrase: string) => {
  let command: unknown;
  try {
    command = phraseToCommand(phrase);
  } catch (error) {
    return Promise.resolve(
      showResult({ ok: false, error: (error as Error).message }),
    );
  }
  return runCommand(command);
};

const runInput = () => {
  const v = $<HTMLInputElement>("cmd").value;
  return v.trim().startsWith("{") ? runCommand(JSON.parse(v)) : runPhrase(v);
};

$("run").addEventListener("click", () => void runInput());
$<HTMLInputElement>("cmd").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    void runInput();
  }
});
$("runjson").addEventListener("click", () => {
  try {
    void runCommand(JSON.parse($<HTMLTextAreaElement>("json").value));
  } catch (error) {
    $("status").className = "err";
    $("status").textContent = `invalid JSON: ${(error as Error).message}`;
  }
});
$("load").addEventListener(
  "click",
  () =>
    void load(
      $<HTMLTextAreaElement>("text").value,
      $<HTMLSelectElement>("language").value,
    ),
);

(globalThis as unknown as Record<string, unknown>).__cursorless = {
  runPhrase,
  runCommand,
  load,
  state: () => session.state(),
};
await load($<HTMLTextAreaElement>("text").value);
document.body.dataset.ready = "1";
