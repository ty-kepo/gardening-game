// The living garden: one state object every other module reads, the
// actions a player (or the screenshot stager) can take, the gardener's
// walk, particles and floating words, and the day that ends cleanly —
// overnight growth, weather, prices, quests, then a summary.

import { BEDS, CROPS, CROP_BY_ID, GRID, SEASONS, TOOLS, TUNING, WEATHER_NAMES } from './config.js';
import { clearPlot, createPlots, harvestPlot, hoePlot, overnightPlot, plantPlot, waterPlot } from './garden.js';
import { advanceQuests, createPrices, rankFor, rollQuest, sellValue, walkPrices } from './economy.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_SUMMARY = 'summary';

/** Screen-space centre of a plot, for particles, floaters and clicks. */
export function plotCenter(plot) {
  return {
    x: BEDS.x + plot.col * (BEDS.plotW + BEDS.gapX) + BEDS.plotW / 2,
    y: BEDS.y + plot.row * (BEDS.plotH + BEDS.gapY) + BEDS.plotH / 2,
  };
}

export function plotRect(plot) {
  return {
    x: BEDS.x + plot.col * (BEDS.plotW + BEDS.gapX),
    y: BEDS.y + plot.row * (BEDS.plotH + BEDS.gapY),
    w: BEDS.plotW,
    h: BEDS.plotH,
  };
}

export function createWorld(rng) {
  const state = {
    phase: PHASE_TITLE,
    day: 1,
    seasonIndex: 0,
    dayInSeason: 1,
    year: 1,
    coins: TUNING.startCoins,
    energy: TUNING.energyPerDay,
    canWater: TUNING.canCapacity,
    tool: 'can',
    cropChoice: 'sunleaf',
    seeds: {},
    harvest: {},
    plots: createPlots(),
    weather: 'Sunny',
    tomorrow: 'Cloudy',
    prices: createPrices(rng),
    quests: [],
    gardener: { x: 420, y: 330, face: 1, walkPhase: 0, moving: false, toolPose: 0, poseKind: '' },
    hoverPlot: -1,
    targetPlot: -1,
    pendingTool: -1,
    nearPlot: -1,
    particles: [],
    floaters: [],
    message: 'Welcome to Sproutbound Seasons',
    messageTimer: 0,
    summary: null,
    stats: { harvested: 0, earned: 0, planted: 0, watered: 0, questsDone: 0 },
    time: 0,
    rainDrops: [],
    leaves: [],
    buttons: [],
  };
  for (const crop of CROPS) {
    state.seeds[crop.id] = crop.id === 'sunleaf' ? 6 : crop.id === 'ember' ? 4 : 0;
    state.harvest[crop.id] = 0;
  }
  const season = () => SEASONS[state.seasonIndex];

  function say(text) {
    state.message = text;
    state.messageTimer = 3.2;
  }

  function floater(x, y, text, color = '#fff3c4') {
    state.floaters.push({ x, y, text, color, life: 1.6, maxLife: 1.6 });
  }

  function burst(x, y, kind, count) {
    if (state.particles.length > 600) state.particles.splice(0, state.particles.length - 600);
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        kind,
        x: x + rng.range(-16, 16),
        y: y + rng.range(-8, 8),
        vx: rng.range(-40, 40),
        vy: kind === 'drop' ? rng.range(60, 140) : rng.range(-90, -20),
        life: rng.range(0.4, 0.9),
        maxLife: 0.9,
        size: rng.range(2, 4.5),
      });
    }
  }

  /** Water arcs from the can's spout toward the bed being watered. */
  function sprayDrops(fromX, fromY, toX, toY, count) {
    for (let i = 0; i < count; i += 1) {
      const t = rng.next();
      state.particles.push({
        kind: 'drop',
        x: fromX + (toX - fromX) * t + rng.range(-8, 8),
        y: fromY + (toY - fromY) * t - Math.sin(t * Math.PI) * 26 + rng.range(-4, 4),
        vx: (toX - fromX) * 0.7,
        vy: rng.range(90, 170),
        life: rng.range(0.35, 0.7),
        maxLife: 0.7,
        size: rng.range(2, 3.6),
      });
    }
  }

  function spendEnergy(cost, label) {
    if (state.energy < cost) {
      say('Too tired — end the day to rest');
      return false;
    }
    state.energy -= cost;
    if (label) say(label);
    return true;
  }

  function completeQuests(kind, cropId, amount) {
    for (const quest of advanceQuests(state.quests, kind, cropId, amount)) {
      state.coins += quest.reward;
      state.stats.questsDone += 1;
      say(`Quest done: ${quest.text} (+${quest.reward} coins)`);
      const index = state.quests.indexOf(quest);
      state.quests[index] = rollQuest(season(), rng);
    }
  }

  /** Apply the selected tool to a plot. Returns a sound name or ''. */
  function applyTool(plotIndex) {
    const plot = state.plots[plotIndex];
    if (!plot) return '';
    const center = plotCenter(plot);
    const g = state.gardener;
    g.face = center.x >= g.x ? 1 : -1;
    g.poseKind = state.tool;
    g.toolPose = 0.45;

    if (state.tool === 'hoe') {
      if (!spendEnergy(TUNING.hoeCost)) return 'error';
      if (!hoePlot(plot)) { state.energy += TUNING.hoeCost; say('That bed is already tilled'); return 'error'; }
      burst(center.x, center.y + 18, 'soil', 10);
      say('Soil tilled — ready for seed');
      return 'hoe';
    }
    if (state.tool === 'seed') {
      const crop = CROP_BY_ID[state.cropChoice];
      if (plot.state !== 'tilled' || plot.cropId) { say('Seeds need empty tilled soil'); return 'error'; }
      if (state.seeds[crop.id] <= 0) { say(`No ${crop.name} seed — buy some in the inventory`); return 'error'; }
      if (!spendEnergy(TUNING.plantCost)) return 'error';
      state.seeds[crop.id] -= 1;
      plantPlot(plot, crop.id, state.day);
      state.stats.planted += 1;
      burst(center.x, center.y + 10, 'spark', 6);
      say(`${crop.name} planted — water it today`);
      completeQuests('plant', crop.id, 1);
      return 'plant';
    }
    if (state.tool === 'can') {
      if (plot.state === 'wild') { say('Hoe the bed before watering'); return 'error'; }
      if (state.canWater <= 0) { say('The can is empty — click the well to refill'); return 'error'; }
      if (!spendEnergy(TUNING.waterCost)) return 'error';
      state.canWater -= 1;
      waterPlot(plot);
      state.stats.watered += 1;
      sprayDrops(g.x + g.face * 54, g.y - 8, center.x, center.y + 6, 26);
      floater(center.x, center.y - 34, 'watered', '#bfe8ff');
      say(`Watered · can ${state.canWater}/${TUNING.canCapacity}`);
      completeQuests('water', null, 1);
      return 'water';
    }
    if (state.tool === 'basket') {
      if (!plot.cropId || plot.withered || plot.growth < 1) { say('Nothing ripe here yet'); return 'error'; }
      if (!spendEnergy(TUNING.harvestCost)) return 'error';
      const gathered = harvestPlot(plot);
      if (!gathered) return 'error';
      state.harvest[gathered] += 1;
      state.stats.harvested += 1;
      const value = sellValue(gathered, state.prices, season());
      burst(center.x, center.y - 10, 'spark', 12);
      floater(center.x, center.y - 40, `+1 ${CROP_BY_ID[gathered].name}`, '#ffe9a3');
      say(`${CROP_BY_ID[gathered].name} harvested · sells for ${value} today`);
      completeQuests('harvest', gathered, 1);
      return 'harvest';
    }
    if (state.tool === 'scythe') {
      if (!spendEnergy(TUNING.clearCost)) return 'error';
      if (!clearPlot(plot)) { state.energy += TUNING.clearCost; say('Nothing to clear here'); return 'error'; }
      burst(center.x, center.y + 12, 'leaf', 8);
      say('Bed cleared');
      return 'hoe';
    }
    return '';
  }

  function refillCan() {
    if (state.canWater >= TUNING.canCapacity) { say('The can is already full'); return 'click'; }
    state.canWater = TUNING.canCapacity;
    say('Watering can refilled at the well');
    return 'refill';
  }

  function buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if (state.coins < crop.seedCost) { say(`Need ${crop.seedCost} coins for ${crop.name} seed`); return 'error'; }
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    state.cropChoice = cropId;
    say(`Bought ${crop.name} seed · ${state.seeds[cropId]} in pouch`);
    return 'coin';
  }

  function sellHarvest(cropId) {
    if (state.harvest[cropId] <= 0) { say(`No ${CROP_BY_ID[cropId].name} to sell`); return 'error'; }
    const value = sellValue(cropId, state.prices, season());
    state.harvest[cropId] -= 1;
    state.coins += value;
    state.stats.earned += value;
    floater(1050, 430, `+${value} coins`, '#ffe9a3');
    say(`Sold ${CROP_BY_ID[cropId].name} for ${value} coins`);
    completeQuests('sell', cropId, value);
    return 'coin';
  }

  function rollWeather() {
    const roll = rng.next();
    if (state.seasonIndex === 3 && roll < 0.18) return 'Cloudy';
    if (roll < 0.42) return 'Sunny';
    if (roll < 0.68) return 'Cloudy';
    if (roll < 0.88) return 'Rain';
    return 'Golden';
  }

  /**
   * End the day: the night grows what was watered, weather and prices
   * turn, and a summary reports it all before the next morning.
   */
  function endDay() {
    const matured = [];
    const withered = [];
    for (const plot of state.plots) {
      const events = overnightPlot(plot, state.tomorrow, season().name, rng);
      if (events.includes('matured')) matured.push(plot);
      if (events.includes('withered')) withered.push(plot);
    }
    const seasonEnded = state.dayInSeason >= TUNING.daysPerSeason;
    const counted = (list) => {
      const counts = new Map();
      for (const plot of list) {
        const name = CROP_BY_ID[plot.cropId].name;
        counts.set(name, (counts.get(name) || 0) + 1);
      }
      return [...counts.entries()].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name));
    };
    let storageCount = 0;
    let storageValue = 0;
    for (const crop of CROPS) {
      storageCount += state.harvest[crop.id];
      storageValue += state.harvest[crop.id] * sellValue(crop.id, state.prices, season());
    }
    const summary = {
      day: state.day,
      seasonName: season().name,
      dayInSeason: state.dayInSeason,
      matured: counted(matured),
      withered: counted(withered),
      storageCount,
      storageValue,
      tomorrow: state.tomorrow,
      seasonEnded,
      nextSeason: seasonEnded ? SEASONS[(state.seasonIndex + 1) % 4].name : season().name,
      ripe: state.plots.filter((plot) => plot.cropId && !plot.withered && plot.growth >= 1).length,
      earned: state.stats.earned,
      rank: rankFor(state.stats.earned).name,
    };
    state.summary = summary;
    state.phase = PHASE_SUMMARY;
    return summary;
  }

  /** Morning after: advance the calendar, refill energy, turn prices. */
  function nextDay() {
    state.day += 1;
    if (state.dayInSeason >= TUNING.daysPerSeason) {
      state.dayInSeason = 1;
      state.seasonIndex = (state.seasonIndex + 1) % 4;
      if (state.seasonIndex === 0) state.year += 1;
      state.quests = [rollQuest(season(), rng), rollQuest(season(), rng), rollQuest(season(), rng)];
      say(`${season().name} begins — ${CROP_BY_ID[season().bonusCrop].name} is in demand`);
    } else {
      state.dayInSeason += 1;
      say(`${season().name} · Day ${state.dayInSeason} — ${state.tomorrow} skies`);
    }
    state.weather = state.tomorrow;
    state.tomorrow = rollWeather();
    walkPrices(state.prices, season(), rng);
    state.energy = TUNING.energyPerDay;
    state.phase = PHASE_PLAY;
    state.summary = null;
  }

  function startGame() {
    state.phase = PHASE_PLAY;
    if (state.quests.length === 0) {
      state.quests = [rollQuest(season(), rng), rollQuest(season(), rng), rollQuest(season(), rng)];
    }
    say('Hoe a bed, plant seed, keep it watered');
  }

  /** Move the gardener; input gives a direction, clicks give a target. */
  function update(dt, move) {
    state.time += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    const g = state.gardener;
    let dx = move.x;
    let dy = move.y;
    if (state.targetPlot >= 0 && dx === 0 && dy === 0) {
      const center = plotCenter(state.plots[state.targetPlot]);
      const tx = center.x - g.x;
      const ty = center.y + 34 - g.y;
      const dist = Math.hypot(tx, ty);
      if (dist < 14) {
        const plotIndex = state.targetPlot;
        state.targetPlot = -1;
        state.pendingTool = plotIndex;
      } else {
        dx = tx / dist;
        dy = ty / dist;
      }
    }
    const len = Math.hypot(dx, dy);
    g.moving = len > 0.01;
    if (g.moving) {
      g.x += (dx / (len || 1)) * TUNING.gardenerSpeed * dt;
      g.y += (dy / (len || 1)) * TUNING.gardenerSpeed * dt;
      if (Math.abs(dx) > 0.1) g.face = dx > 0 ? 1 : -1;
      g.walkPhase += dt * 10;
    }
    g.x = Math.max(24, Math.min(836, g.x));
    g.y = Math.max(96, Math.min(588, g.y));
    if (g.toolPose > 0) g.toolPose -= dt;

    // Hover = the plot under the gardener's feet reach, else the mouse's.
    state.nearPlot = nearestPlot(g.x, g.y);

    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.kind !== 'drop') particle.vy += 160 * dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);
    for (const item of state.floaters) {
      item.life -= dt;
      item.y -= 26 * dt;
    }
    state.floaters = state.floaters.filter((item) => item.life > 0);
    updateAmbience(dt);
  }

  function nearestPlot(x, y) {
    let best = -1;
    let bestDist = 86;
    for (const plot of state.plots) {
      const center = plotCenter(plot);
      const dist = Math.hypot(center.x - x, center.y + 20 - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = plot.index;
      }
    }
    return best;
  }

  /** Rain streaks, autumn leaves and winter snow drift over the beds. */
  function updateAmbience(dt) {
    if (state.weather === 'Rain' && rng.chance(0.7)) {
      state.rainDrops.push({ x: rng.range(0, 840), y: -10, speed: rng.range(420, 620) });
    }
    for (const drop of state.rainDrops) drop.y += drop.speed * dt;
    state.rainDrops = state.rainDrops.filter((drop) => drop.y < 600);
    if ((state.seasonIndex === 2 || state.seasonIndex === 3) && rng.chance(0.12)) {
      state.leaves.push({ x: rng.range(0, 840), y: -8, sway: rng.range(0, 6.28), speed: rng.range(24, 52) });
    }
    for (const leaf of state.leaves) {
      leaf.y += leaf.speed * dt;
      leaf.sway += dt * 2;
      leaf.x += Math.sin(leaf.sway) * 22 * dt;
    }
    state.leaves = state.leaves.filter((leaf) => leaf.y < 610);
  }

  return {
    state,
    season,
    say,
    floater,
    burst,
    sprayDrops,
    applyTool,
    refillCan,
    buySeed,
    sellHarvest,
    endDay,
    nextDay,
    startGame,
    update,
    nearestPlot,
    plotCenter,
    plotRect,
    tools: TOOLS,
    grid: GRID,
    weatherNames: WEATHER_NAMES,
  };
}
