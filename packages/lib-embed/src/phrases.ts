// A small spoken-form grammar for trying commands in a page:
// `take|chuck|change [color] <letter word>`.
//
// The letter words and color words are Cursorless's own defaults
// (graphemeDefaultSpokenForms, hatColorReferences); only the three verbs and
// the sentence shape are defined here. Full spoken forms need the Talon phrase
// layer and are not supported.

import {
  graphemeDefaultSpokenForms,
  hatColorReferences,
  LATEST_VERSION,
} from "@cursorless/lib-common";

/** Letter word → letter, e.g. "air" → "a" (the default alphabet only). */
export const ALPHABET: Record<string, string> = Object.fromEntries(
  Object.entries(graphemeDefaultSpokenForms)
    .filter(([grapheme]) => /^[a-z]$/u.test(grapheme))
    .map(([grapheme, word]) => [word, grapheme]),
);

/** Spoken color word → hat color, for the colors enabled by default. */
export const COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(hatColorReferences)
    .filter(([, ref]) => !("visibility" in ref))
    .map(([color, ref]) => [ref.defaultSpokenForm, color]),
);

export const ACTIONS: Record<string, string> = {
  take: "setSelection",
  chuck: "remove",
  change: "clearAndSetSelection",
};

/** Translate "take blue air" into a Cursorless command; throws on unsupported phrases. */
export function phraseToCommand(phrase: string) {
  const words = phrase.trim().toLowerCase().split(/\s+/u).filter(Boolean);
  const [verb, ...rest] = words;
  const name = ACTIONS[verb];
  if (!name) {
    throw new Error(
      `Unsupported action "${verb ?? ""}". Supported: ${Object.keys(ACTIONS).join(", ")}`,
    );
  }
  let color = "default";
  if (rest.length === 2 && rest[0] in COLORS) {
    color = COLORS[rest.shift()!];
  }
  if (rest.length !== 1 || !(rest[0] in ALPHABET)) {
    throw new Error(
      `Expected "${verb} [color] <letter word>", e.g. "${verb} air". Full spoken forms are not supported.`,
    );
  }
  return {
    version: LATEST_VERSION,
    spokenForm: phrase.trim(),
    usePrePhraseSnapshot: false,
    action: {
      name,
      target: {
        type: "primitive",
        mark: {
          type: "decoratedSymbol",
          symbolColor: color,
          character: ALPHABET[rest[0]],
        },
      },
    },
  };
}
