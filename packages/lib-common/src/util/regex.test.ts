import assert from "node:assert/strict";
import { getTrailingWhitespace } from "./regex";

suite("getTrailingWhitespace", () => {
  test("returns the whitespace run at the end of the text", () => {
    assert.equal(getTrailingWhitespace("foo  \t\n"), "  \t\n");
  });

  test("returns empty string when text does not end in whitespace", () => {
    assert.equal(getTrailingWhitespace("foo bar"), "");
    assert.equal(getTrailingWhitespace(""), "");
  });

  test("returns the whole text when it is all whitespace", () => {
    assert.equal(getTrailingWhitespace(" \t "), " \t ");
  });

  test("ignores a long run of spaces that does not end the string", () => {
    const text = `${" ".repeat(100_000)}x`;
    assert.equal(getTrailingWhitespace(text), "");
  });

  test("returns only the final run when earlier runs exist", () => {
    assert.equal(getTrailingWhitespace("a   b  "), "  ");
  });
});
