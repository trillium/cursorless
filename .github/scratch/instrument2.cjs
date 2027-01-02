// Makes parse-tree log every event that can start a JSON grammar load, and
// stretches each load by a random time up to GRAMMAR_DELAY ms.
const fs = require("node:fs"); const path = require("node:path");
const root = "packages/test-runner/.vscode-test/extensions";
const dir = path.join(root, fs.readdirSync(root).find((d) => d.startsWith("pokey.parse-tree-")), "out");
const edit = (name, swaps) => { const f = path.join(dir, name); let s = fs.readFileSync(f, "utf8"); for (const [a, b] of swaps) { if (s.split(a).length !== 2) throw new Error("no single match: " + a); s = s.replace(a, () => b); } fs.writeFileSync(f, s); };
edit("extension.js", [
  ["const initParser =", `const __log = (o) => require("node:fs").appendFileSync(process.env.GRAMMAR_LOG, JSON.stringify({ loop: process.env.LOOP, t: Math.round(performance.now() * 10) / 10, ...o }) + "\\n");
const __eds = () => vscode_1.window.visibleTextEditors.map((x) => x.document.languageId + " " + x.document.uri.toString() + (x.document.isClosed ? " closed" : ""));
let __n = 0;
const initParser =`],
  ["    async function loadLanguage(languageId) {\n", `    async function loadLanguage(languageId) {
        const __by = /openDocumentIfVisible/.test(new Error().stack) ? "parse-tree:open" : /openAllVisible/.test(new Error().stack) ? "parse-tree:visible" : /openDocument/.test(new Error().stack) ? "parse-tree:other" : "cursorless";
        const __id = ++__n;
        if (languageId === "json") __log({ e: "ask", id: __id, by: __by, have: languages_1.languages.json.parser != null, editors: __eds() });
`],
  ["        const lang = await web_tree_sitter_1.Language.load(wasm);", `        if (languageId === "json") __log({ e: "load-start", id: __id, by: __by });
        const lang = await web_tree_sitter_1.Language.load(wasm);
        await new Promise((r) => setTimeout(r, Math.random() * Number(process.env.GRAMMAR_DELAY)));
        if (languageId === "json") __log({ e: "load-end", id: __id, by: __by, replaces: language.parser != null });`],
  ["            trees.updateTree(language.parser, edit);", `            try { trees.updateTree(language.parser, edit); } catch (error) { __log({ e: "edit-failed", languageId: edit.document.languageId, uri: edit.document.uri.toString(), message: error.message }); throw error; }`],
  ["    async function openAllVisibleDocuments() {\n", `    async function openAllVisibleDocuments() {
        __log({ e: "visible", editors: __eds() });
`],
  ["    async function openDocumentIfVisible(document) {\n", `    async function openDocumentIfVisible(document) {
        __log({ e: "opened", languageId: document.languageId, uri: document.uri.toString(), visible: (0, utils_1.isDocumentVisible)(document), editors: __eds() });
`],
]);
console.log("instrumented", dir);
