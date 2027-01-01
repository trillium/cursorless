// A TreeSitter for the Cursorless engine that runs wherever web-tree-sitter
// does: a page, an Electron window, a worker or Node. The host says where the
// parser runtime and each grammar come from, so no file system is assumed.

import type { Tree } from "web-tree-sitter";
import { Language, Parser, Query } from "web-tree-sitter";
import type { TextDocument, TreeSitter } from "@cursorless/lib-common";

/** A grammar's `.wasm` file: a URL (or path, in Node) to fetch, or its bytes. */
export type GrammarSource = string | Uint8Array;

export interface WebTreeSitterOptions {
  /**
   * URL of web-tree-sitter's runtime `web-tree-sitter.wasm`. Leave out in Node,
   * where the package finds the file next to itself.
   */
  runtime?: string;
  /** The grammar for each language id; a language without one is not parsed. */
  grammars: Record<string, GrammarSource>;
}

interface LoadedLanguage {
  language: Language;
  parser: Parser;
}

interface CachedTree {
  version: number;
  languageId: string;
  tree: Tree;
}

export class WebTreeSitter implements TreeSitter {
  private runtimeReady?: Promise<void>;
  private readonly languages = new Map<string, Promise<LoadedLanguage>>();
  private readonly loaded = new Map<string, LoadedLanguage>();
  // Keyed by document uri. The engine asks for a tree many times while it
  // resolves one command, so each document version is parsed only once.
  private readonly trees = new Map<string, CachedTree>();

  constructor(private readonly options: WebTreeSitterOptions) {}

  async loadLanguage(languageId: string): Promise<boolean> {
    const source = this.options.grammars[languageId];
    if (source === undefined) {
      return false;
    }
    let pending = this.languages.get(languageId);
    if (pending === undefined) {
      pending = this.load(source);
      this.languages.set(languageId, pending);
    }
    try {
      this.loaded.set(languageId, await pending);
    } catch (error) {
      // Let the next call retry, e.g. after a network failure.
      this.languages.delete(languageId);
      throw error;
    }
    return true;
  }

  getTree(document: TextDocument): Tree {
    const { languageId, version } = document;
    const key = document.uri.toString();
    const cached = this.trees.get(key);
    if (
      cached != null &&
      cached.version === version &&
      cached.languageId === languageId
    ) {
      return cached.tree;
    }

    const loaded = this.loaded.get(languageId);
    if (loaded == null) {
      throw new Error(`Language not loaded: ${languageId}`);
    }
    const tree = loaded.parser.parse(document.getText());
    if (tree == null) {
      throw new Error(`Failed to parse document with language ${languageId}`);
    }
    // web-tree-sitter trees live in wasm memory and are not garbage collected.
    cached?.tree.delete();
    this.trees.set(key, { version, languageId, tree });
    return tree;
  }

  createQuery(languageId: string, source: string): Query | undefined {
    const loaded = this.loaded.get(languageId);
    return loaded == null ? undefined : new Query(loaded.language, source);
  }

  private async load(source: GrammarSource): Promise<LoadedLanguage> {
    const { runtime } = this.options;
    this.runtimeReady ??= Parser.init(
      runtime === undefined ? undefined : { locateFile: () => runtime },
    );
    await this.runtimeReady;
    const language = await Language.load(source);
    const parser = new Parser();
    parser.setLanguage(language);
    return { language, parser };
  }
}
