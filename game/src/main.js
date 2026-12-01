// MOSSVALE's boot and the one loop: input is read every frame, the world is
// turn-based so a tick only ages the ambient scene, and the renderer paints what is
// there. The game moves between six screens: title, play, day summary, paused,
// help and the Harvest Festival.
//
// ?seed=N fixes the weather pattern. ?shot=start|play|harvest|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?selftest=1 plays a scripted opening and
// writes the result into the status line, so a headless run can prove the game works.
import { BEST_KEY, CROP_IDS, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  buySeed, canPlant, createWorld, endDay, harvest, plant, plotReady,
  resetWorld, sellBasket, uproot, water,
} from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_PAUSE, ACTION_RESTART, ACTION_SELL, createInput } from './input.js';
import { createRenderer, SCREEN_FESTIVAL, SCREEN_HELP, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';
import { createSounds } from './sounds.js';
import { stageShot } from './shots.js';
import { endDayRect, helpRect, inside, plotRect, seedBuyRect, seedRowRect, sellRect, toolRect } from './layout.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const sounds = createSounds();

// Errors are caught into the status line (and window.__errors) so a headless run
// can report them without a console.
window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message));
  status.textContent = `Error: ${event.message}`;
});

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

const ui = {
  tool: 'hand',
  selectedSeed: 'radish',
  hoverPlot: -1,
  showCursor: false,
};

let screen = SCREEN_TITLE;
let best = readBest();
let screenBeforeHelp = SCREEN_PLAY;

function announce(message) {
  status.textContent = message;
}

function startGame() {
  resetWorld(world);
  screen = SCREEN_PLAY;
  announce('Playing. Plant a seed, water it, harvest it.');
}

function doEndDay() {
  const events = endDay(world);
  sounds.day();
  if (events === 1 || world.over) {
    if (world.earned > best) {
      best = world.earned;
      saveBest(best);
    }
    screen = SCREEN_FESTIVAL;
    announce(world.won ? `Festival! You earned ${world.earned} coins.` : `Festival over. You earned ${world.earned} coins.`);
  } else {
    screen = SCREEN_SUMMARY;
    announce(`Day ${world.summary.day} complete. ${world.summary.grew} crops grew.`);
  }
}

/** What a click on a plot does with the tool in hand. */
function applyTool(index) {
  const plot = world.plots[index];
  if (plot === undefined) return;
  if (ui.tool === 'can') {
    if (water(world, index)) sounds.water();
  } else if (ui.tool === 'shovel') {
    if (uproot(world, index)) sounds.error();
  } else if (plotReady(plot)) {
    if (harvest(world, index)) sounds.harvest();
  } else if (plot.crop === null && ui.selectedSeed !== null) {
    if (plant(world, index, ui.selectedSeed)) sounds.plant();
    else sounds.error();
  }
}

/** One click on the play screen: buttons, seed packets, tools, then the beds. */
function handlePlayClick(x, y) {
  if (inside(endDayRect(), x, y)) {
    doEndDay();
    return;
  }
  if (inside(helpRect(), x, y)) {
    screenBeforeHelp = SCREEN_PLAY;
    screen = SCREEN_HELP;
    return;
  }
  if (inside(sellRect(), x, y)) {
    const value = sellBasket(world);
    if (value > 0) sounds.coin();
    return;
  }
  for (let i = 0; i < 3; i += 1) {
    if (inside(toolRect(i), x, y)) {
      ui.tool = ['hand', 'can', 'shovel'][i];
      return;
    }
  }
  for (let i = 0; i < CROP_IDS.length; i += 1) {
    if (inside(seedBuyRect(i), x, y)) {
      if (!buySeed(world, CROP_IDS[i])) sounds.error();
      return;
    }
    if (inside(seedRowRect(i), x, y)) {
      ui.selectedSeed = CROP_IDS[i];
      ui.tool = 'hand';
      return;
    }
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    if (inside(plotRect(i), x, y)) {
      applyTool(i);
      return;
    }
  }
}

function handleActions() {
  const actions = input.takeActions();
  if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
    screen = SCREEN_PAUSED;
    announce('Paused.');
  } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
    announce('Playing.');
  }
  if (actions & ACTION_CONFIRM) {
    if (screen === SCREEN_TITLE) startGame();
    else if (screen === SCREEN_SUMMARY) screen = SCREEN_PLAY;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    else if (screen === SCREEN_HELP) screen = screenBeforeHelp;
  }
  if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) doEndDay();
  if (actions & ACTION_SELL && screen === SCREEN_PLAY) {
    const value = sellBasket(world);
    if (value > 0) sounds.coin();
  }
  if (actions & ACTION_RESTART && screen === SCREEN_FESTIVAL) {
    resetWorld(world);
    screen = SCREEN_TITLE;
  }
  const pressed = input.pressed;
  if (screen === SCREEN_PLAY) {
    if (pressed.has('1')) ui.tool = 'hand';
    if (pressed.has('2')) ui.tool = 'can';
    if (pressed.has('3')) ui.tool = 'shovel';
    if (pressed.has('h')) {
      screenBeforeHelp = SCREEN_PLAY;
      screen = SCREEN_HELP;
    }
  }
}

function handleClicks() {
  for (const click of input.takeClicks()) {
    sounds.unlock();
    if (screen === SCREEN_TITLE) startGame();
    else if (screen === SCREEN_SUMMARY) screen = SCREEN_PLAY;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    else if (screen === SCREEN_HELP) screen = screenBeforeHelp;
    else if (screen === SCREEN_FESTIVAL) { /* R restarts; clicks do nothing here. */ } else if (screen === SCREEN_PLAY) handlePlayClick(click.x, click.y);
  }
}

function updateHover() {
  const { mouse } = input;
  ui.hoverPlot = -1;
  ui.showCursor = mouse.inside && screen === SCREEN_PLAY;
  if (!mouse.inside) return;
  for (let i = 0; i < world.plots.length; i += 1) {
    if (inside(plotRect(i), mouse.x, mouse.y)) {
      ui.hoverPlot = i;
      return;
    }
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  ui.tool = scene.tool;
  ui.selectedSeed = scene.selectedSeed;
  ui.hoverPlot = scene.cursor.plot;
  ui.showCursor = true;
  input.mouse.x = scene.cursor.x;
  input.mouse.y = scene.cursor.y;
  input.mouse.inside = true;
  best = scene.best;
  let painted = 0;
  function paint() {
    renderer.draw(world, screen, { ...ui, mouse: input.mouse }, best, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** A scripted opening, run headless: plant, water, end the day, check the rules. */
function runSelftest() {
  const notes = [];
  try {
    ui.selectedSeed = 'radish';
    const planted = plant(world, 0, 'radish');
    notes.push(`plant:${planted}`);
    const watered = water(world, 0);
    notes.push(`water:${watered}`);
    const before = world.plots[0].crop.growth;
    endDay(world);
    const after = world.plots[0].crop.growth;
    notes.push(`grew:${after > before}`);
    endDay(world);
    notes.push(`ready:${plotReady(world.plots[0])}`);
    const picked = harvest(world, 0);
    notes.push(`harvest:${picked}`);
    const value = sellBasket(world);
    notes.push(`sold:${value}`);
    notes.push(`coins:${world.coins}`);
    notes.push(`canPlantEmpty:${canPlant(world, 1, 'lettuce')}`);
    const ok = planted && watered && after > before && picked && value > 0;
    status.textContent = `SELFTEST ${ok ? 'OK' : 'FAIL'} ${notes.join(' ')}`;
    document.title = status.textContent;
    window.__selftest = ok;
  } catch (err) {
    status.textContent = `SELFTEST FAIL ${err.message}`;
    document.title = status.textContent;
    window.__selftest = false;
  }
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;
  announce('MOSSVALE. Press Space or click to start.');

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    handleClicks();
    updateHover();
    while (accumulator >= STEP) {
      accumulator -= STEP;
    }
    renderer.draw(world, screen, { ...ui, mouse: input.mouse }, best, now);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else {
  runGame();
  if (selftest) {
    // Let the first frame paint, then play the scripted opening.
    setTimeout(runSelftest, 300);
  }
}
