// Verdant Hollow — mouse and keyboard: tools, shop, plots, drag-to-water.
// Reads the live state through getState() so a restart never re-attaches listeners.

import { CROPS } from './config.js';
import { hitTest, plotAtPoint } from './render.js';
import { applyTool, buySeed, endDay, sellBasket, startGame } from './simulation.js';

export function attachInput(canvas, getState, audio, onRestart) {
  const mouse = { x: -100, y: -100 };
  let lastPlotKey = '';

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function handlePlotAction(state, point, isDrag) {
    const plot = plotAtPoint(point.x, point.y);
    if (!plot) return;
    const key = `${plot.col},${plot.row}`;
    if (isDrag && key === lastPlotKey) return; // one action per plot per drag
    lastPlotKey = key;
    state.hover = plot;
    if (applyTool(state, plot.col, plot.row)) audio.blip(state.tool);
  }

  function click(point) {
    const state = getState();
    if (state.phase === 'title') { startGame(state); audio.blip('start'); return; }
    if (state.phase === 'finale') { onRestart(); return; }
    const hit = hitTest(state, point.x, point.y);
    if (!hit) return;
    if (hit.kind === 'plot') { handlePlotAction(state, point, false); return; }
    if (hit.kind === 'button') {
      const [kind, arg] = hit.id.split(':');
      if (kind === 'tool') { state.tool = arg; audio.blip('tool'); }
      else if (kind === 'buy') { if (buySeed(state, arg)) audio.blip('buy'); }
      else if (hit.id === 'endday') { endDay(state); audio.blip('day'); }
      else if (hit.id === 'sell') { if (sellBasket(state)) audio.blip('sell'); }
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    mouse.x = point.x; mouse.y = point.y;
    getState().pointerDown = true;
    lastPlotKey = '';
    click(point);
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    mouse.x = point.x; mouse.y = point.y;
    const state = getState();
    state.hover = plotAtPoint(point.x, point.y);
    if (state.pointerDown && state.phase === 'play' && state.tool === 'water') {
      handlePlotAction(state, point, true); // drag the can across beds
    }
  });
  canvas.addEventListener('pointerup', () => { getState().pointerDown = false; });
  canvas.addEventListener('pointerleave', () => { getState().hover = null; mouse.x = -100; mouse.y = -100; });

  window.addEventListener('keydown', (event) => {
    const state = getState();
    if (state.phase === 'finale') {
      if (event.key === 'r' || event.key === 'R' || event.key === 'Enter') onRestart();
      return;
    }
    if (state.phase === 'title') {
      if (event.key === 'Enter' || event.key === ' ') { startGame(state); audio.blip('start'); }
      return;
    }
    const key = event.key.toLowerCase();
    const cropIndex = ['1', '2', '3', '4', '5'].indexOf(key);
    if (cropIndex >= 0) {
      state.selectedCrop = CROPS[cropIndex].id;
      state.tool = 'plant';
      audio.blip('tool');
      return;
    }
    const toolKeys = { q: 'till', w: 'water', e: 'harvest', f: 'weed', p: 'plant' };
    if (toolKeys[key]) { state.tool = toolKeys[key]; audio.blip('tool'); return; }
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); endDay(state); audio.blip('day'); }
    if (key === 's') { if (sellBasket(state)) audio.blip('sell'); }
    if (key === 'm') { state.muted = !state.muted; }
  });

  return mouse;
}
