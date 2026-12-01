// The screenshot scenes behind ?shot=garden|harvest|autumn|summary.
// Each scene plays the real rules forward — hoeing, planting, watering,
// ending days — so every frame is a garden the game itself grew, then
// poses the gardener mid-action for the camera. Same seed, same frame.

import { CROP_BY_ID } from './config.js';
import { sellValue } from './economy.js';
import { PHASE_SUMMARY } from './world.js';

function useTool(world, tool, plotIndex) {
  world.state.tool = tool;
  world.applyTool(plotIndex);
}

function plant(world, plotIndex, cropId) {
  world.state.seeds[cropId] += 1;
  world.state.cropChoice = cropId;
  useTool(world, 'seed', plotIndex);
}

/** Sow into an empty tilled bed, spread across the grid so refills
 *  after a harvest do not clump in the top rows. */
function plantEmpty(world, cropId) {
  const empties = world.state.plots
    .filter((p) => p.state === 'tilled' && !p.cropId)
    .sort((a, b) => ((a.index * 11) % 24) - ((b.index * 11) % 24));
  if (empties.length > 0) plant(world, empties[0].index, cropId);
}

function waterAll(world) {
  for (const plot of world.state.plots) {
    if (plot.cropId && !plot.withered) {
      if (world.state.canWater <= 0) world.refillCan();
      world.state.energy = 99;
      useTool(world, 'can', plot.index);
    }
  }
}

function sleep(world) {
  world.state.energy = 99;
  world.endDay();
  world.nextDay();
  world.state.energy = 99;
}

function hoeRow(world, row) {
  for (let col = 0; col < 6; col += 1) {
    world.state.energy = 99;
    useTool(world, 'hoe', row * 6 + col);
  }
}

/** Staging plays many actions with no frames between: clear their
 *  particles and floaters so only the posed moment shows. */
function clearFx(world) {
  world.state.particles = [];
  world.state.floaters = [];
}

function poseWatering(world, plotIndex) {
  clearFx(world);
  const center = world.plotCenter(world.state.plots[plotIndex]);
  const g = world.state.gardener;
  g.x = center.x - 52;
  g.y = center.y + 30;
  g.face = 1;
  world.state.tool = 'can';
  g.poseKind = 'can';
  g.toolPose = 0.45;
  world.sprayDrops(g.x + 54, g.y - 8, center.x, center.y + 6, 34);
  world.state.hoverPlot = plotIndex;
  world.say(`Watered · can ${world.state.canWater}/6`);
}

function settle(world, seconds) {
  const steps = Math.round(seconds * 30);
  for (let i = 0; i < steps; i += 1) world.update(1 / 30, { x: 0, y: 0 });
}

/** Cover: Spring Day 8, beds at every stage, gardener mid-watering. */
function stageGarden(world) {
  world.startGame();
  hoeRow(world, 0);
  hoeRow(world, 1);
  hoeRow(world, 2);
  hoeRow(world, 3);
  // Day 1: the first sowing.
  plant(world, 0, 'sunleaf');
  plant(world, 1, 'sunleaf');
  plant(world, 2, 'ember');
  plant(world, 3, 'ember');
  plant(world, 6, 'moonberry');
  plant(world, 7, 'goldmelon');
  waterAll(world);
  sleep(world);
  // Day 2: more beds, and the first lettuce nearly there.
  plant(world, 4, 'sunleaf');
  plant(world, 8, 'ember');
  plant(world, 12, 'frostkale');
  waterAll(world);
  sleep(world);
  // Day 3: harvest the first lettuce into the basket, resow.
  world.state.tool = 'basket';
  world.state.energy = 99;
  world.applyTool(0);
  world.applyTool(1);
  plant(world, 0, 'sunleaf');
  plant(world, 5, 'moonberry');
  plant(world, 9, 'goldmelon');
  plant(world, 13, 'ember');
  waterAll(world);
  sleep(world);
  // Day 4: one carrot joins the harvest; staggered sowings begin.
  world.state.tool = 'basket';
  world.state.energy = 99;
  world.applyTool(2);
  plant(world, 2, 'ember');
  plant(world, 14, 'sunleaf');
  plant(world, 15, 'starpumpkin');
  plant(world, 20, 'sunleaf');
  waterAll(world);
  sleep(world);
  // Days 5-6: keep staggering so every stage shows at once.
  plant(world, 1, 'ember');
  plant(world, 16, 'moonberry');
  plant(world, 18, 'frostkale');
  plant(world, 21, 'ember');
  waterAll(world);
  sleep(world);
  plant(world, 17, 'sunleaf');
  plant(world, 19, 'ember');
  plant(world, 22, 'moonberry');
  waterAll(world);
  sleep(world);
  // Day 7 morning: sell one lettuce, sow one fresh seed, pose watering.
  world.sellHarvest('sunleaf');
  world.state.seeds.sunleaf += 2;
  world.state.seeds.moonberry += 2;
  world.state.seeds.goldmelon += 2;
  world.state.seeds.frostkale += 2;
  world.state.seeds.starpumpkin += 1;
  plant(world, 10, 'sunleaf');
  world.state.canWater = 4;
  poseWatering(world, 8);
  settle(world, 0.12);
  world.state.energy = 18;
  return world.state;
}

/** Summer: ripe melons and berries, basket work, coins rising. */
function stageHarvest(world) {
  stageGarden(world);
  // Run the season out to summer with steady care.
  for (let day = 0; day < 6; day += 1) {
    waterAll(world);
    sleep(world);
  }
  // Summer Day 3: sow the summer crops widely.
  hoeRow(world, 3);
  plant(world, 18, 'goldmelon');
  plant(world, 19, 'moonberry');
  plant(world, 20, 'goldmelon');
  plant(world, 21, 'moonberry');
  plant(world, 22, 'sunleaf');
  waterAll(world);
  for (let day = 0; day < 5; day += 1) {
    waterAll(world);
    sleep(world);
  }
  // Harvest the greens, one melon and one berry bush; leave the rest.
  world.state.tool = 'basket';
  let melonsTaken = 0;
  let berriesTaken = 0;
  for (const plot of world.state.plots) {
    if (!plot.cropId || plot.growth < 1 || plot.withered) continue;
    if (plot.cropId === 'goldmelon' && melonsTaken >= 1) continue;
    if (plot.cropId === 'moonberry' && berriesTaken >= 1) continue;
    const wasMelon = plot.cropId === 'goldmelon';
    const wasBerry = plot.cropId === 'moonberry';
    world.state.energy = 99;
    if (world.applyTool(plot.index) === 'harvest') {
      if (wasMelon) melonsTaken += 1;
      if (wasBerry) berriesTaken += 1;
    }
  }
  world.sellHarvest('sunleaf');
  world.sellHarvest('ember');
  // Resow emptied beds over two mornings so young growth shows too.
  plantEmpty(world, 'sunleaf');
  plantEmpty(world, 'ember');
  plantEmpty(world, 'moonberry');
  plantEmpty(world, 'goldmelon');
  plantEmpty(world, 'sunleaf');
  plantEmpty(world, 'ember');
  plantEmpty(world, 'moonberry');
  plantEmpty(world, 'sunleaf');
  plantEmpty(world, 'goldmelon');
  waterAll(world);
  sleep(world);
  plantEmpty(world, 'sunleaf');
  plantEmpty(world, 'frostkale');
  plantEmpty(world, 'moonberry');
  plantEmpty(world, 'ember');
  plantEmpty(world, 'sunleaf');
  plantEmpty(world, 'ember');
  plantEmpty(world, 'moonberry');
  waterAll(world);
  world.state.seeds.goldmelon += 2;
  world.state.seeds.moonberry += 3;
  world.state.seeds.sunleaf += 2;
  // Pose: basket beside a still-ripe melon, sparkles in the air.
  clearFx(world);
  const ripe = world.state.plots.find((plot) => plot.cropId === 'goldmelon' && plot.growth >= 1) || world.state.plots[18];
  const center = world.plotCenter(ripe);
  const g = world.state.gardener;
  g.x = center.x - 72;
  g.y = center.y + 36;
  g.face = 1;
  world.state.tool = 'basket';
  g.poseKind = 'basket';
  g.toolPose = 0.45;
  world.burst(center.x, center.y - 8, 'spark', 14);
  world.floater(center.x + 6, center.y - 18, `+1 ${CROP_BY_ID.goldmelon.name}`, '#ffe9a3');
  world.say(`Gold Melon harvested · sells for ${sellValue('goldmelon', world.state.prices, world.season())} today`);
  world.state.hoverPlot = ripe.index;
  world.state.canWater = 5;
  world.state.energy = 15;
  settle(world, 0.1);
  return world.state;
}

/** Autumn: pumpkins and kale under falling leaves, bonus in demand. */
function stageAutumn(world) {
  stageHarvest(world);
  for (let day = 0; day < 8; day += 1) {
    waterAll(world);
    sleep(world);
  }
  // Early autumn: clear a row for the prize crops.
  for (let col = 0; col < 6; col += 1) {
    world.state.energy = 99;
    useTool(world, 'scythe', col);
    plant(world, col, col % 2 === 0 ? 'starpumpkin' : 'frostkale');
  }
  plant(world, 6, 'ember');
  plant(world, 7, 'starpumpkin');
  waterAll(world);
  for (let day = 0; day < 8; day += 1) {
    waterAll(world);
    sleep(world);
  }
  // Pick two ripe pumpkins into the harvest, leave the rest glowing.
  world.state.tool = 'basket';
  let pumpkinsTaken = 0;
  for (const plot of world.state.plots) {
    if (plot.cropId === 'starpumpkin' && plot.growth >= 1 && pumpkinsTaken < 2) {
      world.state.energy = 99;
      if (world.applyTool(plot.index) === 'harvest') pumpkinsTaken += 1;
    }
  }
  plant(world, 2, 'frostkale');
  // Refill the emptied beds so the whole garden reads full.
  plantEmpty(world, 'ember');
  plantEmpty(world, 'frostkale');
  plantEmpty(world, 'sunleaf');
  plantEmpty(world, 'starpumpkin');
  waterAll(world);
  sleep(world);
  plantEmpty(world, 'ember');
  plantEmpty(world, 'frostkale');
  waterAll(world);
  world.state.seeds.starpumpkin += 2;
  world.state.seeds.frostkale += 3;
  world.state.seeds.ember += 2;
  world.state.canWater = 3;
  // Water a young bed in the lower rows, clear of the fence.
  const young = world.state.plots.find((p) => p.cropId && p.growth < 0.55 && p.row >= 1) || world.state.plots[8];
  poseWatering(world, young.index);
  settle(world, 0.5);
  world.state.energy = 20;
  return world.state;
}

/** The day ends cleanly: the summary over a garden that grew. */
function stageSummary(world) {
  stageGarden(world);
  // A day of real work, then the night ripens the youngest lettuce.
  plant(world, 11, 'ember');
  waterAll(world);
  world.state.energy = 9;
  clearFx(world);
  world.endDay();
  world.state.phase = PHASE_SUMMARY;
  settle(world, 0.1);
  return world.state;
}

export function stageShot(name, world) {
  if (name === 'harvest') return stageHarvest(world);
  if (name === 'autumn') return stageAutumn(world);
  if (name === 'summary') return stageSummary(world);
  return stageGarden(world);
}
