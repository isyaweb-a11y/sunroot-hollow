// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Every crop is drawn by hand at each of
// its five growth stages, so a screenshot shows a garden at several stages
// at once; the gardener carries the selected tool in her hand.
import { CROPS, CROP_ORDER, DAYS_PER_SEASON, FIELD, FONT, GARDEN, PALETTE, SEASONS, SIDEBAR, TOOLS, TOOL_NAMES, WELL } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) { value = next; text = prefix + next; }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const coinsLabel = cachedLabel('Coins ');
  const earnedLabel = cachedLabel('Earned ');
  const waterLabel = cachedLabel('Water ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }
  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  // ---- the garden -------------------------------------------------------
  function drawCrop(plot, cx, cy, time) {
    const crop = CROPS[plot.crop];
    const stage = Math.min(4, Math.floor((plot.growth / crop.grow) * 5));
    const sway = Math.sin(time * 2 + plot.col * 1.3 + plot.row) * 2;
    if (plot.golden) {
      context.save();
      context.globalAlpha = 0.35 + 0.15 * Math.sin(time * 4);
      context.fillStyle = '#ffd94d';
      context.beginPath(); context.arc(cx, cy - 18, 34, 0, Math.PI * 2); context.fill();
      context.restore();
    }
    context.save();
    context.translate(cx + sway, cy);
    if (stage === 0) {
      // Seeds: three little dots in the furrow.
      context.fillStyle = '#e8dcc0';
      for (let i = -1; i <= 1; i += 1) { context.beginPath(); context.arc(i * 12, 0, 4, 0, Math.PI * 2); context.fill(); }
    } else if (stage === 1) {
      // Sprout: two leaves on a short stem.
      context.strokeStyle = crop.leaf; context.lineWidth = 4;
      context.beginPath(); context.moveTo(0, 0); context.lineTo(0, -14); context.stroke();
      context.fillStyle = crop.leaf;
      context.beginPath(); context.ellipse(-8, -14, 9, 5, -0.5, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.ellipse(8, -14, 9, 5, 0.5, 0, Math.PI * 2); context.fill();
    } else if (stage === 2) {
      // Growing: a leafy bush, no fruit yet.
      context.fillStyle = crop.leaf;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        context.beginPath(); context.ellipse(Math.cos(a) * 12, -12 + Math.sin(a) * 6, 11, 6, a, 0, Math.PI * 2); context.fill();
      }
      context.beginPath(); context.arc(0, -12, 10, 0, Math.PI * 2); context.fill();
    } else if (stage === 3) {
      // Mature: bush with small unripe fruit.
      context.fillStyle = crop.leaf;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        context.beginPath(); context.ellipse(Math.cos(a) * 14, -14 + Math.sin(a) * 7, 12, 7, a, 0, Math.PI * 2); context.fill();
      }
      context.fillStyle = crop.color; context.globalAlpha = 0.55;
      context.beginPath(); context.arc(-10, -8, 6, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(11, -12, 6, 0, Math.PI * 2); context.fill();
      context.globalAlpha = 1;
    } else {
      // Ripe: the crop itself, big and unmistakable.
      context.fillStyle = crop.leaf;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        context.beginPath(); context.ellipse(Math.cos(a) * 15, -10 + Math.sin(a) * 6, 12, 7, a, 0, Math.PI * 2); context.fill();
      }
      context.fillStyle = crop.color;
      if (plot.crop === 'pumpkin') {
        context.beginPath(); context.ellipse(0, -8, 24, 19, 0, 0, Math.PI * 2); context.fill();
        context.strokeStyle = '#c96a12'; context.lineWidth = 2;
        context.beginPath(); context.ellipse(0, -8, 12, 19, 0, 0, Math.PI * 2); context.stroke();
        context.beginPath(); context.moveTo(0, -26); context.quadraticCurveTo(4, -34, 8, -32); context.stroke();
      } else if (plot.crop === 'sunflower') {
        context.strokeStyle = '#2f7d3a'; context.lineWidth = 4;
        context.beginPath(); context.moveTo(0, 0); context.lineTo(0, -26); context.stroke();
        context.fillStyle = '#f7c948';
        for (let i = 0; i < 10; i += 1) {
          const a = (i / 10) * Math.PI * 2;
          context.beginPath(); context.ellipse(Math.cos(a) * 14, -34 + Math.sin(a) * 14, 8, 4, a, 0, Math.PI * 2); context.fill();
        }
        context.fillStyle = '#7a4a21'; context.beginPath(); context.arc(0, -34, 10, 0, Math.PI * 2); context.fill();
      } else if (plot.crop === 'carrot') {
        context.fillStyle = '#4caf50';
        context.beginPath(); context.ellipse(-6, -22, 5, 12, -0.4, 0, Math.PI * 2); context.fill();
        context.beginPath(); context.ellipse(6, -22, 5, 12, 0.4, 0, Math.PI * 2); context.fill();
        context.fillStyle = crop.color;
        context.beginPath(); context.moveTo(-9, -12); context.lineTo(9, -12); context.lineTo(0, 10); context.closePath(); context.fill();
      } else {
        context.beginPath(); context.arc(-9, -10, 10, 0, Math.PI * 2); context.fill();
        context.beginPath(); context.arc(10, -12, 10, 0, Math.PI * 2); context.fill();
        context.beginPath(); context.arc(0, -2, 10, 0, Math.PI * 2); context.fill();
        context.fillStyle = '#ff8a7a';
        context.beginPath(); context.arc(-12, -14, 3, 0, Math.PI * 2); context.fill();
      }
    }
    context.restore();
  }

  function drawPlot(plot, time) {
    const cx = plot.x + plot.w / 2;
    const cy = plot.y + plot.h / 2 + 22;
    context.fillStyle = plot.tilled ? (plot.moisture > 20 ? PALETTE.soilWet : PALETTE.soilTilled) : PALETTE.soilUntilled;
    roundRect(plot.x, plot.y, plot.w, plot.h, 10);
    context.fill();
    context.strokeStyle = PALETTE.soilEdge; context.lineWidth = 2; context.stroke();
    if (plot.tilled) {
      // Furrows.
      context.strokeStyle = 'rgba(0,0,0,0.25)'; context.lineWidth = 3;
      for (let i = 1; i <= 3; i += 1) {
        const y = plot.y + (plot.h / 4) * i;
        context.beginPath(); context.moveTo(plot.x + 10, y); context.lineTo(plot.x + plot.w - 10, y); context.stroke();
      }
      // Moisture sheen.
      if (plot.moisture > 20) {
        context.fillStyle = `rgba(63,167,214,${0.10 + 0.12 * (plot.moisture / 100)})`;
        roundRect(plot.x + 4, plot.y + 4, plot.w - 8, plot.h - 8, 8); context.fill();
      }
    }
    if (plot.crop) drawCrop(plot, cx, cy, time);
    if (plot.weed) {
      context.strokeStyle = PALETTE.weed; context.lineWidth = 4;
      for (let i = -1; i <= 1; i += 1) {
        context.beginPath(); context.moveTo(cx + i * 16, cy + 8);
        context.quadraticCurveTo(cx + i * 16 - 6, cy - 14, cx + i * 16 + 4, cy - 26); context.stroke();
      }
      context.fillStyle = '#ffd94d'; context.font = `bold 13px ${FONT}`;
      context.textAlign = 'center'; context.fillText('WEED — hoe it!', cx, plot.y + 16);
    }
    if (plot.crop && plot.golden) {
      context.fillStyle = '#ffd94d'; context.font = `bold 12px ${FONT}`;
      context.textAlign = 'center'; context.fillText('★ GOLDEN ×2', cx, plot.y + 16);
    }
  }

  // ---- the gardener -----------------------------------------------------
  function drawGardener(g, time) {
    const bob = g.moving ? Math.sin(time * 10) * 2 : 0;
    const x = g.x; const y = g.y + bob;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath(); context.ellipse(x, g.y + 18, 22, 7, 0, 0, Math.PI * 2); context.fill();
    // Legs and dress.
    context.fillStyle = '#7a5a8c';
    context.beginPath(); context.moveTo(x - 12, y + 16); context.lineTo(x + 12, y + 16); context.lineTo(x + 8, y - 2); context.lineTo(x - 8, y - 2); context.closePath(); context.fill();
    // Arms and the tool in hand.
    const handX = x + 14 * g.facing; const handY = y + 2;
    context.strokeStyle = '#e8b98a'; context.lineWidth = 5;
    context.beginPath(); context.moveTo(x, y - 2); context.lineTo(handX, handY); context.stroke();
    if (g.tool === 'water') {
      // The watering can, held out in front.
      context.fillStyle = '#3fa7d6';
      roundRect(handX - 2, handY - 8, 26, 18, 5); context.fill();
      context.strokeStyle = '#2b7ea6'; context.lineWidth = 3;
      context.beginPath(); context.moveTo(handX + 24, handY - 2); context.lineTo(handX + 38, handY + 6); context.stroke();
      context.beginPath(); context.moveTo(handX - 2, handY - 6); context.quadraticCurveTo(handX - 12, handY - 10, handX - 10, handY + 2); context.stroke();
      context.fillStyle = '#8fd0ef';
      context.beginPath(); context.arc(handX + 38, handY + 8, 3, 0, Math.PI * 2); context.fill();
    } else if (g.tool === 'hoe') {
      context.strokeStyle = '#8a5a2b'; context.lineWidth = 4;
      context.beginPath(); context.moveTo(handX, handY - 22); context.lineTo(handX + 8 * g.facing, handY + 12); context.stroke();
      context.fillStyle = '#9aa0a6';
      context.beginPath(); context.moveTo(handX - 8, handY - 24); context.lineTo(handX + 8, handY - 24); context.lineTo(handX + 4, handY - 14); context.lineTo(handX - 4, handY - 14); context.closePath(); context.fill();
    } else if (g.tool === 'seeds') {
      context.fillStyle = '#c9a86a';
      context.beginPath(); context.arc(handX + 6, handY + 4, 9, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#e8dcc0';
      context.beginPath(); context.arc(handX + 3, handY + 1, 2, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(handX + 9, handY + 5, 2, 0, Math.PI * 2); context.fill();
    } else {
      // Basket.
      context.fillStyle = '#b07a3a';
      roundRect(handX - 2, handY - 2, 24, 14, 4); context.fill();
      context.strokeStyle = '#8a5a2b'; context.lineWidth = 2;
      context.beginPath(); context.moveTo(handX + 2, handY - 2); context.quadraticCurveTo(handX + 10, handY - 12, handX + 18, handY - 2); context.stroke();
    }
    // Head and straw hat.
    context.fillStyle = '#f2c89b'; context.beginPath(); context.arc(x, y - 14, 11, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#f2d16b';
    context.beginPath(); context.ellipse(x, y - 20, 20, 6, 0, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(x, y - 22, 10, Math.PI, 0); context.fill();
    context.fillStyle = '#c9a86a'; context.fillRect(x - 10, y - 24, 20, 3);
  }

  function drawWell(time) {
    const bob = Math.sin(time * 1.5) * 2;
    context.fillStyle = '#8a7a5e';
    context.beginPath(); context.arc(WELL.x, WELL.y, WELL.r, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#3fa7d6';
    context.beginPath(); context.arc(WELL.x, WELL.y, WELL.r - 6, 0, Math.PI * 2); context.fill();
    context.fillStyle = 'rgba(255,255,255,0.5)';
    context.beginPath(); context.ellipse(WELL.x - 6, WELL.y - 6 + bob, 7, 4, -0.5, 0, Math.PI * 2); context.fill();
    text('Well — click to refill', WELL.x + WELL.r + 8, WELL.y + 5, 14, PALETTE.hud, 'left');
  }

  // ---- HUD: coins, calendar, sidebar ------------------------------------
  function drawCalendar(state) {
    const x0 = 440; const y0 = 10; const cellW = 22; const cellH = 18;
    for (let s = 0; s < 4; s += 1) {
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const x = x0 + (s * DAYS_PER_SEASON + d) * cellW;
        const current = s === state.season && d === state.day - 1;
        const past = s < state.season || (s === state.season && d < state.day - 1);
        context.fillStyle = current ? '#ffd94d' : past ? SEASONS[s].color : '#e8e0cc';
        roundRect(x + 2, y0, cellW - 4, cellH, 5); context.fill();
        context.strokeStyle = current ? '#b8860b' : '#c9a86a'; context.lineWidth = current ? 2 : 1; context.stroke();
      }
    }
    const season = SEASONS[state.season];
    text(`${season.name} · Day ${state.day} of ${DAYS_PER_SEASON}`, x0, y0 + 42, 14, season.color, 'left');
    // Day progress bar.
    context.fillStyle = '#e8e0cc'; roundRect(x0, y0 + 48, 28 * cellW, 4, 2); context.fill();
    context.fillStyle = '#f2b705'; roundRect(x0, y0 + 48, 28 * cellW * (state.dayTime / 12), 4, 2); context.fill();
  }

  function drawHud(state, time) {
    context.fillStyle = 'rgba(44,33,24,0.92)';
    context.fillRect(0, 0, FIELD.width, 64);
    text('🌻 Sunroot Hollow', 20, 26, 24, '#ffd94d', 'left');
    text('a year in the garden', 20, 48, 13, '#c9b896', 'left');
    context.fillStyle = '#ffd94d';
    context.beginPath(); context.arc(292, 20, 11, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#b8860b'; context.font = `bold 13px ${FONT}`; context.textAlign = 'center';
    context.fillText('¢', 292, 25);
    text(coinsLabel(state.coins), 310, 26, 20, PALETTE.hud, 'left');
    text(`+${state.earned} earned`, 310, 48, 13, '#c9b896', 'left');
    drawCalendar(state);
    // Season favourite hint, kept short so it clears the calendar.
    text(`☀ ${SEASONS[state.season].fav} 2× in ${SEASONS[state.season].name}`, 1260, 26, 13, '#ffe9a8', 'right');
    text('Winter slows all but Sunflower', 1260, 46, 12, '#c9b896', 'right');
    void time;
  }

  function drawSidebar(state) {
    const x = SIDEBAR.x; const y = SIDEBAR.y; const w = SIDEBAR.w;
    context.fillStyle = 'rgba(255,248,231,0.96)';
    roundRect(x, y, w, SIDEBAR.h, 12); context.fill();
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 2; context.stroke();
    let cy = y + 28;
    text('Tool belt  (keys 1–4)', x + 16, cy, 16, PALETTE.text, 'left');
    cy += 14;
    TOOLS.forEach((tool, i) => {
      const ty = cy + i * 40;
      const selected = state.gardener.tool === tool;
      context.fillStyle = selected ? '#ffe9a8' : '#f3ead2';
      roundRect(x + 12, ty, w - 24, 34, 8); context.fill();
      context.strokeStyle = selected ? '#d99a1f' : '#d9c9a3'; context.lineWidth = selected ? 2 : 1; context.stroke();
      const icon = tool === 'hoe' ? '⛏' : tool === 'seeds' ? '🌱' : tool === 'water' ? '🚿' : '🧺';
      text(`${i + 1}  ${icon} ${TOOL_NAMES[tool]}`, x + 24, ty + 23, 16, PALETTE.text, 'left');
      if (tool === 'water') text(waterLabel(state.gardener.water) + '/10', x + w - 24, ty + 23, 14, PALETTE.muted, 'right');
    });
    cy += 4 * 40 + 12;
    text('Seed pouch  (Q cycles · H buys)', x + 16, cy, 16, PALETTE.text, 'left');
    cy += 12;
    CROP_ORDER.forEach((key, i) => {
      const crop = CROPS[key];
      const ty = cy + i * 30;
      const selected = state.selectedCrop === key;
      context.fillStyle = selected ? '#e8f5d8' : 'transparent';
      if (selected) { roundRect(x + 12, ty, w - 24, 26, 7); context.fill(); }
      context.fillStyle = crop.color;
      context.beginPath(); context.arc(x + 30, ty + 13, 8, 0, Math.PI * 2); context.fill();
      text(`${crop.name}  ×${state.seeds[key]}`, x + 46, ty + 19, 15, PALETTE.text, 'left');
      text(`cost ${crop.cost}¢ · sells ${crop.sell}¢`, x + w - 16, ty + 19, 13, PALETTE.muted, 'right');
    });
    cy += 4 * 30 + 12;
    text('Harvest basket', x + 16, cy, 16, PALETTE.text, 'left');
    cy += 12;
    const total = CROP_ORDER.reduce((n, k) => n + state.harvested[k], 0);
    CROP_ORDER.forEach((key, i) => {
      const crop = CROPS[key];
      const ty = cy + i * 24;
      context.fillStyle = crop.color;
      context.beginPath(); context.arc(x + 30, ty + 11, 7, 0, Math.PI * 2); context.fill();
      text(`${crop.name}  ×${state.harvested[key]}`, x + 46, ty + 16, 14, PALETTE.text, 'left');
      text(`+${state.sold[key]}¢`, x + w - 16, ty + 16, 13, PALETTE.muted, 'right');
    });
    cy += 4 * 24 + 8;
    text(`Total harvested: ${total}`, x + 16, cy, 14, PALETTE.muted, 'left');
    cy += 24;
    context.strokeStyle = '#d9c9a3'; context.lineWidth = 1;
    context.beginPath(); context.moveTo(x + 16, cy); context.lineTo(x + w - 16, cy); context.stroke();
    text('Click a plot to use the tool.', x + 16, cy + 22, 13, PALETTE.muted, 'left');
    text('Click the well to refill the can.', x + 16, cy + 40, 13, PALETTE.muted, 'left');
    text('Move: WASD / arrows · P pause · M mute', x + 16, cy + 58, 13, PALETTE.muted, 'left');
  }

  function drawPanel(title, lines, prompt, best) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(44,33,24,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 16); context.fill();
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 3; context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    if (best !== undefined) text(`Best year: ${best} coins`, FIELD.width / 2, y + height - 64, 18, PALETTE.gold, 'center');
    text(prompt, FIELD.width / 2, y + height - 34, 22, '#b8860b', 'center');
  }

  /** Paint one frame: the field, then the HUD, sidebar, or a panel. */
  function draw(state, screen, best, time) {
    const season = SEASONS[state.season];
    context.setTransform(1, 0, 0, 1, 0, 0);
    // Sky and grass, tinted by the season.
    const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, season.sky);
    sky.addColorStop(1, '#fdf6d8');
    context.fillStyle = sky;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.fillStyle = season.ground;
    context.fillRect(0, 64, FIELD.width, FIELD.height - 64);
    // Sun.
    context.fillStyle = '#ffd94d';
    context.beginPath(); context.arc(1180, 110, 26, 0, Math.PI * 2); context.fill();
    context.fillStyle = 'rgba(255,217,77,0.35)';
    context.beginPath(); context.arc(1180, 110, 38, 0, Math.PI * 2); context.fill();
    // Butterflies.
    for (let i = 0; i < 3; i += 1) {
      const bx = 200 + i * 260 + Math.sin(time * 0.7 + i * 2) * 40;
      const by = 120 + Math.cos(time * 0.9 + i) * 18;
      context.fillStyle = ['#ff8fb3', '#8fb3ff', '#ffb347'][i];
      context.beginPath(); context.ellipse(bx - 5, by, 6, 4, -0.4, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.ellipse(bx + 5, by, 6, 4, 0.4, 0, Math.PI * 2); context.fill();
    }
    for (const plot of state.plots) drawPlot(plot, time);
    drawWell(time);
    drawGardener(state.gardener, time);
    drawHud(state, time);
    drawSidebar(state);
    if (state.message && state.messageTime > 0) {
      context.fillStyle = 'rgba(44,33,24,0.9)';
      const mw = context.measureText(state.message).width + 32;
      roundRect((FIELD.width - mw) / 2, 76, mw, 30, 15); context.fill();
      text(state.message, FIELD.width / 2, 97, 15, '#ffe9a8', 'center');
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('🌻 Sunroot Hollow', [
        'Till the soil, sow the seeds, keep them watered,',
        'pull the weeds — and sell the harvest before winter.',
        'Four seasons, four crops, one year to make it bloom.',
        '',
      ], 'Press Space or click to start', best);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to resume');
      return;
    }
    if (screen === SCREEN_OVER) {
      const total = CROP_ORDER.reduce((n, k) => n + state.harvested[k], 0);
      drawPanel('The Year Is Done', [
        `You earned ${state.earned} coins and harvested ${total} crops.`,
        `Tomatoes ${state.harvested.tomato} · Carrots ${state.harvested.carrot}`,
        `Sunflowers ${state.harvested.sunflower} · Pumpkins ${state.harvested.pumpkin}`,
        'The soil rests now — next spring, it begins again.',
      ], 'Press Space to play another year', best);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
