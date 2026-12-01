// The game's rules and state, with no drawing and no browser in it: the
// garden beds and their plots, the gardener and her tools, the seed and
// harvest inventories, the coins, the weeds, the golden sprouts and the
// season calendar. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react without the world knowing about
// screens or sound. Nothing here allocates after createWorld returns.
import {
  CAN_CAPACITY, CROP_ORDER, CROPS, DAY_SECONDS, DAYS_PER_SEASON, DRY_RATE,
  GARDEN, GARDENER, GOLDEN_EVERY, SEASONS, START_COINS, START_SEEDS,
  STAGES, TOOLS, WEED_EVERY, WELL,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_WEED = 8;
export const EVENT_GOLDEN = 16;
export const EVENT_DAY = 32;
export const EVENT_SEASON = 64;
export const EVENT_YEAR = 128;
export const EVENT_DENIED = 256;

function plotAt(col, row) {
  return {
    col, row,
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW, h: GARDEN.plotH,
    tilled: false, crop: null, growth: 0, moisture: 0, weed: false, golden: false,
  };
}

export function createWorld(random) {
  const plots = [];
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) plots.push(plotAt(col, row));
  }
  const state = {
    plots,
    gardener: { x: 500, y: 700, tx: 0, ty: 0, moving: false, facing: 1, tool: 'water', water: CAN_CAPACITY },
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    harvested: { tomato: 0, carrot: 0, sunflower: 0, pumpkin: 0 },
    sold: { tomato: 0, carrot: 0, sunflower: 0, pumpkin: 0 },
    selectedCrop: 'tomato',
    day: 1,
    dayTime: 0,
    season: 0,
    weedTimer: WEED_EVERY,
    goldenTimer: GOLDEN_EVERY,
    yearDone: false,
    message: '',
    messageTime: 0,
  };

  function seasonName() { return SEASONS[state.season].name; }
  function seasonFactor(crop) {
    if (SEASONS[state.season].name === 'Winter') return crop === SEASONS[3].fav ? 1 : 0.5;
    return crop === SEASONS[state.season].fav ? 2 : 1;
  }
  function stageOf(plot) {
    if (!plot.crop) return -1;
    return Math.min(STAGES - 1, Math.floor((plot.growth / CROPS[plot.crop].grow) * STAGES));
  }
  function isRipe(plot) { return plot.crop !== null && stageOf(plot) === STAGES - 1; }

  function say(text) { state.message = text; state.messageTime = 3; }

  function reset() {
    for (const plot of plots) {
      plot.tilled = false; plot.crop = null; plot.growth = 0;
      plot.moisture = 0; plot.weed = false; plot.golden = false;
    }
    state.gardener.x = 480; state.gardener.y = 360;
    state.gardener.tool = 'water'; state.gardener.water = CAN_CAPACITY;
    state.coins = START_COINS; state.earned = 0;
    state.seeds = { ...START_SEEDS };
    state.harvested = { tomato: 0, carrot: 0, sunflower: 0, pumpkin: 0 };
    state.sold = { tomato: 0, carrot: 0, sunflower: 0, pumpkin: 0 };
    state.selectedCrop = 'tomato';
    state.day = 1; state.dayTime = 0; state.season = 0;
    state.weedTimer = WEED_EVERY; state.goldenTimer = GOLDEN_EVERY;
    state.yearDone = false; state.message = ''; state.messageTime = 0;
  }

  /** The plot under a point, or null. */
  function plotAtPoint(x, y) {
    for (const plot of plots) {
      if (x >= plot.x && x <= plot.x + plot.w && y >= plot.y && y <= plot.y + plot.h) return plot;
    }
    return null;
  }

  /** Use the current tool on a plot; returns the events it caused. */
  function applyTool(plot) {
    if (!plot || state.yearDone) return EVENT_DENIED;
    const tool = state.gardener.tool;
    if (tool === 'hoe') {
      if (plot.weed) { plot.weed = false; say('Weed pulled.'); return EVENT_WEED; }
      if (plot.crop) { say('Something is growing here.'); return EVENT_DENIED; }
      if (!plot.tilled) { plot.tilled = true; return 0; }
      return EVENT_DENIED;
    }
    if (tool === 'seeds') {
      const crop = state.selectedCrop;
      if (!plot.tilled || plot.crop || plot.weed) { say('Till the soil first.'); return EVENT_DENIED; }
      if (state.seeds[crop] <= 0) { say(`No ${CROPS[crop].name} seeds left — buy more with H.`); return EVENT_DENIED; }
      state.seeds[crop] -= 1;
      plot.crop = crop; plot.growth = 0; plot.golden = false;
      return EVENT_PLANT;
    }
    if (tool === 'water') {
      if (state.gardener.water <= 0) { say('Can is empty — click the well to refill.'); return EVENT_DENIED; }
      if (!plot.tilled) { say('Till the soil first.'); return EVENT_DENIED; }
      state.gardener.water -= 1;
      plot.moisture = 100;
      return EVENT_WATER;
    }
    if (tool === 'harvest') {
      if (!isRipe(plot)) { say('Not ripe yet — wait for the last stage.'); return EVENT_DENIED; }
      const crop = plot.crop;
      const value = CROPS[crop].sell * (plot.golden ? 2 : 1);
      state.coins += value; state.earned += value;
      state.harvested[crop] += 1; state.sold[crop] += value;
      plot.crop = null; plot.growth = 0; plot.moisture = 0; plot.golden = false;
      return EVENT_HARVEST;
    }
    return EVENT_DENIED;
  }

  /** Buy one seed of the selected crop, if the coins are there. */
  function buySeed() {
    const crop = state.selectedCrop;
    const cost = CROPS[crop].cost;
    if (state.coins < cost) { say('Not enough coins — harvest something first.'); return false; }
    state.coins -= cost;
    state.seeds[crop] += 1;
    return true;
  }

  /** Refill the watering can at the well. */
  function refill() {
    const g = state.gardener;
    const dx = g.x - WELL.x; const dy = g.y - WELL.y;
    if (dx * dx + dy * dy > (WELL.r + 40) * (WELL.r + 40)) { say('Walk to the well first.'); return false; }
    g.water = CAN_CAPACITY;
    say('Can refilled.');
    return true;
  }

  function setTool(tool) { if (TOOLS.includes(tool)) state.gardener.tool = tool; }
  function cycleCrop(dir) {
    const i = CROP_ORDER.indexOf(state.selectedCrop);
    state.selectedCrop = CROP_ORDER[(i + dir + CROP_ORDER.length) % CROP_ORDER.length];
  }

  function spawnWeed() {
    const open = plots.filter((p) => p.tilled && !p.crop && !p.weed);
    if (open.length === 0) return;
    open[Math.floor(random() * open.length)].weed = true;
  }
  function spawnGolden() {
    const growing = plots.filter((p) => p.crop && !isRipe(p) && !p.golden);
    if (growing.length === 0) return;
    growing[Math.floor(random() * growing.length)].golden = true;
  }

  /**
   * One fixed step. `move` is {x, y} in -1..1 (keyboard) or a target point
   * the gardener walks toward (mouse); `act` applies the tool to the plot
   * under the gardener's feet when set.
   */
  function step(dt, move, act) {
    if (state.yearDone) return 0;
    let events = 0;
    const g = state.gardener;

    // Movement: keyboard steers, a mouse target walks there.
    let mx = 0; let my = 0;
    if (move && move.target) {
      const dx = move.target.x - g.x; const dy = move.target.y - g.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) { mx = dx / dist; my = dy / dist; }
    } else if (move) { mx = move.x || 0; my = move.y || 0; }
    if (mx !== 0 || my !== 0) {
      g.moving = true;
      if (mx !== 0) g.facing = mx > 0 ? 1 : -1;
      g.x = Math.min(950, Math.max(20, g.x + mx * GARDENER.speed * dt));
      g.y = Math.min(700, Math.max(90, g.y + my * GARDENER.speed * dt));
    } else g.moving = false;

    if (act) {
      const plot = plotAtPoint(g.x, g.y);
      if (plot) events |= applyTool(plot);
    }

    // Growth: only watered soil grows, faster in a crop's favourite season.
    for (const plot of plots) {
      if (plot.moisture > 0) plot.moisture = Math.max(0, plot.moisture - DRY_RATE * dt);
      if (plot.crop && plot.moisture > 0 && !isRipe(plot)) {
        plot.growth += dt * seasonFactor(plot.crop);
      }
    }

    // The calendar: days roll over, seasons turn, the year ends.
    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS) {
      state.dayTime -= DAY_SECONDS;
      state.day += 1;
      events |= EVENT_DAY;
      if (state.day > DAYS_PER_SEASON) {
        state.day = 1;
        state.season += 1;
        events |= EVENT_SEASON;
        if (state.season >= SEASONS.length) {
          state.season = SEASONS.length - 1;
          state.yearDone = true;
          events |= EVENT_YEAR;
        }
      }
    }

    state.weedTimer -= dt;
    if (state.weedTimer <= 0) { spawnWeed(); state.weedTimer = WEED_EVERY * (0.7 + random() * 0.6); }
    state.goldenTimer -= dt;
    if (state.goldenTimer <= 0) {
      spawnGolden();
      state.goldenTimer = GOLDEN_EVERY * (0.7 + random() * 0.6);
      events |= EVENT_GOLDEN;
    }
    if (state.messageTime > 0) state.messageTime = Math.max(0, state.messageTime - dt);
    return events;
  }

  reset();
  return {
    state, reset, step, applyTool, buySeed, refill, setTool, cycleCrop,
    plotAtPoint, stageOf, isRipe, seasonName, seasonFactor,
  };
}
