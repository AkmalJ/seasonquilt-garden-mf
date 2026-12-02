// SEASONQUILT world: game state, the day loop, planting / watering /
// harvesting, orders, pests and scoring. Pure logic — rendering lives elsewhere.

import { COLS, ROWS, SEASON_DAYS, START_COINS, WATER_MAX, WATER_PER_BED, seasonOfBed } from './config.js';
import { CROPS, RIPE, cropById, daysPerStage, sellValue, thrivesIn } from './plants.js';

export function makeBed(col, row) {
  return {
    col, row, season: seasonOfBed(col, row),
    crop: null,        // crop id once planted
    stage: 0,          // 0 seed, 1 sprout, 2 growing, 3 ripe
    growth: 0,         // watered days banked toward the next stage
    moisture: 35,      // 0..100 soil water, carries between days
    pest: false,
    splash: 0,         // watering animation timer
    pop: 0,            // harvest / plant pop animation timer
    pour: false,       // staged frozen watering pour (screenshot scenes)
    bigPest: false,    // staged oversized pest with a PEST! tag
    tag: null,         // staged stage ribbon label, e.g. 'SEED'
    coinTag: null,     // staged harvest coin tag, e.g. '+24'
    nameTag: null,     // staged crop-name pill, e.g. 'TOMATO'
  };
}

export function makeOrders() {
  return [
    { id: 'o1', crop: 'tomato', need: 3, reward: 45, done: false, paid: false },
    { id: 'o2', crop: 'berry', need: 4, reward: 55, done: false, paid: false },
    { id: 'o3', crop: 'pumpkin', need: 2, reward: 60, done: false, paid: false },
  ];
}

export function createWorld() {
  const beds = [];
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) beds.push(makeBed(col, row));
  const seeds = {}, basket = {};
  for (const c of CROPS) { seeds[c.id] = c.seedStart; basket[c.id] = 0; }
  return {
    mode: 'title',           // title | play | festival
    paused: false,
    day: 1,
    dayTimer: 0,
    coins: START_COINS,
    water: WATER_MAX,
    score: 0,
    harvested: 0,
    tool: 'plant',
    seedId: 'tomato',
    beds,
    seeds,
    basket,
    orders: makeOrders(),
    log: ['Welcome to Seasonquilt!', 'Four seasons, one garden quilt.'],
    hoverBed: -1,
    gardenerBed: 9,          // bed the gardener stands beside
    gardenerFace: 1,
    bestCrop: '—',
    cropCounts: {},
    dusk: false,             // staged golden-hour wash; only shots.js sets it
    time: 0,
    message: '',
    messageTimer: 0,
  };
}

export function bedAt(world, col, row) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return world.beds[row * COLS + col];
}

export function logLine(world, text) {
  world.log.unshift(text);
  if (world.log.length > 5) world.log.length = 5;
}

export function flash(world, text) {
  world.message = text;
  world.messageTimer = 2.4;
}

// ---- actions: each returns a short outcome word for audio / feedback ----

export function plantBed(world, bed) {
  if (bed.pest) return 'pest';
  if (bed.crop) return 'busy';
  const crop = cropById(world.seedId);
  if (world.seeds[crop.id] <= 0) return 'noseed';
  if (world.coins < crop.seedCost) return 'nocoin';
  world.seeds[crop.id]--;
  world.coins -= crop.seedCost;
  bed.crop = crop.id;
  bed.stage = 0;
  bed.growth = 0;
  bed.pop = 0.35;
  world.gardenerBed = bed.row * COLS + bed.col;
  const home = thrivesIn(crop, bed.season.id);
  logLine(world, `Planted ${crop.name}${home ? ' — thrives in ' + bed.season.name + '!' : ''}`);
  return 'ok';
}

export function waterBed(world, bed) {
  if (world.water < WATER_PER_BED) return 'nowater';
  world.water -= WATER_PER_BED;
  bed.moisture = Math.min(100, bed.moisture + 55);
  bed.splash = 0.8;
  world.gardenerBed = bed.row * COLS + bed.col;
  return 'ok';
}

export function harvestBed(world, bed) {
  if (bed.pest) return 'pest';
  if (!bed.crop || bed.stage !== RIPE) return 'notripe';
  const crop = cropById(bed.crop);
  const value = sellValue(crop, bed.season.id);
  world.coins += value;
  world.score += value * 2;
  world.harvested++;
  world.basket[crop.id]++;
  world.cropCounts[crop.id] = (world.cropCounts[crop.id] || 0) + 1;
  if (world.cropCounts[crop.id] > (world.cropCounts[world.bestCrop] || 0)) world.bestCrop = crop.id;
  bed.crop = null; bed.stage = 0; bed.growth = 0; bed.pop = 0.35;
  logLine(world, `Harvested ${crop.name} +${value} coins`);
  checkOrders(world);
  return 'ok';
}

export function clearBed(world, bed) {
  if (bed.pest) { bed.pest = false; logLine(world, 'Shooed a pest away!'); return 'shoo'; }
  if (!bed.crop) return 'empty';
  bed.crop = null; bed.stage = 0; bed.growth = 0;
  logLine(world, 'Cleared a bed');
  return 'ok';
}

export function shooPest(world, bed) {
  bed.pest = false;
  world.score += 5;
  logLine(world, 'Pest shooed! +5 score');
  return 'shoo';
}

// Deliver a completed order from the basket for its coin reward.
export function checkOrders(world) {
  for (const o of world.orders) {
    if (!o.done && world.basket[o.crop] >= o.need) o.done = true;
  }
}

export function deliverOrder(world, order) {
  if (!order.done || order.paid) return 'no';
  if (world.basket[order.crop] < order.need) { order.done = false; return 'no'; }
  world.basket[order.crop] -= order.need;
  order.paid = true;
  world.coins += order.reward;
  world.score += order.reward;
  const crop = cropById(order.crop);
  logLine(world, `Order delivered: ${order.need} ${crop.name} +${order.reward} coins`);
  flash(world, `Order complete! +${order.reward} coins`);
  return 'ok';
}

// One day passes: watered crops grow, soil dries, the tank refills a little,
// a pest may move in, and day 28 closes the season with the festival.
export function nextDay(world) {
  if (world.mode !== 'play') return;
  for (const bed of world.beds) {
    if (bed.crop && bed.stage < RIPE && bed.moisture >= 30 && !bed.pest) {
      bed.growth++;
      const crop = cropById(bed.crop);
      let need = daysPerStage(crop);
      if (thrivesIn(crop, bed.season.id)) need = Math.max(1, need - (world.day % 2 === 0 ? 1 : 0));
      if (bed.growth >= need) { bed.stage++; bed.growth = 0; bed.pop = 0.35; }
    }
    bed.moisture = Math.max(0, bed.moisture - 22);
  }
  world.water = Math.min(WATER_MAX, world.water + 45);
  // A deterministic-ish pest visits a random grown bed some days.
  if (world.day % 3 === 1) {
    const grown = world.beds.filter((b) => b.crop && b.stage >= 1 && !b.pest);
    if (grown.length) {
      const pick = grown[(world.day * 7 + 3) % grown.length];
      pick.pest = true;
      logLine(world, 'A pest moved in! Click it to shoo.');
    }
  }
  if (world.day >= SEASON_DAYS) {
    world.mode = 'festival';
    world.score += world.coins;
    logLine(world, 'Season complete — Festival Day!');
    return;
  }
  world.day++;
  logLine(world, `Day ${world.day} dawns`);
}

export function ordersDone(world) {
  return world.orders.filter((o) => o.paid).length;
}

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;
  for (const bed of world.beds) {
    if (bed.splash > 0) bed.splash -= dt;
    if (bed.pop > 0) bed.pop -= dt;
  }
  if (world.mode === 'play' && !world.paused) {
    world.dayTimer += dt;
    if (world.dayTimer >= 26) { world.dayTimer = 0; nextDay(world); }
  }
}
