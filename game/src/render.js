// Everything the player sees, painted on one canvas: the beds and
// their crops at every stage, the gardener with the tool in hand, the
// season calendar, the seed and harvest inventory, the market board,
// the tool hotbar, and the day's summary. Drawing also registers the
// clickable buttons the main loop dispatches.

import { BEDS, CALENDAR_PANEL, CROPS, CROP_BY_ID, HOTBAR, INVENTORY_PANEL, MARKET_PANEL, SEASONS, TOOLS, TUNING, VIEW, WELL } from './config.js';
import { describePlot, isMature, stageOf } from './garden.js';
import { rankFor, sellValue } from './economy.js';
import { PHASE_PLAY, PHASE_SUMMARY, PHASE_TITLE, plotCenter, plotRect } from './world.js';

const INK = '#3a2a18';
const PANEL = '#fff6df';
const PANEL_EDGE = '#7a5227';
const TEAL = '#1f7a6d';
const ORANGE = '#e8862a';

function shortName(crop) {
  return crop.name.replace(' Lettuce', '').replace(' Carrot', '').replace('Star ', '');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, box, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(58, 42, 24, 0.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = TEAL;
  roundRect(ctx, box.x, box.y, box.w, 30, 12);
  ctx.fill();
  ctx.fillRect(box.x, box.y + 16, box.w, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, box.x + 14, box.y + 21);
}

function soilColor(moisture) {
  const t = Math.max(0, Math.min(1, moisture / 100));
  const dry = [176, 137, 84];
  const wet = [93, 58, 31];
  const mix = dry.map((v, i) => Math.round(v + (wet[i] - v) * t));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

/** One crop at one stage, drawn around (x, y) standing on the soil. */
function drawPlant(ctx, crop, stage, x, y, time, index, sizeMul = 1) {
  const sway = Math.sin(time * 1.6 + index * 1.7) * 1.6;
  ctx.save();
  ctx.translate(x + sway * 0.3, y);
  ctx.scale(sizeMul, sizeMul);
  if (stage === 'seed') {
    ctx.fillStyle = '#4a2f18';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d9a0';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(dx, -3, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 'sprout') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -12);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-7, -14, 8, 4.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(7, -14, 8, 4.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const big = stage === 'mature';
  const s = big ? 1 : 0.62;
  ctx.scale(s, s);
  if (crop.id === 'sunleaf') {
    ctx.fillStyle = '#3f9e2e';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 17, -8 + Math.sin(a) * 6, 15, 9, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -10, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cdeea4';
    ctx.beginPath();
    ctx.arc(-4, -14, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'ember') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    for (const dx of [-9, -3, 3, 9]) {
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(dx, -22, dx * 1.5, -34 - Math.abs(dx));
      ctx.stroke();
    }
    if (big) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(-11, -8);
      ctx.lineTo(11, -8);
      ctx.lineTo(0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffb066';
      ctx.fillRect(-9, -5, 18, 3);
    }
  } else if (crop.id === 'moonberry') {
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-14, -14, 15], [14, -14, 15], [0, -24, 17], [-6, -8, 13], [8, -8, 13]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (big) {
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-16, -18], [10, -26], [18, -10], [-4, -12], [2, -30]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dbe7ff';
        ctx.beginPath();
        ctx.arc(dx - 1.5, dy - 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    }
  } else if (crop.id === 'goldmelon') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.quadraticCurveTo(-8, -16, 6, -8);
    ctx.quadraticCurveTo(18, -2, 26, -10);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy] of [[-18, -8], [0, -14], [20, -12]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 11, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (big) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(2, -6, 21, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c98a12';
      ctx.lineWidth = 3;
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.moveTo(2 + dx, -19);
        ctx.quadraticCurveTo(2 + dx * 1.3, -6, 2 + dx, 7);
        ctx.stroke();
      }
    }
  } else if (crop.id === 'frostkale') {
    ctx.fillStyle = crop.leaf;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 16, -12 + Math.sin(a) * 7, 13, 7, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -14, 10, 0, Math.PI * 2);
    ctx.fill();
    if (big) {
      ctx.fillStyle = '#eafaf3';
      for (const [dx, dy] of [[-14, -20], [12, -22], [0, -26]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.id === 'starpumpkin') {
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy] of [[-20, -6], [20, -6], [0, -12]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 14, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (big) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, -8, 24, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b34a10';
      ctx.lineWidth = 3;
      for (const dx of [-14, -5, 5, 14]) {
        ctx.beginPath();
        ctx.moveTo(dx, -23);
        ctx.quadraticCurveTo(dx * 1.25, -8, dx, 7);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a7a2e';
      ctx.fillRect(-3, -28, 6, 7);
      ctx.fillStyle = '#ffe27a';
      ctx.font = 'bold 13px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', 0, -2);
    }
  }
  ctx.restore();
}

function drawPlot(ctx, plot, state) {
  const rect = plotRect(plot);
  const center = plotCenter(plot);
  ctx.save();
  // Wooden bed frame.
  ctx.fillStyle = '#8a5a2e';
  roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 8);
  ctx.fill();
  if (plot.state === 'wild') {
    ctx.fillStyle = '#6fae4a';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#598c39';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const gx = rect.x + 12 + ((plot.index * 37 + i * 23) % (rect.w - 24));
      const gy = rect.y + 18 + ((plot.index * 19 + i * 29) % (rect.h - 30));
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3, gy - 9);
      ctx.moveTo(gx + 4, gy);
      ctx.lineTo(gx + 6, gy - 8);
      ctx.stroke();
    }
    if (plot.weed) {
      ctx.strokeStyle = '#3d6b24';
      ctx.lineWidth = 3;
      for (const dx of [-24, 0, 24]) {
        ctx.beginPath();
        ctx.moveTo(center.x + dx, center.y + 22);
        ctx.lineTo(center.x + dx - 6, center.y - 6);
        ctx.moveTo(center.x + dx, center.y + 22);
        ctx.lineTo(center.x + dx + 7, center.y - 2);
        ctx.stroke();
      }
    }
  } else {
    ctx.fillStyle = soilColor(plot.moisture);
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let row = 0; row < 3; row += 1) {
      const fy = rect.y + 24 + row * 28;
      ctx.beginPath();
      ctx.moveTo(rect.x + 8, fy);
      ctx.lineTo(rect.x + rect.w - 8, fy);
      ctx.stroke();
    }
    if (plot.cropId) {
      const crop = CROP_BY_ID[plot.cropId];
      const stage = stageOf(plot);
      if (plot.withered) {
        ctx.strokeStyle = '#8a7a4a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(center.x, center.y + 16);
        ctx.quadraticCurveTo(center.x + 10, center.y - 6, center.x + 20, center.y - 2);
        ctx.stroke();
        ctx.fillStyle = '#a08c52';
        ctx.beginPath();
        ctx.ellipse(center.x + 20, center.y, 10, 5, 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // A bed holds a row of plants: one hero in the middle, two
        // companions at its sides once the crop is past sprouting.
        drawPlant(ctx, crop, stage, center.x, center.y + 22, state.time, plot.index, 1.25);
        if (stage === 'young' || stage === 'mature') {
          drawPlant(ctx, crop, stage, center.x - 34, center.y + 26, state.time, plot.index + 40, 0.8);
          drawPlant(ctx, crop, stage, center.x + 34, center.y + 26, state.time, plot.index + 80, 0.8);
        } else if (stage === 'sprout') {
          drawPlant(ctx, crop, stage, center.x - 30, center.y + 24, state.time, plot.index + 40, 0.85);
          drawPlant(ctx, crop, stage, center.x + 30, center.y + 24, state.time, plot.index + 80, 0.85);
        }
        if (isMature(plot)) {
          const pulse = 0.65 + Math.sin(state.time * 3 + plot.index) * 0.2;
          ctx.strokeStyle = `rgba(255, 210, 63, ${pulse})`;
          ctx.lineWidth = 3;
          roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 6);
          ctx.stroke();
        }
      }
      // Moisture and growth meters along the bed's foot.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(rect.x + 10, rect.y + rect.h - 16, rect.w - 20, 5);
      ctx.fillStyle = plot.moisture >= crop.thirst ? '#57b6e8' : '#e86a4a';
      ctx.fillRect(rect.x + 10, rect.y + rect.h - 16, ((rect.w - 20) * plot.moisture) / 100, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(rect.x + 10, rect.y + rect.h - 9, rect.w - 20, 5);
      ctx.fillStyle = '#8ee06a';
      ctx.fillRect(rect.x + 10, rect.y + rect.h - 9, (rect.w - 20) * Math.min(1, plot.growth), 5);
    }
  }
  ctx.restore();
}

/** The gardener, tool in hand — the watering can reads at a glance. */
function drawGardener(ctx, state) {
  const g = state.gardener;
  const bob = g.moving ? Math.abs(Math.sin(g.walkPhase)) * 3 : Math.sin(state.time * 2) * 0.8;
  ctx.save();
  ctx.translate(g.x, g.y - bob);
  ctx.scale(g.face * 1.32, 1.32);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 30 + bob, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and overalls.
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(-11, 20, 9, 8);
  ctx.fillRect(3, 20, 9, 8);
  ctx.fillStyle = '#2e6f8e';
  ctx.fillRect(-12, 2, 24, 20);
  // Shirt and arms.
  ctx.fillStyle = '#f3e3b8';
  ctx.fillRect(-13, -16, 26, 20);
  ctx.fillRect(-18, -14, 6, 16);
  ctx.fillRect(12, -14, 6, 16);
  // Head and straw hat.
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath();
  ctx.arc(0, -24, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath();
  ctx.ellipse(0, -30, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -31, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(4, -24, 1.6, 0, Math.PI * 2);
  ctx.fill();

  const posing = g.toolPose > 0;
  ctx.save();
  ctx.translate(16, -6);
  if (state.tool === 'can') {
    ctx.rotate(posing ? -0.55 : -0.12);
    ctx.fillStyle = '#2a9db8';
    roundRect(ctx, -8, -6, 32, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#1f7a8e';
    ctx.fillRect(22, -2, 16, 6);
    ctx.beginPath();
    ctx.arc(39, 1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f7a8e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(2, -8, 8, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = '#bfe8ff';
    ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${state.canWater}`, 7, 10);
  } else if (state.tool === 'hoe') {
    ctx.rotate(posing ? 0.5 : 0.25);
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(16, -20);
    ctx.stroke();
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath();
    ctx.moveTo(16, -20);
    ctx.lineTo(26, -14);
    ctx.lineTo(18, -10);
    ctx.closePath();
    ctx.fill();
  } else if (state.tool === 'seed') {
    ctx.fillStyle = '#a9743a';
    roundRect(ctx, -4, -2, 20, 16, 4);
    ctx.fill();
    ctx.fillStyle = CROP_BY_ID[state.cropChoice].fruit;
    ctx.beginPath();
    ctx.arc(6, 6, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.tool === 'basket') {
    ctx.fillStyle = '#b98545';
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(20, -2);
    ctx.lineTo(16, 14);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.lineTo(18, 4);
    ctx.moveTo(-5, 9);
    ctx.lineTo(17, 9);
    ctx.stroke();
    ctx.fillStyle = '#57b83e';
    ctx.beginPath();
    ctx.arc(2, -4, 5, 0, Math.PI * 2);
    ctx.arc(11, -4, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.tool === 'scythe') {
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(10, -16);
    ctx.stroke();
    ctx.strokeStyle = '#c7d0d6';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(16, -14, 11, -0.4, 1.5);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function drawWell(ctx, state) {
  const { x, y, w, h } = WELL;
  ctx.save();
  ctx.fillStyle = '#9aa5ad';
  roundRect(ctx, x, y + 26, w, h - 26, 6);
  ctx.fill();
  ctx.fillStyle = '#6f7a82';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 4, y + 36 + i * 14, w - 8, 3);
  ctx.fillStyle = '#57b6e8';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 30, w / 2 - 6, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(x + 4, y, 6, 30);
  ctx.fillRect(x + w - 10, y, 6, 30);
  ctx.fillStyle = '#b3542e';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 4);
  ctx.lineTo(x + w / 2, y - 14);
  ctx.lineTo(x + w + 4, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6df';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WELL', x + w / 2, y + h - 6);
  if (state.canWater <= 1) {
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.9)';
    ctx.lineWidth = 3;
    roundRect(ctx, x - 4, y - 18, w + 8, h + 22, 10);
    ctx.stroke();
  }
  ctx.restore();
}

function weatherIcon(ctx, name, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  if (name === 'Sunny' || name === 'Golden') {
    ctx.fillStyle = name === 'Golden' ? '#ffb300' : '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f0a832';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * size * 0.55, Math.sin(a) * size * 0.55);
      ctx.lineTo(Math.cos(a) * size * 0.78, Math.sin(a) * size * 0.78);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = name === 'Rain' ? '#8fa8b8' : '#e8eef2';
    ctx.beginPath();
    ctx.arc(-size * 0.22, 2, size * 0.34, 0, Math.PI * 2);
    ctx.arc(size * 0.16, -3, size * 0.42, 0, Math.PI * 2);
    ctx.arc(size * 0.42, 3, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
    if (name === 'Rain') {
      ctx.strokeStyle = '#57b6e8';
      ctx.lineWidth = 2.5;
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(dx, size * 0.35);
        ctx.lineTo(dx - 3, size * 0.62);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawTopBar(ctx, state, season) {
  ctx.fillStyle = '#17453e';
  ctx.fillRect(0, 0, VIEW.width, 58);
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('SPROUTBOUND SEASONS', 20, 37);
  // Coins.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(330, 29, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98a12';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.fillText(`${state.coins}`, 348, 36);
  // Day and season.
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillText(`${season.name} · Day ${state.dayInSeason} of ${TUNING.daysPerSeason}`, 430, 36);
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillStyle = '#bfe8d8';
  ctx.fillText(`Year ${state.year} · Rank: ${rankFor(state.stats.earned).name}`, 430, 52);
  // Weather.
  weatherIcon(ctx, state.weather, 700, 27, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText(state.weather, 722, 33);
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillStyle = '#bfe8d8';
  ctx.fillText(`tomorrow: ${state.tomorrow}`, 722, 50);
  // Energy.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('Energy', 872, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 872, 30, 130, 12, 6);
  ctx.fill();
  ctx.fillStyle = state.energy > 6 ? '#8ee06a' : '#e86a4a';
  roundRect(ctx, 872, 30, 130 * Math.max(0, Math.min(1, state.energy / TUNING.energyPerDay)), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText(`${state.energy}/${TUNING.energyPerDay}`, 1010, 41);
  // End Day button.
  const button = { id: 'endDay', x: 1072, y: 10, w: 128, h: 38 };
  ctx.fillStyle = ORANGE;
  roundRect(ctx, button.x, button.y, button.w, button.h, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('End Day (N)', button.x + button.w / 2, button.y + 25);
  state.buttons.push(button);
  ctx.textAlign = 'left';
}

function drawCalendar(ctx, state, season) {
  panel(ctx, CALENDAR_PANEL, `Season Calendar — ${season.name}`);
  const box = CALENDAR_PANEL;
  ctx.fillStyle = INK;
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText(`Day ${state.dayInSeason} of ${TUNING.daysPerSeason} · Year ${state.year}`, box.x + 14, box.y + 52);
  // The 14-day season grid.
  const cellW = 52;
  const cellH = 34;
  const gridX = box.x + 14;
  const gridY = box.y + 62;
  for (let day = 1; day <= TUNING.daysPerSeason; day += 1) {
    const col = (day - 1) % 7;
    const row = Math.floor((day - 1) / 7);
    const cx = gridX + col * (cellW + 3);
    const cy = gridY + row * (cellH + 4);
    const isToday = day === state.dayInSeason;
    ctx.fillStyle = isToday ? ORANGE : day < state.dayInSeason ? '#d8c9a3' : '#ffffff';
    roundRect(ctx, cx, cy, cellW, cellH, 6);
    ctx.fill();
    ctx.strokeStyle = isToday ? '#8a4a10' : PANEL_EDGE;
    ctx.lineWidth = isToday ? 2.5 : 1.2;
    ctx.stroke();
    ctx.fillStyle = isToday ? '#ffffff' : INK;
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${day}`, cx + cellW / 2, cy + 22);
    if (day < state.dayInSeason) {
      ctx.font = '11px Verdana, sans-serif';
      ctx.fillText('✓', cx + cellW - 10, cy + 13);
    }
  }
  ctx.textAlign = 'left';
  // Season progress.
  const progressY = gridY + 2 * (cellH + 4) + 6;
  ctx.fillStyle = '#e3d5b3';
  roundRect(ctx, box.x + 14, progressY, box.w - 28, 10, 5);
  ctx.fill();
  ctx.fillStyle = TEAL;
  roundRect(ctx, box.x + 14, progressY, ((box.w - 28) * state.dayInSeason) / TUNING.daysPerSeason, 10, 5);
  ctx.fill();
  // Bonus crop and forecast.
  const bonus = CROP_BY_ID[season.bonusCrop];
  ctx.fillStyle = INK;
  ctx.font = 'bold 13.5px Verdana, sans-serif';
  ctx.fillText(`In demand: ${bonus.name} (+30% price)`, box.x + 14, progressY + 26);
  ctx.font = '12.5px Verdana, sans-serif';
  ctx.fillText(`Today ${state.weather} · Tomorrow ${state.tomorrow} · Next: ${SEASONS[(state.seasonIndex + 1) % 4].name}`, box.x + 14, progressY + 44);
  weatherIcon(ctx, state.weather, box.x + box.w - 96, progressY + 24, 20);
  weatherIcon(ctx, state.tomorrow, box.x + box.w - 44, progressY + 24, 20);
  // First live quest.
  const quest = state.quests[0];
  if (quest) {
    ctx.fillStyle = '#7a5227';
    ctx.font = 'bold 12.5px Verdana, sans-serif';
    ctx.fillText(`Quest: ${quest.text} (${quest.progress}/${quest.target}) · +${quest.reward}c`, box.x + 14, box.y + box.h - 12);
  }
}

function drawInventory(ctx, state, season) {
  panel(ctx, INVENTORY_PANEL, 'Seed & Harvest Inventory');
  const box = INVENTORY_PANEL;
  const colW = (box.w - 36) / 2;
  ctx.fillStyle = TEAL;
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('SEEDS (click row to plant)', box.x + 14, box.y + 50);
  ctx.fillText('HARVEST (click Sell)', box.x + 24 + colW, box.y + 50);
  CROPS.forEach((crop, i) => {
    const rowY = box.y + 70 + i * 21;
    // Seed side.
    const seedBox = { id: `seedRow:${crop.id}`, x: box.x + 12, y: rowY - 14, w: colW, h: 20 };
    if (state.cropChoice === crop.id) {
      ctx.fillStyle = '#ffe9a3';
      roundRect(ctx, seedBox.x, seedBox.y, seedBox.w, seedBox.h, 5);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(box.x + 22, rowY - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '12.5px Verdana, sans-serif';
    ctx.fillText(`${shortName(crop)} ×${state.seeds[crop.id]}`, box.x + 33, rowY);
    const buyButton = { id: `buy:${crop.id}`, x: box.x + 12 + colW - 52, y: rowY - 14, w: 50, h: 19 };
    ctx.fillStyle = state.coins >= crop.seedCost ? '#57b83e' : '#b8a888';
    roundRect(ctx, buyButton.x, buyButton.y, buyButton.w, buyButton.h, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Buy ${crop.seedCost}c`, buyButton.x + buyButton.w / 2, buyButton.y + 14);
    state.buttons.push(seedBox, buyButton);
    // Harvest side.
    const hx = box.x + 24 + colW;
    ctx.textAlign = 'left';
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(hx + 8, rowY - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '12.5px Verdana, sans-serif';
    ctx.fillText(`${shortName(crop)} ×${state.harvest[crop.id]}`, hx + 19, rowY);
    const value = sellValue(crop.id, state.prices, season);
    const sellButton = { id: `sell:${crop.id}`, x: hx + colW - 64, y: rowY - 14, w: 62, h: 19 };
    ctx.fillStyle = state.harvest[crop.id] > 0 ? ORANGE : '#b8a888';
    roundRect(ctx, sellButton.x, sellButton.y, sellButton.w, sellButton.h, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Sell ${value}c`, sellButton.x + sellButton.w / 2, sellButton.y + 14);
    state.buttons.push(sellButton);
    ctx.textAlign = 'left';
  });
}

function drawMarket(ctx, state, season) {
  panel(ctx, MARKET_PANEL, 'Market Today');
  const box = MARKET_PANEL;
  CROPS.forEach((crop, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = box.x + 14 + col * 132;
    const y = box.y + 48 + row * 18;
    const price = state.prices[crop.id];
    const arrow = price >= 1.15 ? '▲' : price <= 0.85 ? '▼' : '•';
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 5, y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '12px Verdana, sans-serif';
    ctx.fillText(`${shortName(crop)} ${sellValue(crop.id, state.prices, season)}c ${arrow}`, x + 14, y);
  });
}

function drawHotbar(ctx, state) {
  TOOLS.forEach((tool, i) => {
    const x = HOTBAR.x + i * (HOTBAR.slotW + HOTBAR.gap);
    const y = HOTBAR.y;
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a3' : PANEL;
    roundRect(ctx, x, y, HOTBAR.slotW, HOTBAR.slotH, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? ORANGE : PANEL_EDGE;
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.stroke();
    state.buttons.push({ id: `tool:${i}`, x, y, w: HOTBAR.slotW, h: HOTBAR.slotH });
    ctx.fillStyle = '#7a5227';
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText(`${i + 1}`, x + 8, y + 17);
    ctx.save();
    ctx.translate(x + HOTBAR.slotW / 2, y + 34);
    if (tool.id === 'hoe') {
      ctx.strokeStyle = '#8a5a2e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-8, 12);
      ctx.lineTo(8, -12);
      ctx.stroke();
      ctx.fillStyle = '#9aa5ad';
      ctx.beginPath();
      ctx.moveTo(8, -12);
      ctx.lineTo(18, -6);
      ctx.lineTo(9, -3);
      ctx.closePath();
      ctx.fill();
    } else if (tool.id === 'seed') {
      ctx.fillStyle = '#a9743a';
      roundRect(ctx, -12, -8, 24, 20, 4);
      ctx.fill();
      ctx.fillStyle = CROP_BY_ID[state.cropChoice].fruit;
      ctx.beginPath();
      ctx.arc(0, 2, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool.id === 'can') {
      ctx.fillStyle = '#2a9db8';
      roundRect(ctx, -14, -8, 26, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#1f7a8e';
      ctx.fillRect(10, -4, 13, 5);
      ctx.beginPath();
      ctx.arc(23, -1, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f7a8e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-4, -12, 8, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
    } else if (tool.id === 'basket') {
      ctx.fillStyle = '#b98545';
      ctx.beginPath();
      ctx.moveTo(-15, -6);
      ctx.lineTo(15, -6);
      ctx.lineTo(11, 12);
      ctx.lineTo(-11, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#57b83e';
      ctx.beginPath();
      ctx.arc(-4, -8, 5, 0, Math.PI * 2);
      ctx.arc(5, -8, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool.id === 'scythe') {
      ctx.strokeStyle = '#8a5a2e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(2, -12);
      ctx.stroke();
      ctx.strokeStyle = '#c7d0d6';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(10, -10, 11, -0.4, 1.5);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = 'bold 12.5px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.name, x + HOTBAR.slotW / 2, y + 62);
    ctx.font = '10.5px Verdana, sans-serif';
    ctx.fillStyle = '#7a5227';
    const sub = tool.id === 'can' ? `water ${state.canWater}/${TUNING.canCapacity}` : tool.id === 'seed' ? shortName(CROP_BY_ID[state.cropChoice]) : tool.hint;
    ctx.fillText(sub, x + HOTBAR.slotW / 2, y + 77);
    ctx.textAlign = 'left';
  });
  // Help text beside the hotbar.
  ctx.fillStyle = '#ffffff';
  ctx.font = '12.5px Verdana, sans-serif';
  const helpX = HOTBAR.x + 5 * (HOTBAR.slotW + HOTBAR.gap) + 8;
  ctx.fillText('WASD / arrows: walk · Click a bed: use tool', helpX, HOTBAR.y + 24);
  ctx.fillText('E: use tool here · Q: next seed · N: end day', helpX, HOTBAR.y + 44);
  ctx.fillText('Click the well: refill can · M: sound', helpX, HOTBAR.y + 64);
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    if (particle.kind === 'drop') ctx.fillStyle = `rgba(87, 182, 232, ${alpha})`;
    else if (particle.kind === 'soil') ctx.fillStyle = `rgba(122, 82, 39, ${alpha})`;
    else if (particle.kind === 'leaf') ctx.fillStyle = `rgba(87, 184, 62, ${alpha})`;
    else ctx.fillStyle = `rgba(255, 226, 122, ${alpha})`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const item of state.floaters) {
    const alpha = Math.min(1, item.life / 0.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(58, 42, 24, 0.8)';
    ctx.strokeText(item.text, item.x, item.y);
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, item.y);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}

function drawAmbience(ctx, state) {
  ctx.strokeStyle = 'rgba(87, 182, 232, 0.55)';
  ctx.lineWidth = 2;
  for (const drop of state.rainDrops) {
    ctx.beginPath();
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 4, drop.y + 14);
    ctx.stroke();
  }
  for (const leaf of state.leaves) {
    ctx.fillStyle = state.seasonIndex === 3 ? '#ffffff' : '#e8862a';
    ctx.beginPath();
    ctx.ellipse(leaf.x, leaf.y, state.seasonIndex === 3 ? 3 : 5, state.seasonIndex === 3 ? 3 : 3, leaf.sway, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(23, 69, 62, 0.55)';
  ctx.fillRect(0, 58, 840, VIEW.height - 58);
  const box = { x: 130, y: 150, w: 580, h: 360 };
  panel(ctx, box, 'Welcome, gardener');
  ctx.fillStyle = TEAL;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sproutbound Seasons', box.x + box.w / 2, box.y + 92);
  ctx.fillStyle = INK;
  ctx.font = '16px Verdana, sans-serif';
  const lines = [
    'Hoe the beds, plant seed, and keep every crop watered.',
    'Each night grows what you tended — and dries what you forgot.',
    'Seasons turn every 14 days: plant for the season that is coming,',
    'sell when the market smiles, and climb from Sprout to Seasonkeeper.',
    '',
    'Walk with WASD, click a bed to use your tool,',
    'click the well to refill the watering can, N ends the day.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, box.x + box.w / 2, box.y + 132 + i * 24));
  const button = { id: 'start', x: box.x + box.w / 2 - 110, y: box.y + box.h - 66, w: 220, h: 46 };
  ctx.fillStyle = ORANGE;
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.fillText('Start Gardening', button.x + button.w / 2, button.y + 30);
  state.buttons.push(button);
  ctx.textAlign = 'left';
}

function drawSummary(ctx, state) {
  const summary = state.summary;
  if (!summary) return;
  ctx.fillStyle = 'rgba(23, 42, 69, 0.45)';
  ctx.fillRect(0, 58, 840, VIEW.height - 58);
  const box = { x: 150, y: 165, w: 540, h: 320 };
  panel(ctx, box, `${summary.seasonName} · Day ${summary.dayInSeason} complete`);
  ctx.fillStyle = INK;
  ctx.font = '16px Verdana, sans-serif';
  let y = box.y + 76;
  const line = (text, bold = false) => {
    ctx.font = bold ? 'bold 16px Verdana, sans-serif' : '16px Verdana, sans-serif';
    ctx.fillText(text, box.x + 26, y);
    y += 27;
  };
  if (summary.matured.length > 0) line(`Ripened overnight: ${summary.matured.join(', ')}`, true);
  else line('Nothing ripened overnight — keep beds watered.');
  if (summary.withered.length > 0) line(`Withered from thirst: ${summary.withered.join(', ')}`);
  line(`Ripe and waiting for the basket: ${summary.ripe}`);
  line(`In storage: ${summary.storageCount} harvests worth ~${summary.storageValue} coins`);
  line(`Lifetime earnings: ${summary.earned} coins · Rank: ${summary.rank}`);
  line(`Tomorrow's sky: ${summary.tomorrow}`);
  if (summary.seasonEnded) {
    line(`${summary.seasonName} ends tonight. ${summary.nextSeason} begins at dawn!`, true);
    line('Check the calendar: plant for the new season.');
  } else {
    line('Water carries over — thirsty beds stay thirsty.');
  }
  const button = { id: 'nextDay', x: box.x + box.w / 2 - 110, y: box.y + box.h - 66, w: 220, h: 46 };
  ctx.fillStyle = ORANGE;
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Begin Next Day', button.x + button.w / 2, button.y + 30);
  state.buttons.push(button);
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function draw(state) {
    const season = SEASONS[state.seasonIndex];
    state.buttons = [];
    // Ground.
    ctx.fillStyle = season.grass;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = season.grassDark;
    for (let i = 0; i < 90; i += 1) {
      const gx = (i * 137) % 840;
      const gy = 66 + ((i * 89) % 530);
      ctx.fillRect(gx, gy, 14, 3);
    }
    // Path under the beds and the fence along the top.
    ctx.fillStyle = '#d9c08a';
    roundRect(ctx, BEDS.x - 14, BEDS.y - 14, 752, 461, 14);
    ctx.fill();
    ctx.fillStyle = '#8a5a2e';
    for (let x = 18; x < 830; x += 46) ctx.fillRect(x, 64, 8, 22);
    ctx.fillRect(14, 70, 822, 5);
    // Beds, well, gardener.
    for (const plot of state.plots) drawPlot(ctx, plot, state);
    drawWell(ctx, state);
    state.buttons.push({ id: 'well', x: WELL.x - 4, y: WELL.y - 18, w: WELL.w + 8, h: WELL.h + 22 });
    // Hover ring and tooltip.
    const hover = state.hoverPlot >= 0 ? state.hoverPlot : state.nearPlot;
    if (hover >= 0 && state.phase === PHASE_PLAY) {
      const rect = plotRect(state.plots[hover]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x - 5, rect.y - 5, rect.w + 10, rect.h + 10, 9);
      ctx.stroke();
      const plot = state.plots[hover];
      const text = `${describePlot(plot)} · moisture ${Math.round(plot.moisture)}%`;
      ctx.font = 'bold 13px Verdana, sans-serif';
      const width = ctx.measureText(text).width + 18;
      const tx = Math.min(830 - width, Math.max(8, rect.x + rect.w / 2 - width / 2));
      const ty = rect.y < 140 ? rect.y + rect.h + 8 : rect.y - 34;
      ctx.fillStyle = 'rgba(58, 42, 24, 0.92)';
      roundRect(ctx, tx, ty, width, 24, 7);
      ctx.fill();
      ctx.fillStyle = '#fff6df';
      ctx.textAlign = 'center';
      ctx.fillText(text, tx + width / 2, ty + 16);
      ctx.textAlign = 'left';
    }
    drawGardener(ctx, state);
    drawParticles(ctx, state);
    drawAmbience(ctx, state);
    ctx.fillStyle = season.tint;
    ctx.fillRect(0, 58, 840, VIEW.height - 58);
    // Sidebar and bars.
    drawTopBar(ctx, state, season);
    drawCalendar(ctx, state, season);
    drawInventory(ctx, state, season);
    drawMarket(ctx, state, season);
    drawHotbar(ctx, state);
    // Message pill.
    if (state.messageTimer > 0 && state.phase === PHASE_PLAY) {
      ctx.font = 'bold 15px Verdana, sans-serif';
      const width = ctx.measureText(state.message).width + 30;
      const mx = 420 - width / 2;
      ctx.fillStyle = 'rgba(58, 42, 24, 0.9)';
      roundRect(ctx, mx, 566, width, 30, 15);
      ctx.fill();
      ctx.fillStyle = '#fff6df';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, 420, 586);
      ctx.textAlign = 'left';
    }
    if (state.phase === PHASE_TITLE) drawTitle(ctx, state);
    if (state.phase === PHASE_SUMMARY) drawSummary(ctx, state);
  }

  return { draw };
}
