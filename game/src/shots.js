// Verdant Hollow — deterministic staged scenes for the screenshots.
// ?shot=start|play|harvest|end&seed=N builds the same garden every time,
// using only the game's own state and renderer (no edits, no compositing).

import { CROPS } from './config.js';
import { newGame, seasonOf } from './state.js';
import { cropById } from './config.js';

function plant(state, col, row, cropId, growth, moisture) {
  const plot = state.plots[row * 6 + col];
  plot.tilled = true;
  plot.crop = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.wateredToday = moisture >= cropById(cropId).waterNeed;
  state.plantedTotal++;
}

function till(state, col, row, moisture) {
  const plot = state.plots[row * 6 + col];
  plot.tilled = true;
  plot.moisture = moisture;
}

export function stageShot(state, shot) {
  const rng = state.rng;
  if (shot === 'start') {
    // Title over a young spring garden: sprouts, a bush, one ripe flower.
    state.phase = 'title';
    till(state, 0, 0, 60); plant(state, 0, 0, 'sunpetal', 0.4, 70);
    till(state, 1, 0, 55); plant(state, 1, 0, 'sunpetal', 1.2, 65);
    till(state, 2, 0, 70); plant(state, 2, 0, 'starcarrot', 1.6, 70);
    till(state, 3, 0, 80); plant(state, 3, 0, 'sunpetal', 2.0, 80);
    till(state, 4, 0, 50); plant(state, 4, 0, 'embertomato', 2.2, 60);
    till(state, 5, 0, 40);
    till(state, 0, 1, 65); plant(state, 0, 1, 'starcarrot', 2.4, 65);
    till(state, 1, 1, 60); plant(state, 1, 1, 'sunpetal', 2.0, 60);
    till(state, 2, 1, 45);
    till(state, 3, 1, 70); plant(state, 3, 1, 'embertomato', 1.0, 70);
    till(state, 0, 2, 55); plant(state, 0, 2, 'sunpetal', 0.8, 55);
    till(state, 1, 2, 60); plant(state, 1, 2, 'starcarrot', 0.6, 60);
    state.tool = 'water';
    state.hover = { col: 3, row: 0 };
    return;
  }

  if (shot === 'play') {
    // Summer day 5: every growth stage on screen, can in hand over a thirsty bed.
    state.phase = 'play';
    state.day = 12; // summer, day 5 of the season
    state.coins = 86;
    state.energy = 14;
    state.score = 214;
    state.earnedTotal = 214;
    state.harvestedTotal = 18;
    state.seeds = { sunpetal: 4, starcarrot: 3, embertomato: 2, moonberry: 1, goldpumpkin: 1 };
    state.basket = { sunpetal: 3, starcarrot: 2, embertomato: 1, moonberry: 0, goldpumpkin: 0 };
    state.tool = 'water';
    state.selectedCrop = 'embertomato';
    const layout = [
      ['sunpetal', 2.0, 80], ['sunpetal', 0.3, 65], ['starcarrot', 1.5, 70],
      ['starcarrot', 3.0, 90], ['embertomato', 2.8, 55], ['embertomato', 0.8, 40],
      ['sunpetal', 1.1, 60], ['moonberry', 2.0, 75], ['starcarrot', 2.2, 85],
      ['goldpumpkin', 3.5, 70], ['embertomato', 4.0, 95], ['sunpetal', 2.0, 30],
      ['starcarrot', 0.5, 50], ['moonberry', 4.0, 80], ['sunpetal', 1.8, 65],
      ['goldpumpkin', 1.2, 60], ['embertomato', 3.2, 75], ['starcarrot', 3.0, 88],
      ['sunpetal', 2.0, 70], ['moonberry', 0.9, 55], ['embertomato', 1.6, 62],
      ['starcarrot', 2.6, 78], ['sunpetal', 0.2, 45], ['goldpumpkin', 5.0, 82],
    ];
    layout.forEach(([crop, growth, moisture], i) => {
      plant(state, i % 6, Math.floor(i / 6), crop, growth, moisture);
    });
    state.plots[2 * 6 + 1].weed = true; // one weedy bed for texture
    state.hover = { col: 4, row: 1 };
    state.lastAction = 'Splish splash — soil watered.';
    state.log = [
      'Day 12 — A sunny night passes.',
      'Sold the harvest for 64 coins — in-season bonus!',
      'Harvested a Star Carrot! It is in your basket.',
    ];
    return;
  }

  if (shot === 'harvest') {
    // Autumn day 19: beds heavy with ripe crops, basket full, harvest tool out.
    state.phase = 'play';
    state.day = 19; // autumn, day 5
    state.coins = 142;
    state.energy = 17;
    state.score = 486;
    state.earnedTotal = 486;
    state.harvestedTotal = 34;
    state.seeds = { sunpetal: 2, starcarrot: 4, embertomato: 3, moonberry: 2, goldpumpkin: 1 };
    state.basket = { sunpetal: 5, starcarrot: 4, embertomato: 3, moonberry: 2, goldpumpkin: 1 };
    state.tool = 'harvest';
    state.selectedCrop = 'moonberry';
    const layout = [
      ['sunpetal', 2.0, 75], ['moonberry', 5.0, 85], ['embertomato', 4.0, 90],
      ['goldpumpkin', 7.0, 80], ['starcarrot', 3.0, 70], ['moonberry', 5.0, 88],
      ['embertomato', 4.0, 92], ['sunpetal', 2.0, 60], ['goldpumpkin', 6.2, 78],
      ['moonberry', 3.1, 72], ['starcarrot', 3.0, 86], ['embertomato', 2.4, 64],
      ['sunpetal', 2.0, 68], ['moonberry', 5.0, 90], ['starcarrot', 1.8, 58],
      ['goldpumpkin', 7.0, 84], ['embertomato', 4.0, 91], ['sunpetal', 1.2, 55],
      ['moonberry', 4.2, 76], ['starcarrot', 3.0, 82], ['embertomato', 3.6, 70],
      ['goldpumpkin', 4.8, 74], ['sunpetal', 2.0, 66], ['moonberry', 2.6, 69],
    ];
    layout.forEach(([crop, growth, moisture], i) => {
      plant(state, i % 6, Math.floor(i / 6), crop, growth, moisture);
    });
    state.hover = { col: 3, row: 0 };
    state.lastAction = 'Harvested a Golden Pumpkin! It is in your basket.';
    state.log = [
      'Day 19 — A golden bee visited — crops grew double!',
      'Sold the harvest for 128 coins — in-season bonus!',
      '🍂 Autumn begins!',
    ];
    return;
  }

  if (shot === 'end') {
    // Finale after a strong year.
    state.phase = 'finale';
    state.day = 29;
    state.coins = 210;
    state.score = 742;
    state.earnedTotal = 742;
    state.harvestedTotal = 47;
    state.plantedTotal = 52;
    state.seeds = { sunpetal: 1, starcarrot: 2, embertomato: 0, moonberry: 1, goldpumpkin: 0 };
    state.basket = { sunpetal: 2, starcarrot: 1, embertomato: 0, moonberry: 0, goldpumpkin: 0 };
    state.finale = { grade: 'A', title: 'Green Thumb' };
    state.log = ['The year ends. Final score 742 — grade A, Green Thumb!'];
    // A winter garden behind the finale panel.
    const layout = [
      ['sunpetal', 2.0, 40], ['moonberry', 5.0, 45], ['embertomato', 4.0, 50],
      ['goldpumpkin', 7.0, 42], ['starcarrot', 3.0, 38], ['moonberry', 5.0, 48],
    ];
    layout.forEach(([crop, growth, moisture], i) => {
      plant(state, i % 6, Math.floor(i / 6), crop, growth, moisture);
    });
    return;
  }
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1');
  if (!shot) return null;
  return { shot, seed: Number.isFinite(seed) ? seed : 1 };
}

export function buildShotState(shot, seed) {
  const state = newGame(seed);
  stageShot(state, shot);
  return state;
}
