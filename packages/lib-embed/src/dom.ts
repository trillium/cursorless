// Drawing hats into a DOM. Every function takes the element or Document to
// draw into, so nothing here reads DOM globals: it works in any page, an
// Electron renderer, or a DOM emulation such as jsdom.

import type { Theme } from "./hats";
import { hatColor, hatSvg, splitHatStyle } from "./hats";

/** One hat as an element (`<i class="cl-hat">` holding the shape's SVG). */
export function hatElement(
  doc: Document,
  style: string,
  theme: Theme = "light",
): HTMLElement {
  const { color, shape } = splitHatStyle(style);
  const el = doc.createElement("i");
  el.className = "cl-hat";
  el.dataset.hat = style;
  el.dataset.shape = shape;
  el.style.setProperty("--hat", hatColor(color, theme));
  el.innerHTML = hatSvg(shape);
  return el;
}

/**
 * Draws one line of text into `el`: a `.cl-ch` span per character, with the
 * hat for that character (if any) inside it. Runs of non-space characters sit
 * in a `.cl-word` span so a line wraps between words, not inside them.
 * `selected` marks characters to draw as selected, by UTF-16 offset.
 */
export function renderLine(
  el: HTMLElement,
  text: string,
  hats: ReadonlyMap<number, string> | undefined,
  options: { theme?: Theme; selected?: (offset: number) => boolean } = {},
): void {
  const doc = el.ownerDocument;
  el.textContent = "";
  let offset = 0;
  let word: HTMLElement | null = null;
  for (const c of text) {
    const span = doc.createElement("span");
    span.className =
      options.selected?.(offset) === true ? "cl-ch cl-sel" : "cl-ch";
    span.textContent = c;
    const style = hats?.get(offset);
    if (style != null) {
      span.prepend(hatElement(doc, style, options.theme));
    }
    if (/\s/u.test(c)) {
      word = null;
      el.append(span);
    } else {
      if (word == null) {
        word = doc.createElement("span");
        word.className = "cl-word";
        el.append(word);
      }
      word.append(span);
    }
    offset += c.length;
  }
}
