// Verdant Hollow — the rules: every tool action and the overnight simulation.
// Pure state transitions; the renderer only reads the result.

import {
  CROPS, DAILY_DRY, ENERGY_PER_DAY, GRID_COLS, GRID_ROWS, PEST_CHANCE, PEST_DAMAGE,
  RAIN_WATER, TOTAL_DAYS, WATER_PER_CAN, WEATHERS, WEED_CHANCE, cropById,
  isInSeason, sellPriceOf, seasonForDay,
} from './config.js';
import { basketValue, gradeFor, isMature, seasonOf } from './state.js';
import { pickWeighted } from './random.js';

export function log(state, message) {
  state.log.unshift(message);
  if (state.log.length > 5) state.log.length = 5;
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return state.plots[row * GRID_COLS + col];
}

function spendEnergy(state, amount) {
  if (state.energy < amount) return false;
  state.energy -= amount;
  return true;
}

// --- Tool actions: each returns true when it did something. ---

export function tillPlot(state, plot) {
  if (plot.crop || plot.tilled) return false;
  if (!spendEnergy(state, 1)) { state.lastAction = 'Out of energy — end the day to rest.'; return false; }
  plot.tilled = true;
  plot.moisture = 20;
  state.lastAction = 'Soil tilled and ready.';
  return true;
}

export function plantSeed(state, plot) {
  const crop = cropById(state.selectedCrop);
  if (!plot.tilled || plot.crop) return false;
  if (state.seeds[crop.id] <= 0) { state.lastAction = `No ${crop.name} seeds left — buy more in the shop.`; return false; }
  if (!spendEnergy(state, 1)) { state.lastAction = 'Out of energy — end the day to rest.'; return false; }
  state.seeds[crop.id]--;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.wateredToday = plot.moisture >= crop.waterNeed;
  state.plantedTotal++;
  state.lastAction = `${crop.name} planted. Keep it watered!`;
  return true;
}

export function waterPlot(state, plot) {
  if (!plot.tilled) return false;
  if (plot.moisture >= 100) return false;
  if (!spendEnergy(state, 1)) { state.lastAction = 'Out of energy — end the day to rest.'; return false; }
  plot.moisture = Math.min(100, plot.moisture + WATER_PER_CAN);
  plot.wateredToday = true;
  plot.sparkle = 1;
  state.lastAction = 'Splish splash — soil watered.';
  return true;
}

export function harvestPlot(state, plot) {
  if (!isMature(plot)) return false;
  if (!spendEnergy(state, 1)) { state.lastAction = 'Out of energy — end the day to rest.'; return false; }
  const crop = cropById(plot.crop);
  state.basket[crop.id]++;
  state.harvestedTotal++;
  state.lastAction = `Harvested a ${crop.name}! It is in your basket.`;
  plot.crop = null;
  plot.growth = 0;
  plot.tilled = true;
  plot.pest = false;
  return true;
}

export function weedPlot(state, plot) {
  if (!plot.weed && !plot.pest) return false;
  if (!spendEnergy(state, 1)) { state.lastAction = 'Out of energy — end the day to rest.'; return false; }
  const wasPest = plot.pest;
  plot.weed = false;
  plot.pest = false;
  state.lastAction = wasPest ? 'Pests chased off!' : 'Weed pulled.';
  return true;
}

export function applyTool(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot) return false;
  if (plot.weed || plot.pest) {
    if (state.tool !== 'weed') {
      // A weedy or pest-ridden bed blocks every other tool until cleared.
      state.lastAction = 'This bed needs weeding first!';
      return false;
    }
  }
  switch (state.tool) {
    case 'till': return tillPlot(state, plot);
    case 'plant': return plantSeed(state, plot);
    case 'water': return waterPlot(state, plot);
    case 'harvest': return harvestPlot(state, plot);
    case 'weed': return weedPlot(state, plot);
    default: return false;
  }
}

// --- Shop and market ---

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.coins < crop.seedCost) { state.lastAction = `Not enough coins for ${crop.name} seeds.`; return false; }
  state.coins -= crop.seedCost;
  state.seeds[cropId]++;
  state.selectedCrop = cropId;
  state.tool = 'plant';
  state.lastAction = `Bought a ${crop.name} seed packet.`;
  return true;
}

export function sellBasket(state) {
  const value = basketValue(state);
  if (value <= 0) { state.lastAction = 'Your basket is empty — harvest something first.'; return false; }
  const { season } = seasonOf(state);
  const bonus = CROPS.some((c) => state.basket[c.id] > 0 && isInSeason(c, season.id));
  state.coins += value;
  state.earnedTotal += value;
  state.score += value;
  for (const crop of CROPS) state.basket[crop.id] = 0;
  state.lastAction = bonus
    ? `Sold the harvest for ${value} coins — in-season bonus!`
    : `Sold the harvest for ${value} coins.`;
  return true;
}

// --- Overnight: weather, growth, weeds, pests, new day ---

export function endDay(state) {
  if (state.phase !== 'play') return;
  const rng = state.rng;
  const weather = pickWeighted(rng, WEATHERS);
  state.weather = weather;
  const { season } = seasonOf(state);

  // Golden-bee day: a rare lucky morning doubles today's growth.
  state.beeDay = rng() < 0.12;

  for (const plot of state.plots) {
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const wetEnough = plot.moisture >= crop.waterNeed;
      if (wetEnough) {
        let gain = weather.growth * (isInSeason(crop, season.id) ? 1.25 : 1);
        if (state.beeDay) gain *= 2;
        plot.growth = Math.min(crop.daysToGrow, plot.growth + gain);
      } else if (plot.growth > 0) {
        plot.growth = Math.max(0, plot.growth - 0.1); // thirsty plants wilt a little
      }
      if (rng() < PEST_CHANCE) {
        plot.pest = true;
        plot.growth = Math.max(0, plot.growth - PEST_DAMAGE);
      }
    } else if (plot.tilled && rng() < WEED_CHANCE) {
      plot.weed = true;
    }
    // Rain waters everything; otherwise the soil dries.
    if (weather.id === 'rainy') plot.moisture = Math.min(100, plot.moisture + RAIN_WATER);
    else plot.moisture = Math.max(0, plot.moisture - DAILY_DRY * weather.dry);
    plot.wateredToday = false;
    plot.sparkle = Math.max(0, plot.sparkle - 0.2);
  }

  state.day++;
  state.energy = ENERGY_PER_DAY;
  const { season: nextSeason } = seasonForDay(Math.min(state.day, TOTAL_DAYS));
  let note = weather.id === 'rainy'
    ? 'Rain overnight watered every bed!'
    : `A ${weather.name.toLowerCase()} night passes.`;
  if (state.beeDay) note += ' A golden bee visited — crops grew double!';
  if (state.day > TOTAL_DAYS) {
    state.phase = 'finale';
    const { grade, title } = gradeFor(state.score, state.harvestedTotal);
    state.finale = { grade, title };
    log(state, `The year ends. Final score ${state.score} — grade ${grade}, ${title}!`);
  } else {
    if (nextSeason.id !== season.id) note += ` ${nextSeason.icon} ${nextSeason.name} begins!`;
    log(state, `Day ${state.day} — ${note}`);
  }
  state.lastAction = note;
}

export function startGame(state) {
  state.phase = 'play';
  log(state, 'Day 1 — Spring. Till a bed and plant your first seeds!');
}
