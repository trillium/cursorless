// Hat styles, colors, SVGs and CSS for drawing Cursorless hats anywhere.
// Plain data and strings: no DOM, no Node, so it runs in a page, an Electron
// renderer or main process, a worker or Node. DOM drawing is in ./dom.
//
// Nothing here is new data. The color names, shape names and size constants
// come from @cursorless/lib-common; the theme hexes and the shape paths come
// from @cursorless/command-visualizer/hats, which mirrors app-vscode's config
// defaults and resources/images/hats/*.svg (with a drift test).

import { COLOR_MATRIX, SHAPE_PATHS } from "@cursorless/command-visualizer/hats";
import type { Theme } from "@cursorless/command-visualizer/hats";
import {
  DEFAULT_HAT_HEIGHT_EM,
  DEFAULT_VERTICAL_OFFSET_EM,
  defaultShapeAdjustments,
  HAT_COLORS,
  HAT_NON_DEFAULT_SHAPES,
  HAT_SHAPES,
  hatShapeReferences,
} from "@cursorless/lib-common";
import type { HatColor, HatShape, HatStyleMap } from "@cursorless/lib-common";

export type { Theme } from "@cursorless/command-visualizer/hats";

/**
 * The hat styles VS Code enables out of the box: the default color plus the
 * five named colors (app-vscode `cursorless.hatEnablement.colors` defaults),
 * default shape only (`cursorless.hatEnablement.shapes` defaults to all off).
 * Penalties follow VscodeEnabledHatStyleManager: 0 for default, 1 otherwise.
 */
export function defaultHatStyles(): HatStyleMap {
  const out: HatStyleMap = {};
  for (const color of HAT_COLORS) {
    if (color.startsWith("userColor")) {
      continue;
    }
    out[color] = { penalty: color === "default" ? 0 : 1 };
  }
  return out;
}

/** Split a hat style name such as "blue" or "blue-bolt" into color and shape. */
export function splitHatStyle(style: string): {
  color: HatColor;
  shape: HatShape;
} {
  const dash = style.indexOf("-");
  if (dash === -1) {
    return { color: style as HatColor, shape: "default" };
  }
  return {
    color: style.slice(0, dash) as HatColor,
    shape: style.slice(dash + 1) as HatShape,
  };
}

/** The CSS color VS Code uses for a hat color in a theme. */
export function hatColor(color: HatColor, theme: Theme = "light"): string {
  return COLOR_MATRIX[theme][color] ?? COLOR_MATRIX[theme].default;
}

/** A hat shape as an inline SVG, filled with `currentColor`. */
export function hatSvg(shape: HatShape = "default"): string {
  const { d, fillRule } = SHAPE_PATHS[shape] ?? SHAPE_PATHS.default;
  const rule =
    fillRule === "evenodd" ? ' fill-rule="evenodd" clip-rule="evenodd"' : "";
  return `<svg viewBox="0 0 12 9" aria-hidden="true"><path fill="currentColor" d="${d}"${rule}/></svg>`;
}

/**
 * CSS for hats drawn with `hatElement` from ./dom: sized and placed as VS Code's
 * hat renderer does (DEFAULT_HAT_HEIGHT_EM tall, less each shape's size
 * adjustment, centred DEFAULT_VERTICAL_OFFSET_EM above the ascent line), with
 * no advance, so text does not move.
 */
export function hatCss(): string {
  const base = `.cl-ch{position:relative;display:inline-block;white-space:pre}
.cl-word{white-space:nowrap}
.cl-sel{background:#ffd54a66;outline:1px solid #e0a800}
.cl-hat{--h:${DEFAULT_HAT_HEIGHT_EM}em;--w:calc(var(--h)*12/9);display:inline-block;vertical-align:text-top;position:relative;top:calc(-${DEFAULT_VERTICAL_OFFSET_EM}em - var(--h)/2);left:calc(50% - var(--w)/2);width:var(--w);height:var(--h);margin-right:calc(-1*var(--w));color:var(--hat);pointer-events:none}
.cl-hat svg{display:block;width:100%;height:100%;overflow:visible}`;
  const perShape = HAT_SHAPES.map((shape) => {
    const size = defaultShapeAdjustments[shape].sizeAdjustment ?? 0;
    const h = Number((DEFAULT_HAT_HEIGHT_EM * (1 + size / 100)).toFixed(4));
    return `.cl-hat[data-shape="${shape}"]{--h:${h}em}`;
  }).join("\n");
  return `${base}\n${perShape}\n`;
}

/** Hat style by line, then by UTF-16 character offset in that line. */
export type HatsByLine = Map<number, Map<number, string>>;

export function hatsByLine(
  hats: readonly { style: string; line: number; character: number }[],
): HatsByLine {
  const out: HatsByLine = new Map();
  for (const h of hats) {
    let line = out.get(h.line);
    if (line == null) {
      line = new Map();
      out.set(h.line, line);
    }
    line.set(h.character, h.style);
  }
  return out;
}

/**
 * The non-default hat shapes in Cursorless's own order (HAT_NON_DEFAULT_SHAPES),
 * with their default spoken forms (hatShapeReferences) and SVGs, e.g.
 * `{ id: "crosshairs", spoken: "cross", svg }`.
 */
export function hatShapes(): { id: HatShape; spoken: string; svg: string }[] {
  return HAT_NON_DEFAULT_SHAPES.map((id) => ({
    id,
    spoken: hatShapeReferences[id].defaultSpokenForm,
    svg: hatSvg(id),
  }));
}
