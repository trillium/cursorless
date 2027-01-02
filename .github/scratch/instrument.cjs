// Makes parse-tree write one line per document opening and per grammar request.
const fs = require("node:fs");
const path = require("node:path");
const root = path.join("packages/test-runner/.vscode-test/extensions");
const dir = fs.readdirSync(root).find((d) => d.startsWith("pokey.parse-tree-"));
const file = path.join(root, dir, "out/extension.js");
let s = fs.readFileSync(file, "utf8");
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error("no single match: " + a); s = s.replace(a, () => b); };
swap("const initParser =", `const __log = (o) => require("node:fs").appendFileSync(process.env.GRAMMAR_LOG, JSON.stringify({ loop: process.env.LOOP, t: Math.round(performance.now() * 10) / 10, ...o }) + "\\n");
const initParser =`);
swap("        const lang = await web_tree_sitter_1.Language.load(wasm);", `        const __by = new Error().stack.includes("openDocument") ? "parse-tree" : "cursorless";
        __log({ e: "load-start", languageId, by: __by });
        const lang = await web_tree_sitter_1.Language.load(wasm);
        __log({ e: "load-end", languageId, by: __by, replaces: language.parser != null });`);
swap("    async function openDocumentIfVisible(document) {", `    async function openDocumentIfVisible(document) {
        __log({ e: "opened", languageId: document.languageId, uri: document.uri.toString(), visible: (0, utils_1.isDocumentVisible)(document), editors: vscode_1.window.visibleTextEditors.map((x) => x.document.languageId + " " + x.document.uri.toString() + (x.document === document ? " same" : " other") + (x.document.isClosed ? " closed" : "")) });`);
fs.writeFileSync(file, s);
console.log("instrumented", file);
