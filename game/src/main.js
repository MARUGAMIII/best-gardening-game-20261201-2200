// Verdant Hollow — bootstrap: canvas, game loop, restart, screenshot mode.

import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { render, VIEW_W, VIEW_H } from './render.js';
import { buildShotState, shotFromUrl } from './shots.js';
import { newGame } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const holder = { state: null };
const audio = createAudio();
const mouse = attachInput(canvas, () => holder.state, audio, () => {
  holder.state = newGame(Math.floor(Math.random() * 1e9));
});

const shot = shotFromUrl();
if (shot) {
  // Deterministic screenshot scene: the game's own state and renderer.
  holder.state = buildShotState(shot.shot, shot.seed);
} else {
  holder.state = newGame(20261202);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

let lastStatus = '';
function loop(t) {
  render(ctx, holder.state, t, mouse);
  const state = holder.state;
  if (state.phase === 'play') {
    const line = `Score ${state.score}, ${state.coins} coins, day ${state.day}. ${state.lastAction}`;
    if (line !== lastStatus) { status.textContent = line; lastStatus = line; }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
