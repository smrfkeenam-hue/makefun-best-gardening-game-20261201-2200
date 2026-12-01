// MOSSVALE's renderer: everything the player sees, painted on one canvas.
// The beds are the hero; the sidebar carries the season calendar, the seed packets,
// the harvest basket and the tools; the top bar carries the day, the weather and the
// coins. No images, no fonts to load: every plant is drawn from shapes, so the game
// looks the same offline and in a screenshot.

import {
  CROP_IDS, CROPS, DAYS_TOTAL, FESTIVAL_GOAL, FONT, LAYOUT, PALETTE,
  SEASONS, STAGE_NAMES, TOOLS, TOOL_IDS,
} from './config.js';
import { endDayRect, helpRect, inside, plotRect, seedBuyRect, seedRowRect, sellRect, toolRect } from './layout.js';
import { basketCount, basketValue, plotReady, seasonOf, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FESTIVAL = 'festival';
export const SCREEN_HELP = 'help';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A tiny weather glyph, drawn from shapes: sun, cloud, or cloud with rain. */
function drawWeather(ctx, id, x, y, s) {
  if (id === 'sunny') {
    ctx.fillStyle = '#f2b705';
    ellipse(ctx, x, y, s * 0.42, s * 0.42);
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55);
      ctx.lineTo(x + Math.cos(a) * s * 0.75, y + Math.sin(a) * s * 0.75);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#8b93a3';
    ellipse(ctx, x - s * 0.22, y + s * 0.08, s * 0.3, s * 0.26);
    ellipse(ctx, x + s * 0.18, y, s * 0.34, s * 0.3);
    ellipse(ctx, x + s * 0.3, y + s * 0.1, s * 0.24, s * 0.2);
    if (id === 'rain') {
      ctx.fillStyle = '#4aa8dd';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * s * 0.3, y + s * 0.42);
        ctx.lineTo(x + i * s * 0.3 - s * 0.07, y + s * 0.62);
        ctx.lineTo(x + i * s * 0.3 + s * 0.07, y + s * 0.62);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

/** A small watering can, drawn from shapes, at (x, y) and size s. */
function drawCan(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x - s * 0.32, y - s * 0.2, s * 0.64, s * 0.42, s * 0.08);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.32, y - s * 0.12);
  ctx.lineTo(x + s * 0.55, y + s * 0.18);
  ctx.lineTo(x + s * 0.42, y + s * 0.18);
  ctx.lineTo(x + s * 0.24, y + s * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.32, y - s * 0.14);
  ctx.lineTo(x - s * 0.48, y - s * 0.3);
  ctx.lineTo(x - s * 0.44, y - s * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4aa8dd';
  ellipse(ctx, x + s * 0.55, y + s * 0.24, s * 0.05, s * 0.09);
  ellipse(ctx, x + s * 0.44, y + s * 0.3, s * 0.05, s * 0.09);
}

function drawShovel(ctx, x, y, s, color) {
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = s * 0.09;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.4);
  ctx.lineTo(x, y + s * 0.1);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.42);
  ctx.quadraticCurveTo(x - s * 0.22, y + s * 0.1, x, y + s * 0.02);
  ctx.quadraticCurveTo(x + s * 0.22, y + s * 0.1, x, y + s * 0.42);
  ctx.fill();
}

function drawHand(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ellipse(ctx, x, y + s * 0.08, s * 0.26, s * 0.3);
  ctx.fillRect(x - s * 0.26, y - s * 0.28, s * 0.12, s * 0.34);
  ctx.fillRect(x - s * 0.1, y - s * 0.38, s * 0.12, s * 0.42);
  ctx.fillRect(x + s * 0.06, y - s * 0.34, s * 0.12, s * 0.4);
  ctx.fillRect(x + s * 0.2, y - s * 0.2, s * 0.1, s * 0.28);
}

/** The tool the player holds, drawn at the cursor. */
function drawToolCursor(ctx, tool, x, y) {
  ctx.save();
  ctx.globalAlpha = 0.95;
  if (tool === 'can') drawCan(ctx, x, y, 44, '#7fb3d5');
  else if (tool === 'shovel') drawShovel(ctx, x, y, 44, '#b9c4cc');
  else drawHand(ctx, x, y, 40, '#f2c9a0');
  ctx.restore();
}

/** One crop at one growth stage, drawn from shapes. cx, base: the plant's feet. */
function drawCrop(ctx, cropId, stage, cx, base, t) {
  const crop = CROPS[cropId];
  const sway = Math.sin(t / 500 + cx) * 1.5;
  if (stage === 0) {
    ctx.fillStyle = '#4a3220';
    for (const dx of [-8, 0, 8]) ellipse(ctx, cx + dx, base - 2, 2.5, 2.5);
    return;
  }
  // Stem and leaves, bigger with every stage.
  const h = 12 + stage * 9;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - h * 0.6, cx + sway * 1.6, base - h);
  ctx.stroke();
  leaf(ctx, cx, base - h * 0.45, -0.7 + sway * 0.02, 14 + stage * 3, crop.leaf);
  leaf(ctx, cx, base - h * 0.6, 0.7 + sway * 0.02, 14 + stage * 3, crop.leaf);
  if (stage >= 2) {
    leaf(ctx, cx, base - h * 0.25, -1.1, 12 + stage * 2, crop.leaf);
    leaf(ctx, cx, base - h * 0.35, 1.1, 12 + stage * 2, crop.leaf);
  }
  if (stage === 3) {
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, cx - 8, base - h - 2, 3.5, 3.5);
    ellipse(ctx, cx + 8, base - h - 4, 3.5, 3.5);
  }
  if (stage === 4) {
    ctx.fillStyle = crop.fruit;
    if (cropId === 'radish') {
      for (const dx of [-12, 0, 12]) ellipse(ctx, cx + dx, base - 6, 8, 8);
    } else if (cropId === 'lettuce') {
      ellipse(ctx, cx - 9, base - 10, 12, 11);
      ellipse(ctx, cx + 9, base - 10, 12, 11);
      ellipse(ctx, cx, base - 16, 13, 12);
    } else if (cropId === 'tomato') {
      for (const [dx, dy] of [[-11, -14], [10, -20], [-4, -30], [12, -8]]) ellipse(ctx, cx + dx, base + dy, 7, 7);
    } else if (cropId === 'pumpkin') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx, base - 12, 22, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, base - 26);
      ctx.quadraticCurveTo(cx + 4, base - 32, cx + 10, base - 28);
      ctx.stroke();
    } else if (cropId === 'blueberry') {
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, cx - 10, base - 12, 11, 10);
      ellipse(ctx, cx + 10, base - 12, 11, 10);
      ellipse(ctx, cx, base - 20, 12, 11);
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-12, -10], [-2, -18], [10, -8], [4, -26], [-8, -24]]) ellipse(ctx, cx + dx, base + dy, 3.5, 3.5);
    }
  }
}

function panel(ctx, rect, title) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, rect.x + 12, rect.y + 18);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = 1280;
  const H = 720;

  function drawBackground(state) {
    const { season } = seasonOf(state.day);
    ctx.fillStyle = PALETTE.sky;
    ctx.fillRect(0, 0, W, H);
    // Season-tinted sky wash at the top.
    ctx.fillStyle = season.sky;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, 0, W, 64);
    ctx.globalAlpha = 1;
    // The lawn the beds sit on, with a few soft shade patches and sparse
    // grass blades: just enough texture that it reads as grass without
    // competing with the beds.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 64, W, H - 64);
    ctx.fillStyle = 'rgba(46, 125, 50, 0.10)';
    for (const [x, y, rx, ry] of [[180, 668, 150, 24], [900, 662, 190, 22], [560, 672, 120, 18]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(46, 125, 50, 0.22)';
    for (let y = 660; y < H - 4; y += 26) {
      for (let x = 24 + ((y / 26) % 2) * 80; x < W; x += 160) {
        ctx.fillRect(x, y, 2, 6);
      }
    }
  }

  function drawPlot(state, index, hover, t) {
    const plot = state.plots[index];
    const r = plotRect(index);
    // Soil: dark when wet, pale when dry.
    const wet = plot.moisture / 100;
    ctx.fillStyle = wet > 0.5 ? PALETTE.soilWet : PALETTE.soilDry;
    roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.bed;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 12, r.y + (r.h / 4) * i);
      ctx.lineTo(r.x + r.w - 12, r.y + (r.h / 4) * i);
      ctx.stroke();
    }
    if (plot.crop !== null) {
      drawCrop(ctx, plot.crop.id, stageOf(plot.crop.growth), r.x + r.w / 2, r.y + r.h - 22, t);
      if (plotReady(plot)) {
        // A ripe crop glows: a gold ring and a READY tag.
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 12);
        ctx.stroke();
        ctx.fillStyle = PALETTE.gold;
        roundRect(ctx, r.x + r.w / 2 - 30, r.y + 6, 60, 18, 9);
        ctx.fill();
        ctx.fillStyle = '#3a2c1c';
        ctx.font = `700 11px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('READY!', r.x + r.w / 2, r.y + 19);
      }
    }
    // Dry soil asks for water: a small blue droplet in the corner.
    if (plot.moisture < 25) {
      ctx.fillStyle = '#4aa8dd';
      ctx.beginPath();
      ctx.moveTo(r.x + r.w - 16, r.y + 12);
      ctx.quadraticCurveTo(r.x + r.w - 8, r.y + 22, r.x + r.w - 16, r.y + 26);
      ctx.quadraticCurveTo(r.x + r.w - 24, r.y + 22, r.x + r.w - 16, r.y + 12);
      ctx.fill();
    }
    // Rich soil: little compost dots along the bottom edge.
    if (plot.richness >= 1) {
      ctx.fillStyle = '#3a2c1c';
      for (let i = 0; i < Math.floor(plot.richness * 2); i += 1) {
        ellipse(ctx, r.x + 14 + i * 9, r.y + r.h - 10, 2.5, 2.5);
      }
    }
    if (hover === index) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 12);
      ctx.stroke();
    }
  }

  function drawHud(state) {
    const { hud } = LAYOUT;
    const { season } = seasonOf(state.day);
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(hud.x, hud.y, hud.w, hud.h);
    ctx.fillStyle = season.color;
    ctx.fillRect(hud.x, hud.y + hud.h - 4, hud.w, 4);
    // Title leaf + name.
    ctx.fillStyle = PALETTE.leaf;
    leaf(ctx, 34, 30, -0.6, 22, PALETTE.leaf);
    leaf(ctx, 34, 30, 0.6, 22, '#7bc96f');
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `800 24px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('MOSSVALE', 52, 36);
    // Day, season, weather.
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText(`Day ${Math.min(state.day, DAYS_TOTAL)} / ${DAYS_TOTAL}`, 220, 35);
    ctx.fillStyle = season.color;
    ellipse(ctx, 330, 30, 7, 7);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(season.name, 342, 35);
    drawWeather(ctx, state.weather, 430, 30, 22);
    ctx.fillText(state.weather === 'sunny' ? 'Sunny' : state.weather === 'cloudy' ? 'Cloudy' : 'Rain', 448, 35);
    // Coins.
    ctx.fillStyle = PALETTE.gold;
    ellipse(ctx, 560, 30, 11, 11);
    ctx.fillStyle = '#8a5c00';
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('c', 560, 34);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${state.coins} coins`, 578, 36);
    // Festival goal progress.
    const gx = 760;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`Festival goal: ${state.earned} / ${FESTIVAL_GOAL}`, gx, 22);
    ctx.fillStyle = '#e5d9bd';
    roundRect(ctx, gx, 28, 220, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, gx, 28, Math.min(220, (220 * state.earned) / FESTIVAL_GOAL), 12, 6);
    ctx.fill();
    // Harvest count.
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(`Harvested: ${state.harvested}`, 1010, 35);
  }

  function drawCalendar(state) {
    const { calendar } = LAYOUT;
    panel(ctx, calendar, 'SEASON CALENDAR');
    const colW = calendar.w / 4;
    for (let s = 0; s < 4; s += 1) {
      const cx = calendar.x + colW * s + colW / 2;
      ctx.fillStyle = SEASONS[s].color;
      ctx.font = `700 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(SEASONS[s].name.toUpperCase(), cx, calendar.y + 38);
      for (let d = 0; d < 7; d += 1) {
        const day = s * 7 + d + 1;
        const y = calendar.y + 52 + d * 11;
        if (day < state.day) {
          ctx.fillStyle = SEASONS[s].color;
          ellipse(ctx, cx, y, 4.5, 4.5);
        } else if (day === state.day) {
          ctx.fillStyle = PALETTE.gold;
          ellipse(ctx, cx, y, 6, 6);
          ctx.strokeStyle = PALETTE.ink;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, y, 8, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.strokeStyle = '#c9b892';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, y, 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
  }

  function drawSeeds(state, selectedSeed, hover) {
    const { seeds } = LAYOUT;
    panel(ctx, seeds, 'SEED PACKETS — CLICK TO CHOOSE');
    CROP_IDS.forEach((id, i) => {
      const crop = CROPS[id];
      const r = seedRowRect(i);
      const selected = selectedSeed === id;
      ctx.fillStyle = selected ? '#fdeec2' : '#fbf3df';
      roundRect(ctx, r.x, r.y, r.w, r.h, 7);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Seed packet chip.
      ctx.fillStyle = crop.leaf;
      roundRect(ctx, r.x + 8, r.y + 7, 16, 16, 4);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, r.x + 16, r.y + 15, 4, 4);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 13px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(crop.name, r.x + 32, r.y + 19);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `500 11px ${FONT}`;
      ctx.fillText(`${crop.days}d · ${crop.sell}c`, r.x + 108, r.y + 19);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`x${state.seeds[id] ?? 0}`, r.x + r.w - 56, r.y + 19);
      // BUY button.
      const b = seedBuyRect(i);
      ctx.fillStyle = state.coins >= crop.cost ? '#7bc96f' : '#c9b892';
      roundRect(ctx, b.x, b.y, b.w, b.h, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `700 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`BUY ${crop.cost}c`, b.x + b.w / 2, b.y + 15);
      if (hover && inside(b, hover.x, hover.y)) {
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.5;
        roundRect(ctx, b.x, b.y, b.w, b.h, 6);
        ctx.stroke();
      }
    });
  }

  function drawBasket(state) {
    const { basket } = LAYOUT;
    panel(ctx, basket, 'HARVEST BASKET');
    const count = basketCount(state);
    const value = basketValue(state);
    if (count === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `500 13px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText('Empty — pick a ripe crop to fill it.', basket.x + 12, basket.y + 48);
    } else {
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 13px ${FONT}`;
      ctx.textAlign = 'left';
      let x = basket.x + 12;
      const y = basket.y + 48;
      for (const id of CROP_IDS) {
        if (state.basket[id] > 0) {
          ctx.fillStyle = CROPS[id].fruit;
          ellipse(ctx, x + 6, y - 4, 6, 6);
          ctx.fillStyle = PALETTE.ink;
          ctx.fillText(`x${state.basket[id]}`, x + 16, y);
          x += 52;
        }
      }
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `500 12px ${FONT}`;
      ctx.fillText(`${count} crops ready to sell`, basket.x + 12, basket.y + 70);
    }
    const b = sellRect();
    ctx.fillStyle = value > 0 ? PALETTE.gold : '#c9b892';
    roundRect(ctx, b.x, b.y, b.w, b.h, 7);
    ctx.fill();
    ctx.fillStyle = value > 0 ? '#3a2c1c' : '#fff';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(value > 0 ? `SELL +${value}c` : 'SELL', b.x + b.w / 2, b.y + 18);
  }

  function drawTools(state, tool) {
    const { tools } = LAYOUT;
    panel(ctx, tools, 'TOOLS — KEYS 1 / 2 / 3');
    TOOL_IDS.forEach((id, i) => {
      const r = toolRect(i);
      const selected = tool === id;
      ctx.fillStyle = selected ? '#dbeafe' : '#fbf3df';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#4aa8dd';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(TOOLS[id].name, r.x + r.w / 2, r.y + 17);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `500 10px ${FONT}`;
      ctx.fillText(`[${TOOLS[id].key}]`, r.x + r.w / 2, r.y + 33);
    });
  }

  function drawBottom(state, tool, selectedSeed) {
    const { bottom } = LAYOUT;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, bottom.x, bottom.y, bottom.w, bottom.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const crop = selectedSeed ? CROPS[selectedSeed] : null;
    const hint = tool === 'can'
      ? 'Watering can: click a plot to soak it (+60 moisture). Wet soil grows crops faster.'
      : tool === 'shovel'
        ? 'Shovel: click a crop to uproot it and free the plot.'
        : crop
          ? `Hand: planting ${crop.name} — click an empty plot. ${crop.blurb}`
          : 'Hand: pick a seed packet first, then click an empty plot to plant.';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(hint, bottom.x + 16, bottom.y + 34);
    const h = helpRect();
    ctx.fillStyle = '#e5d9bd';
    roundRect(ctx, h.x, h.y, h.w, h.h, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HOW TO PLAY', h.x + h.w / 2, h.y + 26);
    const e = endDayRect();
    ctx.fillStyle = '#5a8f3c';
    roundRect(ctx, e.x, e.y, e.w, e.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText('END DAY  (E)', e.x + e.w / 2, e.y + 26);
  }

  function drawOverlay(state, screen, best) {
    // The title is a compact banner, not a full dim: the garden stays bright behind
    // it, so the cover shot still shows every bed, the calendar and the inventory.
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = PALETTE.panel;
      const w = 480;
      const h = 220;
      const x = (W - w) / 2;
      const y = 190;
      roundRect(ctx, x, y, w, h, 16);
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.leaf;
      leaf(ctx, W / 2 - 148, y + 58, -0.6, 30, PALETTE.leaf);
      leaf(ctx, W / 2 - 148, y + 58, 0.6, 30, '#7bc96f');
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `800 44px ${FONT}`;
      ctx.fillText('MOSSVALE', W / 2 + 12, y + 72);
      ctx.font = `500 15px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('A garden that grows with the seasons', W / 2, y + 110);
      ctx.font = `600 15px ${FONT}`;
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText('Plant seeds, water the soil, harvest the crops.', W / 2, y + 142);
      ctx.fillText(`Earn ${FESTIVAL_GOAL} coins before the Harvest Festival on day ${DAYS_TOTAL}.`, W / 2, y + 166);
      ctx.fillStyle = '#5a8f3c';
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText('Click or press Space to start', W / 2, y + 200);
      return;
    }
    ctx.fillStyle = 'rgba(58, 44, 28, 0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.panel;
    const w = 640;
    const h = screen === SCREEN_FESTIVAL ? 380 : 300;
    const x = (W - w) / 2;
    const y = (H - h) / 2;
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    if (screen === SCREEN_SUMMARY) {
      const s = state.summary;
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `800 34px ${FONT}`;
      ctx.fillText(`Day ${s.day} complete`, W / 2, y + 70);
      ctx.font = `600 17px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`A ${s.weather} day in ${seasonOf(s.day).season.name}.`, W / 2, y + 106);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 18px ${FONT}`;
      ctx.fillText(`${s.grew} crops grew · ${s.ripened} ripened`, W / 2, y + 150);
      ctx.fillText(`Coins: ${state.coins} · Earned so far: ${state.earned} / ${FESTIVAL_GOAL}`, W / 2, y + 182);
      ctx.fillStyle = '#5a8f3c';
      ctx.font = `700 18px ${FONT}`;
      ctx.fillText('Click or press Space for the next day', W / 2, y + 244);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `800 34px ${FONT}`;
      ctx.fillText('Paused', W / 2, y + 110);
      ctx.font = `600 17px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Press P or click to keep gardening.', W / 2, y + 150);
    } else if (screen === SCREEN_FESTIVAL) {
      ctx.fillStyle = state.won ? '#5a8f3c' : PALETTE.danger;
      ctx.font = `800 38px ${FONT}`;
      ctx.fillText(state.won ? 'Harvest Festival!' : 'The Festival passed…', W / 2, y + 70);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 18px ${FONT}`;
      ctx.fillText(`You earned ${state.earned} coins — the festival asked for ${FESTIVAL_GOAL}.`, W / 2, y + 116);
      ctx.fillText(`${state.harvested} crops harvested · ${state.sold} coins sold at market.`, W / 2, y + 148);
      if (best > 0) {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `500 15px ${FONT}`;
        ctx.fillText(`Best festival so far: ${best} coins earned.`, W / 2, y + 180);
      }
      ctx.fillStyle = '#5a8f3c';
      ctx.font = `700 18px ${FONT}`;
      ctx.fillText('Press R to plant a new garden', W / 2, y + 240);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `500 14px ${FONT}`;
      ctx.fillText('Tip: tomatoes love summer, pumpkins love autumn —', W / 2, y + 290);
      ctx.fillText('and wet soil grows everything a quarter faster.', W / 2, y + 312);
    } else if (screen === SCREEN_HELP) {
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `800 30px ${FONT}`;
      ctx.fillText('How to play', W / 2, y + 58);
      ctx.textAlign = 'left';
      ctx.font = `600 15px ${FONT}`;
      const lines = [
        '1. Pick a seed packet, then click an empty plot to plant it.',
        '2. Water with the can (key 2): crops only grow on wet soil.',
        '3. Click a READY crop to pick it into your basket, then SELL.',
        '4. A harvest leaves the soil richer — the next crop grows faster.',
        '5. Crops love their season: tomato in summer, pumpkin in autumn.',
        '6. Rain waters everything for free. Winter slows all growth.',
        '7. Earn 1200 coins by day 28 to win the Harvest Festival.',
      ];
      lines.forEach((line, i) => ctx.fillText(line, x + 48, y + 96 + i * 26));
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5a8f3c';
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText('Click anywhere to go back', W / 2, y + h - 24);
    }
  }

  /**
   * Paint one frame. `ui` carries the transient bits: selected tool and seed,
   * the hovered plot, the mouse position, and whether to show the tool cursor.
   */
  function draw(state, screen, ui, best, t) {
    ctx.clearRect(0, 0, W, H);
    drawBackground(state);
    for (let i = 0; i < state.plots.length; i += 1) {
      drawPlot(state, i, ui.hoverPlot, t);
    }
    drawHud(state);
    drawCalendar(state);
    drawSeeds(state, ui.selectedSeed, ui.mouse);
    drawBasket(state);
    drawTools(state, ui.tool);
    drawBottom(state, ui.tool, ui.selectedSeed);
    if (ui.showCursor && screen === SCREEN_PLAY) {
      drawToolCursor(ctx, ui.tool, ui.mouse.x, ui.mouse.y);
    }
    if (screen !== SCREEN_PLAY) drawOverlay(state, screen, best);
  }

  return { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_PAUSED, SCREEN_FESTIVAL, SCREEN_HELP };
}
