// Keyboard and mouse, translated into game intentions: a move vector
// from WASD/arrows, one-shot actions (confirm, end day, mute, tool and
// seed picks), and clicks mapped into the 1280x720 garden space.

import { VIEW } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_MUTE = 4;
export const ACTION_CYCLE_SEED = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let toolPick = -1;
  const clicks = [];
  const mouse = { x: -1, y: -1, down: false };

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    keys.add(key);
    if (key === ' ' || key === 'enter' || key === 'e') actions |= ACTION_CONFIRM;
    if (key === 'n') actions |= ACTION_END_DAY;
    if (key === 'm') actions |= ACTION_MUTE;
    if (key === 'q' || key === 'tab') {
      actions |= ACTION_CYCLE_SEED;
      event.preventDefault();
    }
    const digit = Number.parseInt(key, 10);
    if (digit >= 1 && digit <= 5) toolPick = digit - 1;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

  canvas.addEventListener('mousemove', (event) => {
    const pos = toGame(event);
    mouse.x = pos.x;
    mouse.y = pos.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const pos = toGame(event);
    mouse.x = pos.x;
    mouse.y = pos.y;
    mouse.down = true;
    clicks.push(pos);
  });
  canvas.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    if (touch) clicks.push(toGame(touch));
    event.preventDefault();
  }, { passive: false });

  return {
    mouse,
    direction() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      return { x, y };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeToolPick() {
      const picked = toolPick;
      toolPick = -1;
      return picked;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
