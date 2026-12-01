// MOSSVALE's garden: the plots, the crops in them, the water and soil that carry
// between days, the seasons, the weather and the coins. No drawing here, only rules:
// every function below is a move a player (or the screenshot autopilot) can make.

import {
  CROPS, CROP_IDS, DAYS_PER_SEASON, DAYS_TOTAL, DRY_CLOUDY, DRY_SUNNY,
  FESTIVAL_GOAL, GRID, GROWTH_MOISTURE, MOIST_BONUS, MOIST_BONUS_AT,
  RICHNESS_BONUS, RICHNESS_MAX, SEASON_BONUS, SEASONS, START_COINS,
  START_SEEDS, STAGE_EDGES, WATER_AMOUNT, WEATHERS, WINTER_FACTOR,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_END = 1;

/** Which season a day falls in, and which day of that season it is (0-based). */
export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[index], index, dayInSeason: (day - 1) % DAYS_PER_SEASON };
}

/** The visible stage (0-4) of a crop from its growth 0..1. */
export function stageOf(growth) {
  let stage = 0;
  for (let i = 0; i < STAGE_EDGES.length; i += 1) {
    if (growth >= STAGE_EDGES[i]) stage = i;
  }
  return Math.min(4, stage);
}

function rollWeather(random) {
  const roll = random();
  let acc = 0;
  for (const id of Object.keys(WEATHERS)) {
    acc += WEATHERS[id].chance;
    if (roll < acc) return id;
  }
  return 'sunny';
}

function freshPlot() {
  return { crop: null, moisture: 55, richness: 0 };
}

/** A new garden: day 1 of spring, a few coins, a starter handful of seeds. */
export function createWorld(random) {
  const state = {
    random,
    day: 1,
    weather: 'sunny',
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    basket: Object.fromEntries(CROP_IDS.map((id) => [id, 0])),
    plots: Array.from({ length: GRID.rows * GRID.cols }, freshPlot),
    harvested: 0,
    sold: 0,
    over: false,
    won: false,
    /** The last day's summary, shown on the day-end screen: what grew, what ripened. */
    summary: null,
  };
  return state;
}

export function resetWorld(state) {
  const fresh = createWorld(state.random);
  Object.assign(state, fresh);
}

/** Growth per day for a crop in a plot: seasons, moisture and soil richness all count. */
export function growthRate(state, plot) {
  const crop = CROPS[plot.crop.id];
  const { season } = seasonOf(state.day);
  let rate = 1 / crop.days;
  if (season.id === 'winter') {
    if (crop.id === 'tomato' || crop.id === 'pumpkin') return 0;
    rate *= WINTER_FACTOR;
  } else if (crop.seasons.includes(season.id)) {
    rate *= SEASON_BONUS;
  }
  if (plot.moisture > MOIST_BONUS_AT) rate *= MOIST_BONUS;
  rate *= 1 + RICHNESS_BONUS * plot.richness;
  return rate;
}

export function plotReady(plot) {
  return plot.crop !== null && plot.crop.growth >= 1;
}

export function canPlant(state, index, cropId) {
  const plot = state.plots[index];
  return plot !== undefined && plot.crop === null && (state.seeds[cropId] ?? 0) > 0;
}

export function plant(state, index, cropId) {
  if (!canPlant(state, index, cropId)) return false;
  state.seeds[cropId] -= 1;
  state.plots[index].crop = { id: cropId, growth: 0, regrown: false };
  return true;
}

export function water(state, index) {
  const plot = state.plots[index];
  if (plot === undefined) return false;
  plot.moisture = Math.min(100, plot.moisture + WATER_AMOUNT);
  return true;
}

export function uproot(state, index) {
  const plot = state.plots[index];
  if (plot === undefined || plot.crop === null) return false;
  plot.crop = null;
  return true;
}

/** Pick a ripe crop: into the basket, and the soil keeps a little richness behind. */
export function harvest(state, index) {
  const plot = state.plots[index];
  if (plot === undefined || !plotReady(plot)) return false;
  const crop = CROPS[plot.crop.id];
  state.basket[plot.crop.id] += 1;
  state.harvested += 1;
  plot.richness = Math.min(RICHNESS_MAX, plot.richness + 0.5);
  // Blueberries fruit twice: after the first picking the bush grows back.
  if (crop.regrow !== undefined && !plot.crop.regrown) {
    plot.crop.growth = crop.regrow;
    plot.crop.regrown = true;
  } else {
    plot.crop = null;
  }
  return true;
}

export function basketValue(state) {
  return CROP_IDS.reduce((sum, id) => sum + state.basket[id] * CROPS[id].sell, 0);
}

export function basketCount(state) {
  return CROP_IDS.reduce((sum, id) => sum + state.basket[id], 0);
}

export function sellBasket(state) {
  const value = basketValue(state);
  if (value <= 0) return 0;
  state.coins += value;
  state.earned += value;
  state.sold += value;
  state.basket = Object.fromEntries(CROP_IDS.map((id) => [id, 0]));
  return value;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (crop === undefined || state.coins < crop.cost) return false;
  state.coins -= crop.cost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return true;
}

/**
 * End the day: every watered crop grows, the soil dries (or the rain soaks it),
 * and tomorrow's weather is rolled. Returns EVENT_END when the festival arrives.
 */
export function endDay(state) {
  if (state.over) return EVENT_END;
  let grew = 0;
  let ripened = 0;
  for (const plot of state.plots) {
    if (plot.crop !== null && plot.moisture > GROWTH_MOISTURE) {
      const before = plot.crop.growth;
      plot.crop.growth = Math.min(1, plot.crop.growth + growthRate(state, plot));
      if (plot.crop.growth > before) grew += 1;
      if (before < 1 && plot.crop.growth >= 1) ripened += 1;
    }
    plot.moisture = Math.max(0, plot.moisture - (state.weather === 'cloudy' ? DRY_CLOUDY : DRY_SUNNY));
  }
  const weatherToday = state.weather;
  state.day += 1;
  state.weather = rollWeather(state.random);
  if (state.weather === 'rain') {
    for (const plot of state.plots) plot.moisture = 100;
  }
  state.summary = { day: state.day - 1, weather: weatherToday, grew, ripened };
  if (state.day > DAYS_TOTAL) {
    state.over = true;
    state.won = state.earned >= FESTIVAL_GOAL;
    return EVENT_END;
  }
  return EVENT_NONE;
}

/** A fixed-step tick: the garden is turn-based, so a tick only ages the ambient scene. */
export function stepWorld(state, dt) {
  return state.over ? EVENT_END : EVENT_NONE;
}
