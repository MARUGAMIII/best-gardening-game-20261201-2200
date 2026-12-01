// Verdant Hollow — tuning data: crops, seasons, weather, economy.
// Every number the simulation uses lives here so balancing is one file.

export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', icon: '🌻', color: '#f7b500', petal: '#ffd94a',
    seedCost: 3, sellPrice: 8, daysToGrow: 2, waterNeed: 35,
    seasons: ['spring', 'summer'], blurb: 'Fast and cheerful. Blooms in two days.',
  },
  {
    id: 'starcarrot', name: 'Star Carrot', icon: '🥕', color: '#ff7a1a', petal: '#ffb347',
    seedCost: 5, sellPrice: 14, daysToGrow: 3, waterNeed: 40,
    seasons: ['summer'], blurb: 'Sweet roots that love the long summer sun.',
  },
  {
    id: 'embertomato', name: 'Ember Tomato', icon: '🍅', color: '#e8442e', petal: '#ff6b4a',
    seedCost: 8, sellPrice: 22, daysToGrow: 4, waterNeed: 50,
    seasons: ['summer', 'autumn'], blurb: 'Slow, juicy, and worth every drop of water.',
  },
  {
    id: 'moonberry', name: 'Moonberry', icon: '🫐', color: '#7a5cff', petal: '#b39dff',
    seedCost: 12, sellPrice: 34, daysToGrow: 5, waterNeed: 55,
    seasons: ['autumn'], blurb: 'Rare violet berries that ripen as leaves turn.',
  },
  {
    id: 'goldpumpkin', name: 'Golden Pumpkin', icon: '🎃', color: '#ff9f1c', petal: '#ffc53d',
    seedCost: 20, sellPrice: 60, daysToGrow: 7, waterNeed: 60,
    seasons: ['autumn', 'spring'], blurb: 'The garden showpiece. A week of patience, a fat purse.',
  },
];

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 7, sky: '#aee6ff', grass: '#7ec850', accent: '#ff8fb3', icon: '🌸' },
  { id: 'summer', name: 'Summer', days: 7, sky: '#8fd8ff', grass: '#5fb53f', accent: '#ffd23d', icon: '☀️' },
  { id: 'autumn', name: 'Autumn', days: 7, sky: '#ffd9a0', grass: '#c98a3d', accent: '#ff7a2e', icon: '🍂' },
  { id: 'winter', name: 'Winter', days: 7, sky: '#dfe9f5', grass: '#9db98a', accent: '#7fb2ff', icon: '❄️' },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 28-day year
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const START_COINS = 40;
export const START_ENERGY = 20;
export const ENERGY_PER_DAY = 20;
export const IN_SEASON_BONUS = 1.5; // sell price multiplier for in-season crops
export const WATER_PER_CAN = 45; // moisture added per watering
export const DAILY_DRY = 28; // moisture lost overnight
export const RAIN_WATER = 55;
export const WEED_CHANCE = 0.10; // per empty/tilled plot per night
export const PEST_CHANCE = 0.07; // per planted plot per night
export const PEST_DAMAGE = 0.25; // growth lost when pests strike

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀️', weight: 5, growth: 1.0, dry: 1.0 },
  { id: 'cloudy', name: 'Cloudy', icon: '☁️', weight: 3, growth: 0.9, dry: 0.7 },
  { id: 'rainy', name: 'Rainy', icon: '🌧️', weight: 2, growth: 1.1, dry: 0.0 },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[index], index, dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

export function isInSeason(crop, seasonId) {
  return crop.seasons.includes(seasonId);
}

export function sellPriceOf(crop, seasonId) {
  return Math.round(crop.sellPrice * (isInSeason(crop, seasonId) ? IN_SEASON_BONUS : 1));
}
