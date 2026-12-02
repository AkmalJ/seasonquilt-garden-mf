// SEASONQUILT plants: the four original crops, their growth stages,
// prices and the season quadrant each one thrives in.

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Ripe'];
export const STAGE_COUNT = 4;
export const RIPE = 3;

export const CROPS = [
  { id: 'tomato', name: 'Tomato', season: 'spring', growDays: 3,
    seedCost: 6, sellPrice: 16, seedStart: 6,
    leaf: '#3f9e4d', fruit: '#e8483f', fruitDark: '#c23327' },
  { id: 'berry', name: 'Berry', season: 'summer', growDays: 2,
    seedCost: 5, sellPrice: 13, seedStart: 6,
    leaf: '#4caf50', fruit: '#7b4fd0', fruitDark: '#5d38a8' },
  { id: 'pumpkin', name: 'Pumpkin', season: 'autumn', growDays: 4,
    seedCost: 8, sellPrice: 24, seedStart: 5,
    leaf: '#5da244', fruit: '#f07f1e', fruitDark: '#c96510' },
  { id: 'frostmelon', name: 'Frostmelon', season: 'winter', growDays: 3,
    seedCost: 7, sellPrice: 20, seedStart: 5,
    leaf: '#5aa88f', fruit: '#aee6f5', fruitDark: '#74c2dd' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || CROPS[0];
}

// A crop planted in its home quadrant grows one bonus step every other day
// and sells for 50% more; anywhere else it grows at the normal pace.
export function thrivesIn(crop, seasonId) {
  return crop.season === seasonId;
}

export function sellValue(crop, seasonId) {
  return thrivesIn(crop, seasonId) ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

// Days of watered growth needed to reach the next stage.
export function daysPerStage(crop) {
  return Math.max(1, Math.round(crop.growDays / 2));
}
