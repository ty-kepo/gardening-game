// Coins, seeds and the market board: daily price walks, buying seed,
// selling harvests, and the rolling quests that give each week a goal.
// The choice the game asks — plant fast and cheap, or slow and rich,
// for the season that is coming — is priced here.

import { CROPS, CROP_BY_ID, RANKS } from './config.js';

/** Today's price multiplier per crop, a seeded walk around 1. */
export function createPrices(rng) {
  const prices = {};
  for (const crop of CROPS) prices[crop.id] = 0.85 + rng.next() * 0.4;
  return prices;
}

/** Walk every price a little; the season's bonus crop rides higher. */
export function walkPrices(prices, season, rng) {
  for (const crop of CROPS) {
    let next = prices[crop.id] + rng.range(-0.16, 0.16);
    if (crop.id === season.bonusCrop) next += 0.06;
    if (crop.seasons.includes(season.name)) next += 0.03;
    prices[crop.id] = Math.max(0.6, Math.min(1.75, next));
  }
  return prices;
}

/** What one harvested unit sells for today. */
export function sellValue(cropId, prices, season) {
  const crop = CROP_BY_ID[cropId];
  let value = crop.sellPrice * prices[cropId];
  if (crop.id === season.bonusCrop) value *= 1.3;
  return Math.max(1, Math.round(value));
}

/** The garden rank a lifetime earnings total has earned. */
export function rankFor(lifetimeEarned) {
  let current = RANKS[0];
  for (const rank of RANKS) if (lifetimeEarned >= rank.at) current = rank;
  return current;
}

/** Quest templates; the world rolls three live ones at a time. */
export const QUEST_TEMPLATES = [
  { kind: 'harvest', text: (q) => `Harvest ${q.target} ${CROP_BY_ID[q.cropId].name}`, reward: (q) => 14 + q.target * 4 },
  { kind: 'sell', text: (q) => `Earn ${q.target} coins selling`, reward: (q) => Math.round(q.target * 0.3) },
  { kind: 'water', text: (q) => `Water ${q.target} beds`, reward: (q) => 10 + q.target * 2 },
  { kind: 'plant', text: (q) => `Plant ${q.target} seeds`, reward: (q) => 10 + q.target * 2 },
];

/** Roll one quest suited to the season: its crops get asked for. */
export function rollQuest(season, rng) {
  const template = QUEST_TEMPLATES[rng.int(0, QUEST_TEMPLATES.length - 1)];
  const seasonal = CROPS.filter((crop) => crop.seasons.includes(season.name));
  const crop = seasonal.length > 0 && rng.chance(0.75) ? rng.pick(seasonal) : rng.pick(CROPS);
  const target = template.kind === 'sell' ? rng.pick([60, 90, 120, 160]) : rng.int(3, 7);
  const quest = { kind: template.kind, cropId: crop.id, target, progress: 0, done: false };
  quest.text = template.text(quest);
  quest.reward = template.reward(quest);
  return quest;
}

/** Feed an event into the live quests; returns quests just completed. */
export function advanceQuests(quests, kind, cropId, amount) {
  const completed = [];
  for (const quest of quests) {
    if (quest.done || quest.kind !== kind) continue;
    if (kind === 'harvest' && quest.cropId !== cropId) continue;
    quest.progress = Math.min(quest.target, quest.progress + amount);
    if (quest.progress >= quest.target) {
      quest.done = true;
      completed.push(quest);
    }
  }
  return completed;
}
