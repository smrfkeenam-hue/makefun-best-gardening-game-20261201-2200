// MOSSVALE's input: mouse position and clicks in logical canvas pixels, plus the
// keys. It only reports raw events; main.js decides what a click means.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_SELL = 8;
export const ACTION_RESTART = 16;

export function createInput(canvas) {
  const mouse = { x: -100, y: -100, inside: false };
  const clicks = [];
  const pressed = new Set();

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
    clicks.push(p);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    pressed.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    pressed.delete(event.key.toLowerCase());
  });

  function takeActions() {
    let actions = 0;
    if (pressed.has(' ') || pressed.has('enter')) actions |= ACTION_CONFIRM;
    if (pressed.has('p')) actions |= ACTION_PAUSE;
    if (pressed.has('e')) actions |= ACTION_END_DAY;
    if (pressed.has('s')) actions |= ACTION_SELL;
    if (pressed.has('r')) actions |= ACTION_RESTART;
    pressed.clear();
    return actions;
  }

  function takeClicks() {
    return clicks.splice(0, clicks.length);
  }

  return { mouse, takeActions, takeClicks, pressed };
}
