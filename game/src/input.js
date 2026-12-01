// Keyboard and pointer input. Held keys give a steering direction; one-shot
// presses (start, pause, tool and seed choices) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and
// never counted twice. Pointer clicks give a garden point in playfield
// coordinates, so the loop can apply the tool there or walk the gardener to it.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BUY = 4;
export const ACTION_CYCLE_CROP = 8;
export const ACTION_CYCLE_CROP_BACK = 16;
export const ACTION_MUTE = 32;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  let left = false; let right = false; let up = false; let down = false;
  let actions = 0;
  let toolKey = null;
  let click = null;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return { x: (event.clientX - rect.left - ox) / scale, y: (event.clientY - rect.top - oy) / scale };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (event.code === 'KeyH') { if (!event.repeat) actions |= ACTION_BUY; }
    else if (event.code === 'KeyQ') { if (!event.repeat) actions |= ACTION_CYCLE_CROP; }
    else if (event.code === 'KeyE') { if (!event.repeat) actions |= ACTION_CYCLE_CROP_BACK; }
    else if (event.code === 'KeyM') { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (event.code.startsWith('Digit')) {
      const n = Number(event.code.slice(5));
      if (n >= 1 && n <= 4 && !event.repeat) toolKey = n - 1;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  window.addEventListener('blur', () => { left = false; right = false; up = false; down = false; });
  canvas.addEventListener('pointerdown', (event) => { click = toField(event); });

  return {
    direction() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    takeActions() { const taken = actions; actions = 0; return taken; },
    takeToolKey() { const taken = toolKey; toolKey = null; return taken; },
    takeClick() { const taken = click; click = null; return taken; },
  };
}
