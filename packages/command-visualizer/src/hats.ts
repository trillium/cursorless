// Hat drawing data for other packages: the theme hexes and the hat shape paths.
//
// Both stay defined in ./data, with their provenance notes and the shape drift
// test. This file only gives them an importable path, so a page that draws hats
// (e.g. @cursorless/lib-embed) reuses them instead of carrying another copy.

export { COLOR_MATRIX, type Theme } from "./data/colors";
export { SHAPE_PATHS, type ShapePath } from "./data/shapes";
export { symbolSheet } from "./render/symbols";
