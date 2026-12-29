import assert from "node:assert/strict";
import { asyncSafety, FakeIDE } from "@cursorless/lib-common";
import { FileSystemRawTreeSitterQueryProvider } from "@cursorless/lib-node-common";
import { TestFileSystem } from "../testUtil/TestFileSystem";
import { TestTreeSitter } from "../testUtil/TestTreeSitter";
import { LanguageDefinitionsImpl } from "./LanguageDefinitions";

// Bug: opening a document and showing it each asked for its language before the
// first load finished, so the grammar was requested twice. The VS Code
// parse-tree extension then loads a second copy, the document's tree stops
// updating, and the e2e Performance suite failed to find JSON strings, keys and
// values.
suite("Language definitions", () => {
  test(
    "overlapping loads of one language request its grammar once",
    asyncSafety(async () => {
      const ide = new FakeIDE();
      const treeSitter = new RecordingTreeSitter();
      const languageDefinitions = await LanguageDefinitionsImpl.create(
        ide,
        treeSitter,
        new FileSystemRawTreeSitterQueryProvider(
          ide,
          new TestFileSystem(ide.runMode, "testCursorlessDir"),
        ),
      );

      await Promise.all([
        languageDefinitions.loadLanguage("json"),
        languageDefinitions.loadLanguage("json"),
      ]);

      assert.deepEqual(treeSitter.requestedLanguageIds, ["json"]);
      assert.ok(languageDefinitions.get("json") != null);
    }),
  );
});

class RecordingTreeSitter extends TestTreeSitter {
  readonly requestedLanguageIds: string[] = [];

  loadLanguage(languageId: string): Promise<boolean> {
    this.requestedLanguageIds.push(languageId);
    return super.loadLanguage(languageId);
  }
}
