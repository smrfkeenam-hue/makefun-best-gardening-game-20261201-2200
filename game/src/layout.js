// MOSSVALE's layout: every rect the renderer draws and the input hit-tests, computed
// from the one LAYOUT table in config.js. One source of truth, so a click always lands
// where the drawing says it does.

import { GRID, LAYOUT } from './config.js';

/** The rect of plot `index` (row-major, 0-23) in the beds area. */
export function plotRect(index) {
  const { beds } = LAYOUT;
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: beds.x + col * (beds.plotW + beds.gapX),
    y: beds.y + row * (beds.plotH + beds.gapY),
    w: beds.plotW,
    h: beds.plotH,
  };
}

/** The rect of seed-packet row `i` (0-4) in the seeds panel. */
export function seedRowRect(i) {
  const { seeds } = LAYOUT;
  return { x: seeds.x + 6, y: seeds.y + 30 + i * 32, w: seeds.w - 12, h: 30 };
}

/** The small BUY button at the right end of seed-packet row `i`. */
export function seedBuyRect(i) {
  const row = seedRowRect(i);
  return { x: row.x + row.w - 48, y: row.y + 4, w: 44, h: 22 };
}

/** The rect of tool button `i` (0-2) in the tools panel. */
export function toolRect(i) {
  const { tools } = LAYOUT;
  const w = (tools.w - 12 - 2 * 6) / 3;
  return { x: tools.x + 6 + i * (w + 6), y: tools.y + 26, w, h: 42 };
}

/** The SELL button inside the harvest basket panel. */
export function sellRect() {
  const { basket } = LAYOUT;
  return { x: basket.x + basket.w - 96, y: basket.y + basket.h - 34, w: 88, h: 26 };
}

/** The END DAY button in the bottom bar. */
export function endDayRect() {
  const { bottom } = LAYOUT;
  return { x: bottom.x + bottom.w - 150, y: bottom.y + 8, w: 140, h: 40 };
}

/** The HELP button in the bottom bar. */
export function helpRect() {
  const { bottom } = LAYOUT;
  return { x: bottom.x + bottom.w - 300, y: bottom.y + 8, w: 140, h: 40 };
}

export function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}
