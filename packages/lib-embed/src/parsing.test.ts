// Asks: "take funk, take state and chuck state on TypeScript in Node".
// The fixture is the lab proof's TypeScript document; the cursor sits in the
// first function's second line.

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { LATEST_VERSION } from "@cursorless/lib-common";
import type { RawTreeSitterQueryProvider } from "@cursorless/lib-common";
import { createSession } from "./session";
import { WebTreeSitter } from "./webTreeSitter";

const text = `function alpha(a: number) {
  const b = a + 1;
  return b;
}

function beta() {
  return alpha(2);
}
`;

const wasmsDir = path.join(
  path.dirname(
    createRequire(import.meta.url).resolve(
      "@cursorless/tree-sitter-wasms/package.json",
    ),
  ),
  "out",
);

function command(actionName: string, scopeType: string, spokenForm: string) {
  return {
    version: LATEST_VERSION,
    spokenForm,
    usePrePhraseSnapshot: false,
    action: {
      name: actionName,
      target: {
        type: "primitive",
        modifiers: [
          { type: "containingScope", scopeType: { type: scopeType } },
        ],
      },
    },
  };
}

// The queries module is generated from resources/queries and not committed, so
// a checkout that has not built yet writes it here first.
let queryProvider: RawTreeSitterQueryProvider;

function typescriptSession() {
  return createSession(text, {
    cursor: { line: 1, character: 10 },
    languageId: "typescript",
    treeSitter: new WebTreeSitter({
      grammars: {
        typescript: path.join(wasmsDir, "tree-sitter-typescript.wasm"),
      },
    }),
    treeSitterQueryProvider: queryProvider,
  });
}

suite("lib-embed/parsing", () => {
  suiteSetup(async () => {
    // A variable specifier, because the script is plain JavaScript without types.
    const generator = "../scripts/generateQueries.mjs";
    await import(generator);
    ({ queryProvider } = await import("./queries"));
  });

  test("take funk selects the containing function", async () => {
    const session = await typescriptSession();
    const result = await session.runCommand(
      command("setSelection", "namedFunction", "take funk"),
    );
    assert.ok(result.ok);
    assert.deepEqual(result.state.selections, [
      "function alpha(a: number) {\n  const b = a + 1;\n  return b;\n}",
    ]);
  });

  test("take state selects the containing statement", async () => {
    const session = await typescriptSession();
    const result = await session.runCommand(
      command("setSelection", "statement", "take state"),
    );
    assert.ok(result.ok);
    assert.deepEqual(result.state.selections, ["const b = a + 1;"]);
  });

  test("chuck state removes the containing statement", async () => {
    const session = await typescriptSession();
    const result = await session.runCommand(
      command("remove", "statement", "chuck state"),
    );
    assert.ok(result.ok);
    assert.equal(result.state.text, text.replace("  const b = a + 1;\n", ""));
  });
});
