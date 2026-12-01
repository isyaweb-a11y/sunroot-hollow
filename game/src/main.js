// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and the year's end.
//
// ?seed=N fixes the garden's weeds and golden sprouts. ?shot=start|play|
// harvest|end (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, TOOLS, WELL } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_DENIED, EVENT_GOLDEN, EVENT_HARVEST, EVENT_PLANT, EVENT_SEASON, EVENT_WATER, EVENT_WEED, EVENT_YEAR } from './world.js';
import { ACTION_BUY, ACTION_CONFIRM, ACTION_CYCLE_CROP, ACTION_CYCLE_CROP_BACK, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best year then lasts this visit only.
  }
}

/** For play-tests and screenshots: the live state, read-only from outside. */
window.__sunroot = { world, seed };

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Till the soil, sow the seeds, keep them watered.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    announce(`The year is done. You earned ${world.state.earned} coins. Best ${best}.`);
  }

  function react(events) {
    if (events & EVENT_PLANT) sound.plant();
    if (events & EVENT_WATER) sound.water();
    if (events & EVENT_HARVEST) { sound.harvest(); sound.coin(); }
    if (events & EVENT_WEED) sound.plant();
    if (events & EVENT_GOLDEN) announce('A golden sprout! Worth double.');
    if (events & EVENT_SEASON) { sound.season(); announce(`${world.seasonName()} has come.`); }
    if (events & EVENT_DENIED) sound.denied();
    if (events & EVENT_YEAR) endYear();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) { const muted = sound.toggleMute(); announce(muted ? 'Muted.' : 'Sound on.'); }
    const toolKey = input.takeToolKey();
    if (toolKey !== null) world.setTool(TOOLS[toolKey]);
    if (actions & ACTION_CYCLE_CROP) world.cycleCrop(1);
    if (actions & ACTION_CYCLE_CROP_BACK) world.cycleCrop(-1);
    if (actions & ACTION_BUY) {
      if (world.buySeed()) sound.coin();
      else sound.denied();
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY) {
      // Space uses the tool on the plot under the gardener's feet.
      const plot = world.plotAtPoint(world.state.gardener.x, world.state.gardener.y);
      if (plot) react(world.applyTool(plot));
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click || screen !== SCREEN_PLAY) return;
    sound.unlock();
    // The well refills the can when it is the thing clicked.
    const dx = click.x - WELL.x; const dy = click.y - WELL.y;
    if (dx * dx + dy * dy < (WELL.r + 18) * (WELL.r + 18)) {
      if (world.refill()) sound.water();
      else sound.denied();
      return;
    }
    const plot = world.plotAtPoint(click.x, click.y);
    if (!plot) return;
    // Clicking a plot uses the tool on it at once — the gardener's hands
    // are quicker than her feet, and the game answers every click.
    const events = world.applyTool(plot);
    react(events);
    if (events & EVENT_PLANT) announce(`Planted ${world.state.selectedCrop}.`);
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen's backdrop: a garden quietly growing on its own.
      world.step(STEP, null, false);
      return;
    }
    const dir = input.direction();
    const events = world.step(STEP, dir, false);
    if (events & EVENT_DAY) {
      const s = world.state;
      announce(`${world.seasonName()}, day ${s.day} of 7.`);
    }
    react(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    time += Math.min((now - last) / 1000, MAX_FRAME);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, time);
  }

  // Leaving the tab pauses a running game rather than letting crops dry unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunroot Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
