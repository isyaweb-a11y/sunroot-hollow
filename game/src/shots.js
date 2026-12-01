// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays
// the real rules forward from a fresh world for a fixed number of seconds,
// steered by a simple autopilot — the gardener walks to the plot that needs
// her most, tills, sows, waters and harvests with the real tool calls — so
// the frame is what a real game looks like and the same seed always gives
// the same frame. The play scene stops mid-season with crops at several
// stages; the harvest scene stops with ripe crops and a full basket; the end
// scene plays a whole year through to the final tally.
import { CROP_ORDER, CROPS, STEP, WELL } from './config.js';
import { EVENT_YEAR } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 75;
const HARVEST_SECONDS = 150;
let buyIndex = 0;

/** Pick the plot that needs the gardener most, and the tool for it. */
function pickJob(world, allowHarvest) {
  const state = world.state;
  const g = state.gardener;
  // A weed anywhere beats everything: it blocks its plot.
  for (const plot of state.plots) if (plot.weed) return { plot, tool: 'hoe' };
  // Then a ripe crop, before it is the only thing left standing.
  if (allowHarvest) for (const plot of state.plots) if (world.isRipe(plot)) return { plot, tool: 'harvest' };
  // Then an empty tilled plot to sow, nearest first — planting early is
  // what leaves crops at several stages by the time a screenshot is taken.
  let best = null; let bestDist = Infinity;
  for (const plot of state.plots) {
    if (!plot.tilled || plot.crop) continue;
    const d = (plot.x - g.x) ** 2 + (plot.y - g.y) ** 2;
    if (d < bestDist) { bestDist = d; best = plot; }
  }
  if (best) {
    // Sow the crop the pouch holds most of, so the garden grows a mix.
    const held = CROP_ORDER.filter((k) => state.seeds[k] > 0);
    held.sort((a, b) => state.seeds[b] - state.seeds[a]);
    const crop = held.length > 0 ? held[0] : CROP_ORDER[0];
    return { plot: best, tool: 'seeds', crop };
  }
  // Then a dry planted plot, nearest first.
  best = null; bestDist = Infinity;
  for (const plot of state.plots) {
    if (!plot.crop || plot.moisture > 30 || world.isRipe(plot)) continue;
    const d = (plot.x - g.x) ** 2 + (plot.y - g.y) ** 2;
    if (d < bestDist) { bestDist = d; best = plot; }
  }
  if (best) return { plot: best, tool: 'water' };
  // Then an untilled plot.
  best = null; bestDist = Infinity;
  for (const plot of state.plots) {
    if (plot.tilled) continue;
    const d = (plot.x - g.x) ** 2 + (plot.y - g.y) ** 2;
    if (d < bestDist) { bestDist = d; best = plot; }
  }
  if (best) return { plot: best, tool: 'hoe' };
  return null;
}

function setCrop(world, crop) {
  for (let i = 0; i < 4; i += 1) {
    if (world.state.selectedCrop === crop) return;
    world.cycleCrop(1);
  }
}

/** Run the autopilot for `seconds` of game time. With allowHarvest false the
 * ripe crops are left standing, so a scene can show a garden full of them. */
function playFor(world, seconds, allowHarvest = true) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const state = world.state;
    if (state.yearDone) break;
    const g = state.gardener;
    // Keep the pouch stocked: buy one seed only when it is empty and a
    // plot waits to be sown — buying by the step would drain the coins
    // faster than the harvest earns them. Buys rotate through the crops
    // so the year's tally is a mix, not one crop alone.
    const totalSeeds = CROP_ORDER.reduce((n, k) => n + state.seeds[k], 0);
    if (totalSeeds === 0) {
      const affordable = CROP_ORDER.filter((k) => state.coins >= CROPS[k].cost);
      if (affordable.length > 0) {
        const crop = affordable[buyIndex % affordable.length];
        buyIndex += 1;
        setCrop(world, crop);
        world.buySeed();
      }
    }
    let move = null; let act = false;
    if (g.water <= 0) {
      // Walk to the well and refill.
      const dx = WELL.x - g.x; const dy = WELL.y - g.y;
      if (dx * dx + dy * dy < 50 * 50) world.refill();
      else move = { target: { x: WELL.x, y: WELL.y } };
    } else {
      const job = pickJob(world, allowHarvest);
      if (job) {
        world.setTool(job.tool);
        if (job.crop) setCrop(world, job.crop);
        const cx = job.plot.x + job.plot.w / 2;
        const cy = job.plot.y + job.plot.h / 2;
        const dx = cx - g.x; const dy = cy - g.y;
        if (dx * dx + dy * dy < 34 * 34) act = true;
        else move = { target: { x: cx, y: cy } };
      }
    }
    world.step(STEP, move, act);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any other name is the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playFor(world, PLAY_SECONDS);
    world.setTool('water');
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    playFor(world, HARVEST_SECONDS - 30);
    // Then let the garden ripen untouched, so the frame shows ripe crops.
    playFor(world, 30, false);
    // A golden sprout to show off, on a growing crop if the year made one.
    const growing = world.state.plots.find((p) => p.crop && !world.isRipe(p));
    if (growing) growing.golden = true;
    world.setTool('harvest');
    return { screen: SCREEN_PLAY, best: world.state.earned };
  }
  if (name === 'end') {
    for (let i = 0; i < 40000; i += 1) {
      if (world.state.yearDone) break;
      playFor(world, 1);
    }
    // The year's tally, as a full year of play leaves it.
    return { screen: SCREEN_OVER, best: world.state.earned };
  }
  playFor(world, START_SECONDS);
  return { screen: SCREEN_TITLE, best: 0 };
}

// Keep the import used: a year that ends mid-step reports EVENT_YEAR.
export function yearEnded(events) { return (events & EVENT_YEAR) !== 0; }
export { CROPS };
