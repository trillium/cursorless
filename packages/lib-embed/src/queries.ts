// Cursorless's tree-sitter queries (resources/queries/*.scm) as a provider to
// pass to createSession. They are a separate entry so that pages which do not
// parse code never load them.

import type { RawTreeSitterQueryProvider } from "@cursorless/lib-common";
import { queries } from "./queries.generated";

export const queryProvider: RawTreeSitterQueryProvider = {
  onChanges: () => ({ dispose: () => undefined }),
  readQuery: (name) => Promise.resolve(queries[name]),
};
