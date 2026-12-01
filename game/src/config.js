// Sproutbound Seasons — every number that tunes the garden lives here:
// the crops and their schedules, the four seasons, the weather table,
// the plot grid, and the layout rectangles the renderer and the mouse
// share. Change a value here and the whole game follows.

export const VIEW = { width: 1280, height: 720 };

export const GRID = { cols: 6, rows: 4 };
export const PLOT_COUNT = GRID.cols * GRID.rows;

/** The garden beds: where the plot grid sits on screen. */
export const BEDS = { x: 30, y: 92, plotW: 114, plotH: 100, gapX: 8, gapY: 11 };

/** The well stands beside the beds' lower rows; click it to refill. */
export const WELL = { x: 768, y: 442, w: 62, h: 76 };

export const SIDEBAR = { x: 846, w: 410 };
export const CALENDAR_PANEL = { x: 846, y: 72, w: 410, h: 222 };
export const INVENTORY_PANEL = { x: 846, y: 304, w: 410, h: 196 };
export const MARKET_PANEL = { x: 846, y: 510, w: 410, h: 74 };

export const HOTBAR = { x: 30, y: 604, slotW: 128, slotH: 84, gap: 12 };

export const TUNING = {
  startCoins: 60,
  energyPerDay: 26,
  canCapacity: 6,
  waterAmount: 48,
  hoeCost: 2,
  plantCost: 1,
  waterCost: 1,
  harvestCost: 1,
  clearCost: 1,
  fertilityLoss: 18,
  fallowRegain: 9,
  dryDaysToWither: 2,
  gardenerSpeed: 230,
  daysPerSeason: 14,
};

/**
 * The six crops. `days` is the watered time from seed to harvest,
 * `thirst` the soil moisture a growing day needs, `seasons` the seasons
 * where the crop grows at full speed and sells at a premium. Moonberry
 * regrows: after a harvest the bush stays and fruits again.
 */
export const CROPS = [
  { id: 'sunleaf', name: 'Sunleaf Lettuce', days: 2, seedCost: 4, sellPrice: 11, thirst: 25, seasons: ['Spring', 'Summer'], regrow: false, leaf: '#57b83e', fruit: '#a5dd6a', note: 'Fast spring greens' },
  { id: 'ember', name: 'Ember Carrot', days: 3, seedCost: 6, sellPrice: 17, thirst: 30, seasons: ['Spring', 'Autumn'], regrow: false, leaf: '#3f9e4d', fruit: '#f07f1f', note: 'Sweet roots, steady pay' },
  { id: 'moonberry', name: 'Moonberry', days: 4, seedCost: 10, sellPrice: 26, thirst: 38, seasons: ['Summer'], regrow: true, leaf: '#2e7d5b', fruit: '#4a6fd4', note: 'Bush fruits again and again' },
  { id: 'goldmelon', name: 'Gold Melon', days: 6, seedCost: 16, sellPrice: 48, thirst: 42, seasons: ['Summer'], regrow: false, leaf: '#4da34a', fruit: '#f2b01e', note: 'Slow, thirsty, rich' },
  { id: 'frostkale', name: 'Frost Kale', days: 4, seedCost: 8, sellPrice: 23, thirst: 28, seasons: ['Autumn', 'Winter'], regrow: false, leaf: '#3a8f7a', fruit: '#7fd1b9', note: 'Loves the cold months' },
  { id: 'starpumpkin', name: 'Star Pumpkin', days: 7, seedCost: 20, sellPrice: 64, thirst: 40, seasons: ['Autumn'], regrow: false, leaf: '#5a9440', fruit: '#e8641b', note: 'The autumn prize crop' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((crop) => [crop.id, crop]));

/** Growth stages a plant passes through; the last one can be harvested. */
export const STAGES = ['seed', 'sprout', 'young', 'mature'];

/** The four seasons, each with its own light, grass and bonus crop. */
export const SEASONS = [
  { name: 'Spring', grass: '#79c94f', grassDark: '#64b53f', tint: 'rgba(255, 246, 180, 0.10)', bonusCrop: 'sunleaf', sky: '#aee3f5' },
  { name: 'Summer', grass: '#57b544', grassDark: '#479c38', tint: 'rgba(255, 220, 120, 0.12)', bonusCrop: 'moonberry', sky: '#8fd8f7' },
  { name: 'Autumn', grass: '#a9a04b', grassDark: '#8f8739', tint: 'rgba(240, 160, 60, 0.13)', bonusCrop: 'starpumpkin', sky: '#f5cf9e' },
  { name: 'Winter', grass: '#c9dde2', grassDark: '#aecbd2', tint: 'rgba(200, 225, 255, 0.14)', bonusCrop: 'frostkale', sky: '#d7e9f2' },
];

/** Weather: how much moisture a night adds or takes, and growth speed. */
export const WEATHERS = {
  Sunny: { moisture: -34, growth: 1.08, icon: 'sun' },
  Cloudy: { moisture: -20, growth: 1.0, icon: 'cloud' },
  Rain: { moisture: 46, growth: 1.12, icon: 'rain' },
  Golden: { moisture: -26, growth: 1.4, icon: 'golden' },
};

export const WEATHER_NAMES = Object.keys(WEATHERS);

/** The five tools on the hotbar, in slot order. Keys 1-5 pick them. */
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', hint: 'Till wild soil' },
  { id: 'seed', name: 'Seeds', hint: 'Plant the chosen seed' },
  { id: 'can', name: 'Watering Can', hint: 'Water a bed' },
  { id: 'basket', name: 'Basket', hint: 'Harvest ripe crops' },
  { id: 'scythe', name: 'Scythe', hint: 'Clear a bed' },
];

/** Garden ranks earned by lifetime coins from selling harvests. */
export const RANKS = [
  { name: 'Sprout', at: 0 },
  { name: 'Gardener', at: 150 },
  { name: 'Harvester', at: 450 },
  { name: 'Seasonkeeper', at: 1000 },
];
