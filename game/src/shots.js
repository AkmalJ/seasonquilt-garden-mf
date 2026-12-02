// SEASONQUILT shots: deterministic staged scenes for the screenshots.
// ?shot=1 title, ?shot=2 watering mid-game, ?shot=3 harvest day,
// ?shot=4 festival results. The same staging helpers fill real beds so
// every stage of growth shows somewhere on the quilt at once.

import { CROPS } from './plants.js';
import { SEASONS } from './config.js';
import { checkOrders } from './world.js';

// [cropId, stage, moisture] per bed index (row-major, 8 x 4 = 32 beds).
const MID_GAME = [
  ['tomato', 3, 70], ['tomato', 2, 55], ['berry', 1, 40], ['tomato', 0, 62],
  ['berry', 3, 80], ['berry', 2, 48], ['frostmelon', 1, 36], ['berry', 0, 58],
  ['tomato', 1, 44], ['tomato', 3, 76], ['berry', 2, 66], ['tomato', 2, 30],
  ['pumpkin', 3, 84], ['pumpkin', 1, 52], ['berry', 3, 71], ['pumpkin', 0, 60],
  ['pumpkin', 2, 58], ['pumpkin', 3, 88], ['tomato', 1, 42], ['pumpkin', 1, 50],
  ['frostmelon', 3, 82], ['frostmelon', 2, 64], ['pumpkin', 2, 46], ['frostmelon', 0, 56],
  ['pumpkin', 0, 38], ['frostmelon', 1, 68], ['frostmelon', 3, 90], ['frostmelon', 2, 60],
  ['tomato', 2, 52], ['berry', 1, 34], ['frostmelon', 3, 78], ['pumpkin', 3, 72],
];

const HARVEST_DAY = [
  ['tomato', 3, 66], ['tomato', 3, 72], ['tomato', 2, 50], ['tomato', 3, 80],
  ['berry', 3, 74], ['berry', 3, 68], ['berry', 2, 44], ['berry', 3, 84],
  ['tomato', 3, 78], ['tomato', 1, 40], ['berry', 3, 70], ['tomato', 3, 62],
  ['pumpkin', 3, 86], ['pumpkin', 2, 54], ['berry', 3, 76], ['pumpkin', 3, 90],
  ['pumpkin', 3, 82], ['pumpkin', 3, 88], ['pumpkin', 1, 46], ['pumpkin', 2, 58],
  ['frostmelon', 3, 92], ['frostmelon', 3, 80], ['pumpkin', 3, 70], ['frostmelon', 2, 60],
  ['pumpkin', 3, 74], ['frostmelon', 3, 94], ['frostmelon', 3, 86], ['frostmelon', 1, 52],
  ['tomato', 3, 68], ['berry', 2, 48], ['frostmelon', 3, 88], ['pumpkin', 3, 84],
];

// Shot 3 staging: a mid-harvest patchwork — ripe beds beside freshly
// harvested bare soil and young replantings, so the board pattern
// reads nothing like shot 2's uniform growing field at a glance.
// A null crop is a harvested-empty bed (bare soil, moisture bar only).
const HARVEST_RUSH = [
  ['tomato', 3, 66], ['tomato', 3, 72], [null, 0, 48], ['tomato', 2, 50],
  ['berry', 3, 74], ['berry', 3, 68], ['berry', 1, 44], [null, 0, 52],
  ['tomato', 3, 78], [null, 0, 44], ['berry', 3, 70], ['tomato', 1, 40],
  ['pumpkin', 3, 86], ['pumpkin', 2, 54], ['berry', 3, 76], [null, 0, 47],
  ['pumpkin', 3, 82], [null, 0, 50], ['pumpkin', 2, 58], ['pumpkin', 1, 46],
  ['frostmelon', 3, 92], ['frostmelon', 2, 64], [null, 0, 55], ['frostmelon', 0, 52],
  ['pumpkin', 0, 38], ['frostmelon', 3, 94], ['pumpkin', 3, 86], ['frostmelon', 1, 52],
  ['tomato', 3, 68], ['berry', 2, 48], ['frostmelon', 3, 88], ['pumpkin', 3, 84],
];

function fillBeds(world, table) {
  world.beds.forEach((bed, i) => {
    const [crop, stage, moisture] = table[i % table.length];
    bed.crop = crop;
    bed.stage = stage;
    bed.moisture = moisture;
    bed.growth = 0;
    bed.pest = false;
    bed.pour = false;
    bed.bigPest = false;
    bed.tag = null;
    bed.coinTag = null;
    bed.nameTag = null;
  });
}

function setSeeds(world, counts) {
  CROPS.forEach((c, i) => { world.seeds[c.id] = counts[i]; });
}

function setBasket(world, counts) {
  CROPS.forEach((c, i) => { world.basket[c.id] = counts[i]; });
}

export function applyShot(world, shot) {
  if (shot === '1') {
    world.mode = 'title';
    fillBeds(world, HARVEST_DAY);
    world.day = 14;
    return;
  }
  if (shot === '2') {
    world.mode = 'play';
    world.day = 9;
    world.coins = 145;
    world.water = 64;
    world.score = 320;
    world.harvested = 9;
    world.tool = 'water';
    world.seedId = 'berry';
    fillBeds(world, MID_GAME);
    setSeeds(world, [4, 5, 3, 4]);
    setBasket(world, [2, 1, 0, 1]);
    world.beds[10].pour = true;              // frozen watering pour on this bed
    world.gardenerBed = 10;
    world.targetBed = 10;                    // the bed being watered (inspector)
    world.beds[21].pest = true;              // one pest to shoo…
    world.beds[21].bigPest = true;           // …drawn big, with a PEST! tag
    // stage ribbons: one labelled bed per growth stage
    world.beds[3].tag = 'SEED';
    world.beds[2].tag = 'SPROUT';
    world.beds[16].tag = 'GROWING';
    world.beds[4].tag = 'RIPE';
    // crop-name pills on unripe, pest-free beds (top-right corner clear)
    world.beds[1].nameTag = 'TOMATO';
    world.beds[5].nameTag = 'BERRY';
    world.beds[13].nameTag = 'PUMPKIN';
    world.beds[27].nameTag = 'FROSTMELON';
    world.log = ['Watered the Berry bed', 'Tomato ripened in SPRING', 'Day 9 dawns', 'A pest is near the melons!'];
    checkOrders(world);
    return;
  }
  if (shot === '3') {
    // HARVEST RUSH at dusk: a patchwork board mid-harvest (ripe beds,
    // bare harvested soil, young replantings) under a golden-hour
    // wash — deliberately a different picture from shot 2's uniform
    // growing field. cropCounts sum to `harvested`, and each crop's
    // count is its basket contents plus any delivered order of it.
    world.mode = 'play';
    world.day = 21;
    world.coins = 486;
    world.water = 82;
    world.score = 1240;
    world.harvested = 25;
    world.tool = 'harvest';
    world.seedId = 'pumpkin';
    world.dusk = true;                       // dusk wash, this scene only
    fillBeds(world, HARVEST_RUSH);
    setSeeds(world, [2, 3, 4, 2]);
    setBasket(world, [5, 6, 3, 4]);
    world.bestCrop = 'berry';
    world.cropCounts = { tomato: 8, berry: 10, pumpkin: 3, frostmelon: 4 };
    world.orders[0].done = true; world.orders[0].paid = true;
    world.orders[1].done = true; world.orders[1].paid = true;
    world.orders[2].done = true;             // ready to deliver
    world.gardenerBed = 29;
    world.targetBed = 26;                    // the bed being harvested (inspector)
    world.beds[26].pop = 0.35;
    // frozen harvest coin tags, each the bed's real sell value
    // (all three sit in the crop's home quadrant, so +50% applies)
    world.beds[0].coinTag = '+24';           // tomato in SPRING
    world.beds[26].coinTag = '+36';          // pumpkin in AUTUMN
    world.beds[20].coinTag = '+30';          // frostmelon in WINTER
    world.beds[14].pest = true;
    world.beds[14].bigPest = true;
    // crop-name pills on unripe beds (top-right corner clear)
    world.beds[3].nameTag = 'TOMATO';
    world.beds[6].nameTag = 'BERRY';
    world.beds[19].nameTag = 'PUMPKIN';
    world.beds[23].nameTag = 'FROSTMELON';
    world.log = ['Order delivered: 4 Berry +55', 'Pumpkin order ready!', 'Harvested Frostmelon +30', 'Day 21 dawns'];
    return;
  }
  if (shot === '4') {
    world.mode = 'festival';
    world.day = 28;
    world.coins = 612;
    world.water = 90;
    world.score = 2185;
    world.harvested = 41;
    world.tool = 'harvest';
    fillBeds(world, HARVEST_DAY);
    setSeeds(world, [1, 2, 2, 1]);
    setBasket(world, [3, 2, 4, 5]);
    world.bestCrop = 'pumpkin';
    world.cropCounts = { tomato: 12, berry: 10, pumpkin: 13, frostmelon: 6 };
    for (const o of world.orders) { o.done = true; o.paid = true; }
    // festival extras, derived from this scene's own state: the order
    // rewards actually collected (45 + 55 + 60) and the quadrant that
    // holds the most ripe beds in the staged field
    world.orderCoinsEarned = world.orders.reduce((a, o) => a + (o.paid ? o.reward : 0), 0);
    let bestCount = -1;
    world.bestQuadrant = SEASONS[0].name;
    for (const s of SEASONS) {
      const n = world.beds.filter((b) => b.crop && b.stage === 3 && b.season.id === s.id).length;
      if (n > bestCount) { bestCount = n; world.bestQuadrant = s.name; }
    }
    world.gardenerBed = 29;
    world.log = ['Season complete — Festival Day!', 'All 3 orders delivered!', 'Best crop: Pumpkin x13'];
    return;
  }
}
