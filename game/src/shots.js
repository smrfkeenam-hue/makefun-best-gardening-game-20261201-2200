// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the real
// rules forward from a fresh garden for a fixed number of days, steered by a simple
// autopilot (pick what's ripe, plant what the season rewards, water what's dry), so
// the frame is what a short game really looks like and the same seed always gives
// the same frame.

import { CROP_IDS, CROPS } from './config.js';
import { basketValue, buySeed, canPlant, endDay, harvest, plant, plotReady, resetWorld, seasonOf, sellBasket, water } from './world.js';
import { SCREEN_FESTIVAL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { plotRect } from './layout.js';

/** Value per day of a crop, for the autopilot's planting choice. */
function valuePerDay(id) {
  const crop = CROPS[id];
  return (crop.sell - crop.cost) / crop.days;
}

/** Crops ranked by value per day, season favourites first. */
function rankedCrops(state) {
  const { season } = seasonOf(state.day);
  return [...CROP_IDS].sort((a, b) => {
    const av = valuePerDay(a) * (CROPS[a].seasons.includes(season.id) ? 1.25 : 1);
    const bv = valuePerDay(b) * (CROPS[b].seasons.includes(season.id) ? 1.25 : 1);
    return bv - av;
  });
}

/**
 * The crop this plot wants: rotate through the ranked list by plot and day, so
 * the garden grows a mix of crops that ripen on different days.
 */
function wantedCrop(state, index) {
  const ranked = rankedCrops(state);
  return ranked[(index + state.day) % ranked.length];
}

/** One autopilot day: pick, plant, water, sell, sleep. */
function autopilotDay(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (plotReady(state.plots[i])) harvest(state, i);
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop !== null) continue;
    // Stagger the planting: a plot is sown on alternate days, so crops sown on
    // different days ripen on different days and the garden is never all one stage.
    if ((i + state.day) % 2 !== 0) continue;
    let cropId = wantedCrop(state, i);
    if ((state.seeds[cropId] ?? 0) <= 0) {
      // No packet left: buy the seed this plot wants, or the cheapest seed the
      // purse covers when the favourite is out of reach.
      if (CROPS[cropId].cost > state.coins) {
        const affordable = CROP_IDS.filter((id) => CROPS[id].cost <= state.coins)
          .sort((a, b) => CROPS[a].cost - CROPS[b].cost);
        cropId = affordable.length > 0 ? affordable[0] : null;
      }
      if (cropId !== null) buySeed(state, cropId);
    }
    if (cropId !== null && canPlant(state, i, cropId)) plant(state, i, cropId);
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop !== null && plot.moisture < 40) water(state, i);
  }
  // Sell once the basket holds a worthwhile load, so a shot usually catches it stocked.
  if (basketValue(state) >= 40) sellBasket(state);
}

/** Pick most ripe crops into the basket (without selling), so a shot catches it stocked. */
function finalHarvest(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    // Leave every third ripe crop standing, so the frame still shows READY tags.
    if (i % 3 === 0) continue;
    if (plotReady(state.plots[i])) harvest(state, i);
  }
}

/** Play the autopilot forward until the garden reaches `day` (exclusive). */
function playUntil(state, day) {
  while (state.day < day && !state.over) {
    autopilotDay(state);
    endDay(state);
  }
}

/** The first ripe plot, or the first planted one, for the cursor to hover over. */
function cursorOver(state, wantReady) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (wantReady && plotReady(state.plots[i])) {
      const r = plotRect(i);
      return { x: r.x + r.w / 2, y: r.y + r.h / 2, plot: i };
    }
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null) {
      const r = plotRect(i);
      return { x: r.x + r.w / 2, y: r.y + r.h / 2, plot: i };
    }
  }
  const r = plotRect(7);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, plot: 7 };
}

/**
 * Set `world` to the named scene and return what to draw over it: the screen, the
 * tool in hand, the selected seed, and where the cursor hovers.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'play') {
    playUntil(world, 10);
    finalHarvest(world);
    const cursor = cursorOver(world, false);
    return { screen: SCREEN_PLAY, tool: 'can', selectedSeed: 'tomato', cursor, best: world.earned };
  }
  if (name === 'harvest') {
    playUntil(world, 17);
    finalHarvest(world);
    const cursor = cursorOver(world, true);
    return { screen: SCREEN_PLAY, tool: 'hand', selectedSeed: 'pumpkin', cursor, best: world.earned };
  }
  if (name === 'end') {
    playUntil(world, 29);
    sellBasket(world);
    return { screen: SCREEN_FESTIVAL, tool: 'hand', selectedSeed: 'radish', cursor: cursorOver(world, false), best: world.earned };
  }
  // start: a few days in, so the beds already show every growth stage.
  playUntil(world, 4);
  finalHarvest(world);
  const cursor = cursorOver(world, false);
  return { screen: SCREEN_TITLE, tool: 'can', selectedSeed: 'lettuce', cursor, best: 0 };
}
