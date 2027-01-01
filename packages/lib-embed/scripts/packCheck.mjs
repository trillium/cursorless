// Asks: "pack lib-embed, install the tarball in a scratch app, typecheck an
// import and run createSession in Node" - what an app outside this repository
// does. It needs network access for the tarball's dependencies (web-tree-sitter
// and vscode-uri).

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const packageDir = path.resolve(import.meta.dirname, "..");
const scratch = mkdtempSync(path.join(tmpdir(), "lib-embed-pack-"));

function run(command, args, cwd) {
  return execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

try {
  run("pnpm", ["build"], packageDir);
  const packDir = path.join(scratch, "pack");
  mkdirSync(packDir);
  run("pnpm", ["pack", "--pack-destination", packDir], packageDir);
  const [tarball] = readdirSync(packDir);
  assert.ok(tarball?.endsWith(".tgz"), "pnpm pack wrote a .tgz");

  const app = path.join(scratch, "app");
  mkdirSync(app);
  writeFileSync(
    path.join(app, "package.json"),
    JSON.stringify({ name: "scratch-app", private: true, type: "module" }),
  );
  run(
    "npm",
    ["install", "--no-audit", "--no-fund", path.join(packDir, tarball)],
    app,
  );

  const packed = path.join(
    app,
    "node_modules",
    "@cursorless",
    "lib-embed",
    "dist",
  );
  for (const file of readdirSync(packed).filter((f) => f.endsWith(".d.ts"))) {
    assert.doesNotMatch(
      readFileSync(path.join(packed, file), "utf8"),
      /from ['"]@cursorless\/(?!lib-embed)/u,
      `${file} imports an unpublished workspace package`,
    );
  }

  // Typecheck against the packed declarations alone. skipLibCheck hides
  // web-tree-sitter's own missing @types/emscripten, so a declaration that
  // still imports an unpublished workspace package would not fail on its own;
  // the ts-expect-error line does, because that import would make the type any.
  writeFileSync(
    path.join(app, "types.ts"),
    `import { createSession, type CursorlessSession, type SessionHat } from "@cursorless/lib-embed";
import { hatElement } from "@cursorless/lib-embed/dom";
import { queryProvider } from "@cursorless/lib-embed/queries";

const session: Promise<CursorlessSession> = createSession("hello world", {
  treeSitterQueryProvider: queryProvider,
});
const hats = async (): Promise<SessionHat[]> => (await session).state().hats;
const element: typeof hatElement = hatElement;
// @ts-expect-error runMode comes from lib-common's FakeIDE and is a string union
const wrong: number = (await session).ide.runMode;
export { hats, element, wrong };
`,
  );
  writeFileSync(
    path.join(app, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        module: "esnext",
        moduleResolution: "bundler",
        target: "es2022",
        lib: ["es2023", "dom"],
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: [],
      },
      include: ["types.ts"],
    }),
  );
  const tsc = path.join(
    path.dirname(
      createRequire(import.meta.url).resolve("typescript/package.json"),
    ),
    "bin",
    "tsc",
  );
  run(process.execPath, [tsc, "-p", path.join(app, "tsconfig.json")], app);

  // Run the installed package in Node: take the token under the first default
  // hat and expect exactly that token selected.
  writeFileSync(
    path.join(app, "run.mjs"),
    `import { ALPHABET, createSession } from "@cursorless/lib-embed";
const session = await createSession("apple banana");
const before = session.state();
const hat = before.hats.find((h) => h.style === "default");
const word = Object.keys(ALPHABET).find((w) => ALPHABET[w] === hat.char);
const result = await session.runPhrase("take " + word);
console.log(JSON.stringify({ before, hat, result }));
`,
  );
  const { before, hat, result } = JSON.parse(
    run(process.execPath, ["run.mjs"], app),
  );
  assert.equal(before.text, "apple banana");
  const expected = before.text.split(" ").find((token, i, tokens) => {
    const start = tokens.slice(0, i).join(" ").length + (i > 0 ? 1 : 0);
    return hat.character >= start && hat.character < start + token.length;
  });
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.deepEqual(result.state.selections, [expected]);
  console.log("pack check passed");
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
