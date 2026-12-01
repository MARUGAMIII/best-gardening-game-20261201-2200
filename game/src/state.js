// Verdant Hollow — the garden's state: plots, inventory, coins, energy, calendar.
// One plain object the simulation mutates and the renderer reads.

import {
  CROPS, GRID_COLS, GRID_ROWS, START_COINS, START_ENERGY, TOTAL_DAYS,
  WEATHERS, seasonForDay, sellPriceOf,
} from './config.js';
import { mulberry32, pickWeighted } from './random.js';

export const TOOLS = ['till', 'plant', 'water', 'harvest', 'weed'];
export const TOOL_LABELS = {
  till: 'Till soil', plant: 'Plant seeds', water: 'Watering can', harvest: 'Harvest', weed: 'Pull weeds',
};

export function newPlot() {
  return {
    tilled: false, crop: null, growth: 0, moisture: 0,
    weed: false, pest: false, wateredToday: false, sparkle: 0,
  };
}

export function newGame(seed) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) plots.push(newPlot());
  return {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    energy: START_ENERGY,
    score: 0, // lifetime earnings: every coin ever earned, never spent down
    harvestedTotal: 0,
    plantedTotal: 0,
    earnedTotal: 0,
    plots,
    seeds: { sunpetal: 3, starcarrot: 2, embertomato: 1, moonberry: 0, goldpumpkin: 0 },
    basket: { sunpetal: 0, starcarrot: 0, embertomato: 0, moonberry: 0, goldpumpkin: 0 },
    selectedCrop: 'sunpetal',
    tool: 'water',
    weather: pickWeighted(rng, WEATHERS),
    log: ['Welcome to Verdant Hollow! Till a bed, plant a seed, keep it watered.'],
    phase: 'title', // title | play | finale
    finale: null,
    hover: null, // {col,row} plot under the cursor
    pointerDown: false,
    lastAction: '',
    muted: false,
    beeDay: false, // golden-bee bonus day flag
  };
}

export function seasonOf(state) {
  return seasonForDay(state.day);
}

export function isMature(plot) {
  if (!plot.crop) return false;
  const crop = CROPS.find((c) => c.id === plot.crop);
  return plot.growth >= crop.daysToGrow;
}

export function growthStage(plot) {
  if (!plot.crop) return 0;
  const crop = CROPS.find((c) => c.id === plot.crop);
  if (plot.growth >= crop.daysToGrow) return 4;
  const ratio = plot.growth / crop.daysToGrow;
  if (ratio <= 0.01) return 0;
  if (ratio < 0.4) return 1;
  if (ratio < 0.75) return 2;
  return 3;
}

export function basketValue(state) {
  const { season } = seasonOf(state);
  let total = 0;
  for (const crop of CROPS) total += state.basket[crop.id] * sellPriceOf(crop, season.id);
  return total;
}

export function basketCount(state) {
  return Object.values(state.basket).reduce((a, b) => a + b, 0);
}

export function seedCount(state) {
  return Object.values(state.seeds).reduce((a, b) => a + b, 0);
}

export function isGameOver(state) {
  return state.day > TOTAL_DAYS;
}

export function gradeFor(score, harvested) {
  if (score >= 900 && harvested >= 40) return { grade: 'S', title: 'Master Gardener' };
  if (score >= 600 && harvested >= 28) return { grade: 'A', title: 'Green Thumb' };
  if (score >= 350 && harvested >= 16) return { grade: 'B', title: 'Keen Grower' };
  if (score >= 150) return { grade: 'C', title: 'Sprouting Gardener' };
  return { grade: 'D', title: 'Seedling' };
}
