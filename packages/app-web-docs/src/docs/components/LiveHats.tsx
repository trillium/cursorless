import BrowserOnly from "@docusaurus/BrowserOnly";
import { useColorMode } from "@docusaurus/theme-common";
import type { CursorlessSession } from "@cursorless/lib-embed";
import { hatCss, hatsByLine } from "@cursorless/lib-embed/hats";
import { renderLine } from "@cursorless/lib-embed/dom";
import type { JSX } from "react";
import { useEffect, useRef, useState } from "react";
import styles from "./LiveHats.module.css";

interface Props {
  initialText: string;
  initialPhrase?: string;
}

function LiveHatsInner({
  initialText,
  initialPhrase = "take air",
}: Props): JSX.Element {
  const { colorMode } = useColorMode();
  const textRef = useRef<HTMLDivElement>(null);
  const [session, setSession] = useState<CursorlessSession>();
  const [phrase, setPhrase] = useState(initialPhrase);
  const [message, setMessage] = useState("Loading the Cursorless engine…");
  // Phrases that work on the hats the engine actually assigned, so the hint
  // never names a letter that has no hat.
  const [examples, setExamples] = useState<string[]>([]);
  // Bumped after every command so the text is redrawn from the session.
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // The engine is a separate chunk, fetched only once the page is shown;
      // drawing hats needs only the engine-free ./hats and ./dom entries.
      const { createSession, ALPHABET } = await import("@cursorless/lib-embed");
      const created = await createSession(initialText, {
        cursor: { line: 0, character: 0 },
      });
      if (!cancelled) {
        const wordByLetter = Object.fromEntries(
          Object.entries(ALPHABET).map(([word, letter]) => [letter, word]),
        );
        const hats = created.state().hats;
        const plain = hats.filter(
          (h) => h.style === "default" && wordByLetter[h.char] != null,
        );
        const found = [
          plain[0],
          plain[Math.floor(plain.length / 2)],
          plain.at(-1),
        ]
          .filter((h) => h != null)
          .map((h) => wordByLetter[h.char]);
        const verbs = ["take", "chuck", "change"];
        setExamples(found.map((word, i) => `"${verbs[i]} ${word}"`));
        setSession(created);
        setMessage(`Cursorless assigned ${hats.length} hats. Try a phrase.`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialText]);

  useEffect(() => {
    const container = textRef.current;
    if (container == null || session == null) {
      return;
    }
    const { text, hats } = session.state();
    const byLine = hatsByLine(hats);
    const selections = session.ide.editor.selections;
    container.textContent = "";
    for (const [i, line] of text.split("\n").entries()) {
      const div = container.ownerDocument.createElement("div");
      renderLine(div, line, byLine.get(i), {
        theme: colorMode,
        selected: (offset) =>
          selections.some(
            (s) =>
              !s.isEmpty &&
              (s.start.line < i ||
                (s.start.line === i && s.start.character <= offset)) &&
              (s.end.line > i ||
                (s.end.line === i && offset < s.end.character)),
          ),
      });
      container.append(div);
    }
  }, [session, revision, colorMode]);

  async function run(): Promise<void> {
    if (session == null) {
      return;
    }
    const result = await session.runPhrase(phrase);
    setMessage(
      result.ok
        ? `"${phrase}" ran.`
        : `${result.error} Try ${examples.join(", ")}.`,
    );
    setRevision((r) => r + 1);
  }

  return (
    <div className={styles.box}>
      <style>{hatCss()}</style>
      <div ref={textRef} className={styles.text} />
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <input
          aria-label="Cursorless phrase"
          value={phrase}
          onChange={(e) => setPhrase(e.target.value)}
        />
        <button type="submit" disabled={session == null}>
          Run
        </button>
      </form>
      <p role="status" className={styles.status}>
        {message}
      </p>
    </div>
  );
}

/**
 * The real Cursorless engine on a short text, in the page. Say `take`, `chuck`
 * or `change` plus a hat, such as `take air`.
 */
export function LiveHats(props: Props): JSX.Element {
  return (
    <BrowserOnly fallback={<p>Loading the Cursorless demo…</p>}>
      {() => <LiveHatsInner {...props} />}
    </BrowserOnly>
  );
}
