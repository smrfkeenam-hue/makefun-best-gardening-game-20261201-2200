// MOSSVALE — every tuning number, crop, season, colour and layout rect in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The garden: 4 rows of 6 plots. */
export const GRID = { rows: 4, cols: 6 };

/** Days in the whole game, and days per season (4 seasons of 7 days). */
export const DAYS_TOTAL = 28;
export const DAYS_PER_SEASON = 7;

/** Coins the Harvest Festival asks for (total earned, not coins on hand). */
export const FESTIVAL_GOAL = 1200;

export const START_COINS = 40;
export const START_SEEDS = { radish: 8, lettuce: 6, tomato: 4, pumpkin: 2, blueberry: 2 };

/** Watering adds this much moisture (0-100) to a plot. */
export const WATER_AMOUNT = 60;
/** Moisture a plot loses at the end of a sunny / cloudy day. Rain sets every plot to 100. */
export const DRY_SUNNY = 30;
export const DRY_CLOUDY = 18;
/** A crop only grows when its plot holds moisture above this. */
export const GROWTH_MOISTURE = 0;
/** Moist soil (above this) grows a crop a quarter faster. */
export const MOIST_BONUS_AT = 50;
export const MOIST_BONUS = 1.25;
/** Each point of soil richness (left by a harvest, max 2) grows a crop 15% faster. */
export const RICHNESS_BONUS = 0.15;
export const RICHNESS_MAX = 2;
/** A crop in its favourite season grows 25% faster; in winter everything grows half speed. */
export const SEASON_BONUS = 1.25;
export const WINTER_FACTOR = 0.5;

/**
 * The five crops. days: days of watering to ripen. cost: coins a seed costs.
 * sell: coins one harvest pays. seasons: the seasons the crop loves (growth bonus).
 * water: moisture a crop drinks each day it grows (only flavour in the HUD text).
 * regrow: after harvest the plant drops back to this growth and fruits once more.
 */
export const CROPS = {
  radish: {
    name: 'Radish', days: 2, cost: 3, sell: 8, seasons: ['spring', 'summer', 'autumn', 'winter'],
    leaf: '#7bc96f', fruit: '#e85d75', blurb: 'Fast and hardy. Two days, any season.',
  },
  lettuce: {
    name: 'Lettuce', days: 3, cost: 5, sell: 14, seasons: ['spring', 'autumn'],
    leaf: '#8fd14f', fruit: '#cde89a', blurb: 'Crisp in cool weather. Loves spring and autumn.',
  },
  tomato: {
    name: 'Tomato', days: 5, cost: 9, sell: 26, seasons: ['summer'],
    leaf: '#4e9e4e', fruit: '#e23b2e', blurb: 'Slow and thirsty, but summer makes it sing.',
  },
  pumpkin: {
    name: 'Pumpkin', days: 7, cost: 14, sell: 45, seasons: ['autumn'],
    leaf: '#5a8f3c', fruit: '#f08a1d', blurb: 'A week of patience for the autumn showpiece.',
  },
  blueberry: {
    name: 'Blueberry', days: 6, cost: 12, sell: 38, seasons: ['summer', 'autumn'], regrow: 0.45,
    leaf: '#3f7d5a', fruit: '#5b6ee1', blurb: 'Fruits twice: harvest once and it grows back.',
  },
};

export const CROP_IDS = ['radish', 'lettuce', 'tomato', 'pumpkin', 'blueberry'];

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fd14f', sky: '#bfe8a8' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', color: '#e2722f', sky: '#f6c89a' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', sky: '#d7e6f2' },
];

export const WEATHERS = {
  sunny: { name: 'Sunny', chance: 0.55, icon: '☀' },
  cloudy: { name: 'Cloudy', chance: 0.2, icon: '☁' },
  rain: { name: 'Rain', chance: 0.25, icon: '☂' },
};

/** Growth thresholds for the five visible stages: seed, sprout, growing, mature, ready. */
export const STAGE_EDGES = [0, 0.25, 0.5, 0.75, 1];
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature', 'Ready!'];

export const TOOLS = {
  hand: { name: 'Hand', key: '1', blurb: 'Plant a seed, pick a ripe crop' },
  can: { name: 'Watering Can', key: '2', blurb: 'Water a plot (+60 moisture)' },
  shovel: { name: 'Shovel', key: '3', blurb: 'Uproot a crop to free the plot' },
};
export const TOOL_IDS = ['hand', 'can', 'shovel'];

/** Layout: every rect the renderer draws and the input hit-tests, in logical pixels. */
export const LAYOUT = {
  hud: { x: 0, y: 0, w: 1280, h: 56 },
  beds: { x: 20, y: 72, plotW: 146, plotH: 124, gapX: 10, gapY: 10 },
  sidebar: { x: 960, y: 72, w: 300, h: 576 },
  calendar: { x: 972, y: 84, w: 276, h: 128 },
  seeds: { x: 972, y: 224, w: 276, h: 196 },
  basket: { x: 972, y: 432, w: 276, h: 116 },
  tools: { x: 972, y: 560, w: 276, h: 76 },
  bottom: { x: 20, y: 648, w: 1220, h: 56 },
};

export const PALETTE = {
  sky: '#f7ead0',
  grass: '#a8c686',
  grassDark: '#8fb573',
  soil: '#7a5230',
  soilDry: '#9c7a54',
  soilWet: '#5d3d22',
  bed: '#6b4a2b',
  panel: '#fff8e7',
  panelEdge: '#d9c39a',
  ink: '#3a2c1c',
  muted: '#7a6a52',
  gold: '#e8a91c',
  water: '#4aa8dd',
  leaf: '#5a8f3c',
  danger: '#c0392b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best festival result is kept between visits (this browser only). */
export const BEST_KEY = 'mossvale.best';
