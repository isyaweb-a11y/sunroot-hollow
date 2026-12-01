// Sunroot Hollow — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One in-game day, in real seconds; a season is 7 days, a year 28 days. */
export const DAY_SECONDS = 12;
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#aee3f5', ground: '#8fce6e', fav: 'carrot' },
  { name: 'Summer', color: '#f2b705', sky: '#ffe9a8', ground: '#a5c94f', fav: 'tomato' },
  { name: 'Autumn', color: '#e07b39', sky: '#ffd9a0', ground: '#c98f4e', fav: 'pumpkin' },
  { name: 'Winter', color: '#7fb2e5', sky: '#dfeefc', ground: '#b9c4c9', fav: 'sunflower' },
];

/** The garden: 6 columns x 5 rows of plots, drawn from this origin. */
export const GARDEN = { x: 28, y: 84, cols: 6, rows: 5, plotW: 146, plotH: 102, gapX: 10, gapY: 12 };
export const SIDEBAR = { x: 972, y: 84, w: 280, h: 560 };

/** The well the watering can refills from (centre, radius). */
export const WELL = { x: 60, y: 668, r: 26 };

export const GARDENER = { radius: 20, speed: 260 };

export const TOOLS = ['hoe', 'seeds', 'water', 'harvest'];
export const TOOL_NAMES = { hoe: 'Hoe', seeds: 'Seeds', water: 'Watering Can', harvest: 'Basket' };

/** Watering-can capacity, in pours; one pour fully soaks a plot. */
export const CAN_CAPACITY = 10;
/** How fast a watered plot dries out, moisture points per second. */
export const DRY_RATE = 5;
/** A weed appears about this often, on a random tilled empty plot. */
export const WEED_EVERY = 9;
/** A golden sprout (double sell price) appears about this often. */
export const GOLDEN_EVERY = 26;

/**
 * The four crops. grow is the moist seconds from seed to ripe; stages are
 * the visible steps (seed, sprout, growing, mature, ripe). fav is the season
 * whose name matches SEASONS[i].fav: crops grow twice as fast then, and
 * half as fast in Winter unless they are the Winter favourite.
 */
export const CROPS = {
  tomato:    { name: 'Tomato',    cost: 3, sell: 9,  grow: 18, color: '#e23b2e', leaf: '#3f9e4d', fav: 'Summer' },
  carrot:    { name: 'Carrot',    cost: 4, sell: 12, grow: 24, color: '#f07f13', leaf: '#4caf50', fav: 'Spring' },
  sunflower: { name: 'Sunflower', cost: 6, sell: 16, grow: 30, color: '#f7c948', leaf: '#3f9e4d', fav: 'Summer' },
  pumpkin:   { name: 'Pumpkin',   cost: 8, sell: 26, grow: 40, color: '#ef8f2a', leaf: '#2f7d3a', fav: 'Autumn' },
};
export const CROP_ORDER = ['tomato', 'carrot', 'sunflower', 'pumpkin'];
export const STAGES = 5;

export const START_COINS = 30;
export const START_SEEDS = { tomato: 5, carrot: 4, sunflower: 2, pumpkin: 1 };

export const PALETTE = {
  backdrop: '#2c2118',
  soilUntilled: '#7a9a52',
  soilTilled: '#6b4a2f',
  soilWet: '#4e3421',
  soilEdge: '#54371f',
  hud: '#fff8e7',
  panel: '#fff8e7',
  panelEdge: '#c9a86a',
  text: '#3a2a18',
  muted: '#8a7a5e',
  gold: '#d99a1f',
  water: '#3fa7d6',
  weed: '#2e7d32',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best year total is kept between visits (this browser only). */
export const BEST_KEY = 'sunroot-hollow.best';
