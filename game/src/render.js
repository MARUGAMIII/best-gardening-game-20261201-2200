// Verdant Hollow — all drawing: garden beds, crops at every growth stage,
// the watering can in hand, the seed and harvest inventory, the season calendar,
// and the HUD (score, energy, day). Also owns the layout and hit-testing.

import {
  CROPS, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS, SEASONS, TOTAL_DAYS, cropById,
  isInSeason, sellPriceOf, seasonForDay,
} from './config.js';
import { basketCount, basketValue, growthStage, isMature, seasonOf, seedCount } from './state.js';
import { TOOL_LABELS, TOOLS } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const GARDEN = { x: 20, y: 70, w: 852, h: 578 };
const CELL = { w: 134, h: 136, gap: 8 };
const SIDE = { x: 892, w: 368 };
const TOOLBAR = { y: 660, h: 52 };

function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (CELL.w + CELL.gap),
    y: GARDEN.y + row * (CELL.h + CELL.gap),
    w: CELL.w,
    h: CELL.h,
  };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const r = plotRect(col, row);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { col, row };
    }
  }
  return null;
}

export function toolbarButtons(state) {
  const buttons = [];
  let x = 20;
  for (const tool of TOOLS) {
    buttons.push({ id: `tool:${tool}`, x, y: TOOLBAR.y, w: 118, h: TOOLBAR.h, label: TOOL_LABELS[tool] });
    x += 126;
  }
  buttons.push({ id: 'endday', x: 880, y: TOOLBAR.y, w: 170, h: TOOLBAR.h, label: 'End Day ⏰ (Space)' });
  buttons.push({ id: 'sell', x: 1060, y: TOOLBAR.y, w: 200, h: TOOLBAR.h, label: `Sell Harvest (${basketValue(state)}c)` });
  return buttons;
}

export function shopRows(state) {
  const rows = [];
  let y = 236;
  for (const crop of CROPS) {
    rows.push({ id: `buy:${crop.id}`, x: SIDE.x + 8, y, w: SIDE.w - 16, h: 38, crop });
    y += 42;
  }
  return rows;
}

export function hitTest(state, x, y) {
  const plot = plotAtPoint(x, y);
  if (plot) return { kind: 'plot', ...plot };
  for (const b of toolbarButtons(state)) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return { kind: 'button', id: b.id };
  }
  for (const r of shopRows(state)) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'button', id: r.id };
  }
  if (x >= SIDE.x && x <= SIDE.x + SIDE.w && y >= 70 && y <= 196) return { kind: 'calendar' };
  return null;
}

// ---- drawing helpers ----

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, crop, stage, cx, baseY, size, t) {
  // stage 0: seeds in the soil. 1: sprout. 2: leafy bush. 3: budding. 4: ripe.
  const sway = Math.sin(t / 600 + cx / 40) * 2;
  if (stage === 0) {
    ctx.fillStyle = '#5a3a22';
    for (const [dx, dy] of [[-6, 0], [5, -2], [0, 3]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY - 4 + dy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const stemH = [0, 14, 26, 38, 44][stage] * (size / 44);
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - stemH / 2, cx + sway, baseY - stemH);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, cx - 4, baseY - 10, 12, -0.7, '#43a047');
    leaf(ctx, cx + 4, baseY - 10, 12, 0.7, '#66bb6a');
    return;
  }
  leaf(ctx, cx - 8, baseY - stemH * 0.5, 16, -0.9, '#43a047');
  leaf(ctx, cx + 8, baseY - stemH * 0.55, 16, 0.9, '#388e3c');
  leaf(ctx, cx, baseY - stemH * 0.75, 15, 0, '#66bb6a');
  if (stage === 2) return;
  if (stage === 3) {
    ctx.fillStyle = crop.petal;
    ctx.beginPath(); ctx.arc(cx + sway, baseY - stemH - 4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.beginPath(); ctx.arc(cx + sway, baseY - stemH - 4, 2.5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // Ripe: the fruit itself, crop-specific.
  const fy = baseY - stemH - 6;
  ctx.fillStyle = crop.color;
  if (crop.id === 'sunpetal') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + sway + Math.cos(a) * 11, fy + Math.sin(a) * 11, 6, 3.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8d5a1d';
    ctx.beginPath(); ctx.arc(cx + sway, fy, 9, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'starcarrot') {
    ctx.beginPath();
    ctx.moveTo(cx + sway - 8, fy - 4);
    ctx.lineTo(cx + sway + 8, fy - 4);
    ctx.lineTo(cx + sway, fy + 14);
    ctx.closePath(); ctx.fill();
    leaf(ctx, cx + sway - 4, fy - 6, 10, -0.6, '#2e7d32');
    leaf(ctx, cx + sway + 4, fy - 6, 10, 0.6, '#43a047');
  } else if (crop.id === 'goldpumpkin') {
    ctx.beginPath(); ctx.ellipse(cx + sway, fy, 16, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d97b00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx + sway, fy, 9, 13, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#2e7d32';
    ctx.beginPath(); ctx.moveTo(cx + sway, fy - 12); ctx.quadraticCurveTo(cx + sway + 3, fy - 18, cx + sway + 7, fy - 17); ctx.stroke();
  } else {
    // Tomato / moonberry: clusters of round fruit.
    for (const [dx, dy, r] of [[-9, 2, 6], [8, -1, 6], [0, 7, 7]]) {
      ctx.beginPath(); ctx.arc(cx + sway + dx, fy + dy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(cx + sway + dx - 2, fy + dy - 2, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.color;
    }
  }
  // Ripe sparkle.
  const tw = 0.5 + 0.5 * Math.sin(t / 200 + cx);
  ctx.fillStyle = `rgba(255, 240, 120, ${0.5 + tw * 0.5})`;
  ctx.font = '12px sans-serif';
  ctx.fillText('✦', cx + sway + 14, fy - 12);
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Body
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, -22, -14, 34, 26, 8); ctx.fill();
  ctx.fillStyle = '#3574b8';
  roundRect(ctx, -22, 2, 34, 10, 5); ctx.fill();
  // Spout
  ctx.strokeStyle = '#4a90d9'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(30, -20); ctx.stroke();
  // Rose (sprinkler head)
  ctx.fillStyle = '#2f6da8';
  ctx.beginPath(); ctx.arc(33, -22, 7, 0, Math.PI * 2); ctx.fill();
  // Handle
  ctx.strokeStyle = '#2f6da8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-22, -1, 10, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

function drawDroplets(ctx, x, y, t) {
  ctx.fillStyle = 'rgba(90, 170, 255, 0.85)';
  for (let i = 0; i < 5; i++) {
    const dx = 34 + i * 5 - 10;
    const fall = ((t / 18 + i * 13) % 34);
    ctx.beginPath();
    ctx.ellipse(x + dx, y - 18 + fall, 2.2, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- the frame ----

export function render(ctx, state, t, mouse) {
  const displayDay = Math.min(state.day, TOTAL_DAYS);
  const { season, index: seasonIndex, dayInSeason } = seasonForDay(displayDay);
  const seasonInfo = SEASONS[seasonIndex];

  // Sky + grass.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, seasonInfo.sky);
  sky.addColorStop(0.5, '#eaf7df');
  sky.addColorStop(1, seasonInfo.grass);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawTopBar(ctx, state, seasonInfo, seasonIndex, dayInSeason);
  drawGarden(ctx, state, t);
  drawCalendar(ctx, state, seasonIndex, dayInSeason);
  drawShop(ctx, state);
  drawBasket(ctx, state);
  drawLog(ctx, state);
  drawToolbar(ctx, state);
  drawCursorTool(ctx, state, t, mouse);

  if (state.phase === 'title') drawTitle(ctx, state, t);
  if (state.phase === 'finale') drawFinale(ctx, state, t);
}

function drawTopBar(ctx, state, seasonInfo, seasonIndex, dayInSeason) {
  ctx.fillStyle = 'rgba(30, 46, 24, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.textBaseline = 'middle';

  // Score, top-left.
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`★ SCORE ${state.score}`, 20, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px sans-serif';
  ctx.fillText(`🪙 ${state.coins} coins`, 220, 28);

  // Season + day, centre — the round number of this game.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(
    `${seasonInfo.icon} ${seasonInfo.name} · Day ${Math.min(state.day, TOTAL_DAYS)} of ${TOTAL_DAYS}  ·  Season ${seasonIndex + 1}/4`,
    VIEW_W / 2, 20,
  );
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#cfe8c0';
  ctx.fillText(`${state.weather.icon} ${state.weather.name}${state.beeDay ? '  ·  🐝 Golden-bee day!' : ''}`, VIEW_W / 2, 42);

  // Energy (lives), top-right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#8be28b';
  const hearts = '🌿'.repeat(Math.max(0, Math.ceil(state.energy / 4)));
  ctx.fillText(`Energy ${hearts} ${state.energy}`, VIEW_W - 20, 28);
}

function drawGarden(ctx, state, t) {
  // Soft lawn behind the beds.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16, 14);
  ctx.fill();

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const plot = state.plots[row * GRID_COLS + col];
      const r = plotRect(col, row);
      const hovered = state.hover && state.hover.col === col && state.hover.row === row;

      // Soil: darker when wet.
      const wet = plot.moisture / 100;
      const base = plot.tilled ? [96 + wet * -30, 62 + wet * -12, 38] : [122, 96, 58];
      ctx.fillStyle = `rgb(${base[0] | 0}, ${base[1] | 0}, ${base[2] | 0})`;
      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      if (plot.tilled) {
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
          ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
          ctx.stroke();
        }
      } else {
        // Untilled grass tufts.
        ctx.fillStyle = 'rgba(46,125,50,0.5)';
        for (const [dx, dy] of [[20, 24], [70, 60], [110, 30], [45, 100], [95, 105]]) {
          ctx.beginPath();
          ctx.moveTo(r.x + dx, r.y + dy);
          ctx.lineTo(r.x + dx + 4, r.y + dy - 12);
          ctx.lineTo(r.x + dx + 8, r.y + dy);
          ctx.closePath(); ctx.fill();
        }
      }

      // Moisture bar.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      roundRect(ctx, r.x + 8, r.y + r.h - 14, r.w - 16, 7, 3); ctx.fill();
      ctx.fillStyle = plot.moisture >= 35 ? '#4aa8ff' : '#ffb347';
      roundRect(ctx, r.x + 8, r.y + r.h - 14, (r.w - 16) * (plot.moisture / 100), 7, 3); ctx.fill();

      if (plot.crop) {
        const crop = cropById(plot.crop);
        const stage = growthStage(plot);
        drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 22, 44, t);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(crop.name, r.x + 8, r.y + 16);
        if (isMature(plot)) {
          // Gold READY pill on its own line, clear of the crop name.
          ctx.fillStyle = '#ffd23d';
          roundRect(ctx, r.x + 8, r.y + 24, 64, 18, 9); ctx.fill();
          ctx.fillStyle = '#4a3200';
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText('✦ READY!', r.x + 14, r.y + 36);
        }
      } else if (plot.tilled) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty bed', r.x + r.w / 2, r.y + r.h / 2);
        ctx.textAlign = 'left';
      }

      if (plot.weed) {
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🌿', r.x + 26, r.y + 40);
        ctx.fillText('🌿', r.x + r.w - 26, r.y + 70);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('WEEDS!', r.x + r.w - 8, r.y + r.h - 22);
        ctx.textAlign = 'left';
      }
      if (plot.pest) {
        ctx.font = '22px sans-serif';
        ctx.fillText('🐛', r.x + r.w - 34, r.y + 38);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('PESTS!', r.x + r.w - 8, r.y + r.h - 22);
        ctx.textAlign = 'left';
      }

      if (hovered && state.phase === 'play') {
        ctx.strokeStyle = '#ffd23d';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
        ctx.stroke();
      }
    }
  }
}

function drawCalendar(ctx, state, seasonIndex, dayInSeason) {
  const x = SIDE.x, y = 70, w = SIDE.w, h = 126;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = '#1e2e18';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('📅 Season Calendar', x + 12, y + 22);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#5a6b52';
  ctx.fillText('Year 1 — 28 days, 4 seasons', x + 12, y + 40);

  // Four season blocks.
  const bw = (w - 24) / 4;
  SEASONS.forEach((s, i) => {
    const bx = x + 12 + i * bw;
    ctx.fillStyle = i === seasonIndex ? s.accent : '#e8e2d4';
    roundRect(ctx, bx + 2, y + 50, bw - 4, 26, 7); ctx.fill();
    ctx.fillStyle = i === seasonIndex ? '#ffffff' : '#6b6252';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${s.icon} ${s.name}`, bx + bw / 2, y + 67);
    ctx.textAlign = 'left';
  });

  // Day dots for the current season.
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const dx = x + 20 + (d - 1) * ((w - 40) / DAYS_PER_SEASON);
    ctx.fillStyle = d < dayInSeason ? '#43a047' : d === dayInSeason ? '#ffd23d' : '#d8d2c2';
    ctx.beginPath(); ctx.arc(dx, y + 98, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e2e18';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), dx, y + 101);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#5a6b52';
  ctx.font = '12px sans-serif';
  ctx.fillText(`Day ${dayInSeason} of ${SEASONS[seasonIndex].name} — ${Math.max(0, TOTAL_DAYS - state.day)} days left in the year`, x + 12, y + 118);
}

function drawShop(ctx, state) {
  const x = SIDE.x, y = 206, w = SIDE.w;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, x, y, w, 230, 12); ctx.fill();
  ctx.fillStyle = '#1e2e18';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('🌱 Seed Shop & Inventory', x + 12, y + 22);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#5a6b52';
  ctx.fillText(`You own ${seedCount(state)} seeds — click a row to buy & select`, x + 12, y + 40);

  const { season } = seasonOf(state);
  for (const row of shopRows(state)) {
    const crop = row.crop;
    const selected = state.selectedCrop === crop.id;
    ctx.fillStyle = selected ? '#fff3c4' : '#f4f1e6';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8); ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#e8a800'; ctx.lineWidth = 2;
      roundRect(ctx, row.x, row.y, row.w, row.h, 8); ctx.stroke();
    }
    ctx.font = '18px sans-serif';
    ctx.fillText(crop.icon, row.x + 8, row.y + 25);
    ctx.fillStyle = '#1e2e18';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(crop.name, row.x + 34, row.y + 16);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#5a6b52';
    const inSeason = isInSeason(crop, season.id);
    ctx.fillText(
      `${crop.daysToGrow}d · sells ${sellPriceOf(crop, season.id)}c${inSeason ? ' ★ in season' : ''}`,
      row.x + 34, row.y + 31,
    );
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#1e2e18';
    ctx.fillText(`x${state.seeds[crop.id]}  ·  ${crop.seedCost}c`, row.x + row.w - 8, row.y + 24);
    ctx.textAlign = 'left';
  }
}

function drawBasket(ctx, state) {
  const x = SIDE.x, y = 446, w = SIDE.w, h = 110;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = '#1e2e18';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('🧺 Harvest Basket', x + 12, y + 22);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#5a6b52';
  ctx.fillText(`${basketCount(state)} crops · worth ${basketValue(state)} coins — sell below`, x + 12, y + 42);
  let bx = x + 12;
  for (const crop of CROPS) {
    if (state.basket[crop.id] <= 0) continue;
    ctx.font = '20px sans-serif';
    ctx.fillText(crop.icon, bx, y + 78);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#1e2e18';
    ctx.fillText(`x${state.basket[crop.id]}`, bx + 24, y + 78);
    bx += 64;
  }
  if (basketCount(state) === 0) {
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#8a8474';
    ctx.fillText('Nothing harvested yet — ripe crops glow READY!', x + 12, y + 78);
  }
}

function drawLog(ctx, state) {
  const x = SIDE.x, y = 566, w = SIDE.w, h = 82;
  ctx.fillStyle = 'rgba(30,46,24,0.85)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('📰 Garden News', x + 12, y + 20);
  ctx.fillStyle = '#e8f5e0';
  ctx.font = '12px sans-serif';
  state.log.slice(0, 3).forEach((line, i) => {
    ctx.fillText(line.slice(0, 52), x + 12, y + 40 + i * 16);
  });
}

function drawToolbar(ctx, state) {
  for (const b of toolbarButtons(state)) {
    const active = b.id === `tool:${state.tool}`;
    const isEnd = b.id === 'endday';
    const isSell = b.id === 'sell';
    ctx.fillStyle = active ? '#ffd23d' : isEnd ? '#43a047' : isSell ? '#e8a800' : 'rgba(255,255,255,0.92)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    if (active) {
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
      roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    }
    ctx.fillStyle = '#1e2e18';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    ctx.textAlign = 'left';
  }
  // Last-action line, clipped so it never runs under End Day.
  // (The selected seed is already highlighted in the shop above.)
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px sans-serif';
  const crop = cropById(state.selectedCrop);
  let chip = `${crop.icon} ${state.lastAction}`;
  while (chip.length > 2 && ctx.measureText(chip).width > 210) chip = chip.slice(0, -4) + '…';
  ctx.fillText(chip, 655, TOOLBAR.y + TOOLBAR.h / 2 + 1);
}

function drawCursorTool(ctx, state, t, mouse) {
  if (!mouse || state.phase !== 'play') return;
  const plot = state.hover;
  if (state.tool === 'water' && plot) {
    const r = plotRect(plot.col, plot.row);
    drawWateringCan(ctx, r.x + r.w / 2 + 10, r.y + 34, 1.0);
    drawDroplets(ctx, r.x + r.w / 2 + 10, r.y + 34, t);
  } else if (state.tool === 'water') {
    drawWateringCan(ctx, mouse.x, mouse.y - 10, 0.9);
  }
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(20, 34, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('🌻 Verdant Hollow 🌻', VIEW_W / 2, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('A gardening game — grow, water, harvest, get rich.', VIEW_W / 2, 230);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#d8ecd0';
  ctx.fillText('Till the beds · plant seeds · keep the soil wet · sell the harvest', VIEW_W / 2, 268);
  ctx.fillText('28 days, 4 seasons — in-season crops pay 1.5×. Mind weeds and pests!', VIEW_W / 2, 296);
  ctx.fillText('Keys: 1–5 seeds · Q till · W water · E harvest · F weed · Space end day · S sell', VIEW_W / 2, 324);
  const pulse = 0.7 + 0.3 * Math.sin(t / 300);
  ctx.fillStyle = `rgba(255, 210, 61, ${pulse})`;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('▶  Click anywhere to start  ◀', VIEW_W / 2, 400);
  ctx.textAlign = 'left';
}

function drawFinale(ctx, state, t) {
  ctx.fillStyle = 'rgba(20, 34, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const f = state.finale || { grade: '?', title: '' };
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('🌻 The Year Is Done! 🌻', VIEW_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`Final Score: ${state.score}`, VIEW_W / 2, 220);
  ctx.font = 'bold 72px sans-serif';
  ctx.fillStyle = '#8be28b';
  ctx.fillText(`Grade ${f.grade}`, VIEW_W / 2, 310);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(f.title, VIEW_W / 2, 352);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#d8ecd0';
  ctx.fillText(`Crops planted: ${state.plantedTotal}   ·   Crops harvested: ${state.harvestedTotal}   ·   Coins earned: ${state.earnedTotal}`, VIEW_W / 2, 400);
  ctx.fillText(`Seeds left: ${seedCount(state)}   ·   Basket: ${basketCount(state)} crops`, VIEW_W / 2, 432);
  const pulse = 0.7 + 0.3 * Math.sin(t / 300);
  ctx.fillStyle = `rgba(255, 210, 61, ${pulse})`;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('▶  Press R or click to play again  ◀', VIEW_W / 2, 500);
  ctx.textAlign = 'left';
}
