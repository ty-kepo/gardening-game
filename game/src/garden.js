// The soil itself: plot state, tilling, planting, watering, the
// overnight growth step, and harvests. Pure rules — no drawing, no
// input — so the screenshot stager can play the same rules forward.

import { CROP_BY_ID, GRID, PLOT_COUNT, STAGES, TUNING, WEATHERS } from './config.js';

/** One bed. `state` walks wild -> tilled -> growing; crop fields ride along. */
export function createPlot(index) {
  return {
    index,
    col: index % GRID.cols,
    row: Math.floor(index / GRID.cols),
    state: 'wild',
    cropId: null,
    growth: 0,
    moisture: 30,
    fertility: 80,
    dryDays: 0,
    withered: false,
    weed: false,
    plantedDay: 0,
  };
}

export function createPlots() {
  const plots = [];
  for (let index = 0; index < PLOT_COUNT; index += 1) plots.push(createPlot(index));
  return plots;
}

/** The growth stage name for a planted plot, from its 0..1 growth. */
export function stageOf(plot) {
  if (!plot.cropId) return null;
  if (plot.withered) return 'withered';
  if (plot.growth >= 1) return 'mature';
  if (plot.growth >= 0.55) return 'young';
  if (plot.growth >= 0.22) return 'sprout';
  return 'seed';
}

export function isMature(plot) {
  return Boolean(plot.cropId) && !plot.withered && plot.growth >= 1;
}

/** Hoe a wild bed into tilled soil. Returns false when there is nothing to till. */
export function hoePlot(plot) {
  if (plot.state !== 'wild') return false;
  plot.state = 'tilled';
  plot.weed = false;
  plot.moisture = Math.max(plot.moisture, 25);
  return true;
}

/** Sow a seed into tilled, empty soil. */
export function plantPlot(plot, cropId, day) {
  if (plot.state !== 'tilled' || plot.cropId) return false;
  plot.cropId = cropId;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.withered = false;
  plot.plantedDay = day;
  return true;
}

/** Pour one can-charge of water onto a bed. */
export function waterPlot(plot) {
  if (plot.state === 'wild') return false;
  plot.moisture = Math.min(100, plot.moisture + TUNING.waterAmount);
  return true;
}

/**
 * Harvest a mature crop. Returns the crop id gathered, or null. A
 * regrowing bush drops back to young and keeps its roots; every other
 * crop leaves tilled soil a little poorer than it found it.
 */
export function harvestPlot(plot) {
  if (!isMature(plot)) return null;
  const crop = CROP_BY_ID[plot.cropId];
  const gathered = plot.cropId;
  plot.fertility = Math.max(15, plot.fertility - TUNING.fertilityLoss);
  if (crop.regrow) {
    plot.growth = 0.55;
    plot.dryDays = 0;
  } else {
    plot.cropId = null;
    plot.growth = 0;
    plot.state = 'tilled';
  }
  return gathered;
}

/** Scythe a bed clean: crop, weeds and wither all go, soil stays tilled. */
export function clearPlot(plot) {
  if (plot.state === 'wild' && !plot.weed) return false;
  plot.cropId = null;
  plot.growth = 0;
  plot.withered = false;
  plot.weed = false;
  plot.dryDays = 0;
  plot.state = 'tilled';
  return true;
}

/** How fast a crop grows in a season: in season full, beside it slower. */
export function seasonFactor(crop, seasonName) {
  if (crop.seasons.includes(seasonName)) return 1;
  if (seasonName === 'Winter') return 0.25;
  return 0.6;
}

/**
 * One night over one bed: weather moves the moisture, a watered crop
 * grows (faster in its season, slower in tired soil), a thirsty one
 * counts dry days toward withering, and fallow soil recovers. Returns
 * event names the world turns into messages: 'matured', 'withered'.
 */
export function overnightPlot(plot, weatherName, seasonName, rng) {
  const events = [];
  const weather = WEATHERS[weatherName];
  if (plot.state === 'wild') {
    if (rng.chance(0.05)) plot.weed = true;
    return events;
  }
  plot.moisture = Math.max(0, Math.min(100, plot.moisture + weather.moisture));
  if (!plot.cropId) {
    plot.fertility = Math.min(100, plot.fertility + TUNING.fallowRegain);
    if (rng.chance(0.06)) plot.weed = true;
    return events;
  }
  if (plot.withered) return events;
  const crop = CROP_BY_ID[plot.cropId];
  if (plot.moisture >= crop.thirst) {
    plot.dryDays = 0;
    const soilFactor = 0.75 + (plot.fertility / 100) * 0.25;
    // A deeply watered bed (well past the crop's thirst) grows faster:
    // watering generously, not just barely, is rewarded.
    const deepBonus = plot.moisture >= crop.thirst + 25 ? 1.2 : 1;
    const step = (1 / crop.days) * seasonFactor(crop, seasonName) * soilFactor * weather.growth * deepBonus;
    const wasMature = plot.growth >= 1;
    plot.growth = Math.min(1, plot.growth + step);
    if (!wasMature && plot.growth >= 1) events.push('matured');
  } else {
    plot.dryDays += 1;
    if (plot.dryDays >= TUNING.dryDaysToWither) {
      plot.withered = true;
      events.push('withered');
    }
  }
  return events;
}

/** A one-line soil report for the hover tooltip. */
export function describePlot(plot) {
  if (plot.state === 'wild') return plot.weed ? 'Wild bed, weedy — hoe it' : 'Wild bed — hoe it';
  if (plot.withered) return 'Withered — scythe it clear';
  if (!plot.cropId) return 'Tilled soil — ready for seed';
  const crop = CROP_BY_ID[plot.cropId];
  const stage = stageOf(plot);
  if (stage === 'mature') return `${crop.name} — ripe! Basket it`;
  return `${crop.name} · ${stage} · ${Math.round(plot.growth * 100)}% grown`;
}

export { STAGES };
