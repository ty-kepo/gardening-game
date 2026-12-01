// Boot and the one loop: read input, walk the gardener, dispatch
// clicks to the buttons the renderer registered, and paint. Screens:
// title, play, and the day summary. ?shot=garden|harvest|autumn|
// summary (with &seed=N) stages a screenshot scene and sets
// window.__shotReady instead of running the loop.

import { CROPS, TOOLS, WELL } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createInput, ACTION_CONFIRM, ACTION_CYCLE_SEED, ACTION_END_DAY, ACTION_MUTE } from './input.js';
import { createWorld, PHASE_PLAY, PHASE_SUMMARY, PHASE_TITLE, plotRect } from './world.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'sproutbound-best-earned';
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const state = world.state;

function announce(message) {
  status.textContent = message;
}

function playSound(name) {
  if (name && typeof audio[name] === 'function') audio[name]();
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    const best = Math.max(readBest(), state.stats.earned);
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Storage can be off; the garden still grows.
  }
}

function beginDay() {
  world.nextDay();
  playSound('dawn');
  announce(`${world.season().name}, day ${state.dayInSeason}. ${state.weather} today.`);
}

function finishDay() {
  world.endDay();
  saveBest();
  playSound('quest');
  announce(`Day ${state.summary.dayInSeason} complete. ${state.summary.ripe} crops ripe.`);
}

function cycleSeed() {
  const index = CROPS.findIndex((crop) => crop.id === state.cropChoice);
  const next = CROPS[(index + 1) % CROPS.length];
  state.cropChoice = next.id;
  state.tool = 'seed';
  world.say(`Seed pouch: ${next.name} (${state.seeds[next.id]} seeds)`);
  playSound('click');
}

function hitButton(x, y) {
  for (let i = state.buttons.length - 1; i >= 0; i -= 1) {
    const button = state.buttons[i];
    if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) return button;
  }
  return null;
}

function plotAt(x, y) {
  for (const plot of state.plots) {
    const rect = plotRect(plot);
    if (x >= rect.x - 4 && x <= rect.x + rect.w + 4 && y >= rect.y - 4 && y <= rect.y + rect.h + 4) return plot.index;
  }
  return -1;
}

function handleClick(click) {
  audio.wake();
  const button = hitButton(click.x, click.y);
  if (button) {
    if (button.id === 'start') {
      world.startGame();
      playSound('dawn');
      announce('Gardening. Hoe a bed, plant seed, keep it watered.');
    } else if (button.id === 'nextDay') beginDay();
    else if (button.id === 'endDay' && state.phase === PHASE_PLAY) finishDay();
    else if (button.id === 'well') playSound(world.refillCan());
    else if (button.id.startsWith('tool:')) {
      state.tool = TOOLS[Number(button.id.slice(5))].id;
      playSound('click');
    } else if (button.id.startsWith('seedRow:')) {
      state.cropChoice = button.id.slice(8);
      state.tool = 'seed';
      playSound('click');
    } else if (button.id.startsWith('buy:')) playSound(world.buySeed(button.id.slice(4)));
    else if (button.id.startsWith('sell:')) playSound(world.sellHarvest(button.id.slice(5)));
    return;
  }
  if (state.phase !== PHASE_PLAY) return;
  const plotIndex = plotAt(click.x, click.y);
  if (plotIndex >= 0) {
    const near = world.nearestPlot(state.gardener.x, state.gardener.y);
    if (near === plotIndex) playSound(world.applyTool(plotIndex));
    else state.targetPlot = plotIndex;
  }
}

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let last = performance.now();
  announce('Sproutbound Seasons. Press Enter or click Start Gardening.');

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const actions = input.takeActions();
    const toolPick = input.takeToolPick();
    if (toolPick >= 0) {
      state.tool = TOOLS[toolPick].id;
      audio.wake();
      playSound('click');
    }
    if (actions & ACTION_MUTE) {
      audio.wake();
      world.say(audio.toggleMute() ? 'Sound off' : 'Sound on');
    }
    if (actions & ACTION_CYCLE_SEED && state.phase === PHASE_PLAY) cycleSeed();
    if (actions & ACTION_CONFIRM) {
      audio.wake();
      if (state.phase === PHASE_TITLE) {
        world.startGame();
        playSound('dawn');
      } else if (state.phase === PHASE_SUMMARY) beginDay();
      else if (state.nearPlot >= 0) playSound(world.applyTool(state.nearPlot));
    }
    if (actions & ACTION_END_DAY && state.phase === PHASE_PLAY) finishDay();
    for (const click of input.takeClicks()) handleClick(click);
    if (state.phase === PHASE_PLAY) {
      state.hoverPlot = plotAt(input.mouse.x, input.mouse.y);
      world.update(dt, input.direction());
      if (state.pendingTool !== undefined && state.pendingTool >= 0) {
        playSound(world.applyTool(state.pendingTool));
        state.pendingTool = -1;
      }
    } else {
      world.update(dt, { x: 0, y: 0 });
    }
    renderer.draw(state);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
