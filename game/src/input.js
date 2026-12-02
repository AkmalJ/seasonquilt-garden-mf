// SEASONQUILT input: mouse clicks on fixed zones and keyboard shortcuts.
// Zones mirror render.js exactly: tools + seeds left, beds centre,
// orders right, NEXT DAY in the HUD, title / festival buttons centred.

import {
  VIEW_W, HUD_H, BODY_Y, LEFT_W, RIGHT_X, RIGHT_W,
  GRID_X, GRID_Y, GRID_W, GRID_H, COLS, ROWS, CELL_W, CELL_H,
} from './config.js';
import { CROPS } from './plants.js';
import {
  plantBed, waterBed, harvestBed, clearBed, shooPest, deliverOrder, nextDay, flash,
} from './world.js';
import { sfxPlant, sfxWater, sfxHarvest, sfxCoin, sfxDay, sfxError, sfxShoo, toggleMute } from './audio.js';

export function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return [
    (event.clientX - rect.left) * (VIEW_W / rect.width),
    (event.clientY - rect.top) * (canvas.height / rect.height),
  ];
}

export function bedIndexAt(x, y) {
  if (x < GRID_X || y < GRID_Y || x >= GRID_X + GRID_W || y >= GRID_Y + GRID_H) return -1;
  const col = Math.floor((x - GRID_X) / CELL_W);
  const row = Math.floor((y - GRID_Y) / CELL_H);
  return row * COLS + col;
}

function ordersTop() { return BODY_Y + 162 + 12; }

export function handleClick(world, x, y, hooks) {
  if (world.mode === 'title') { world.mode = 'play'; hooks.started(); return; }
  if (world.mode === 'festival') {
    if (x > VIEW_W / 2 - 120 && x < VIEW_W / 2 + 120 && y > 492 && y < 542) hooks.restart();
    return;
  }
  if (world.paused) return;
  // NEXT DAY button in the HUD
  if (y < HUD_H && x >= 952 && x <= 1102) { nextDay(world); sfxDay(); return; }
  if (y < HUD_H) return;
  // left panel: tools
  if (x < LEFT_W) {
    for (let i = 0; i < 4; i++) {
      const ty = BODY_Y + 30 + i * 44;
      if (y >= ty && y <= ty + 38) { world.tool = ['plant', 'water', 'harvest', 'clear'][i]; return; }
    }
    // left panel: seed pouch
    const pouchY = BODY_Y + 224 + 28;
    for (let i = 0; i < CROPS.length; i++) {
      const sy = pouchY + i * 62;
      if (y >= sy && y <= sy + 56) { world.seedId = CROPS[i].id; world.tool = 'plant'; return; }
    }
    return;
  }
  // right panel: orders
  if (x >= RIGHT_X) {
    for (let i = 0; i < world.orders.length; i++) {
      const oy = ordersTop() + i * 46;
      if (y >= oy && y <= oy + 40) {
        if (deliverOrder(world, world.orders[i]) === 'ok') sfxCoin(); else sfxError();
        return;
      }
    }
    return;
  }
  // beds
  const idx = bedIndexAt(x, y);
  if (idx < 0) return;
  const bed = world.beds[idx];
  world.gardenerBed = idx;
  if (bed.pest && world.tool !== 'water') { shooPest(world, bed); sfxShoo(); return; }
  let result;
  if (world.tool === 'plant') { result = plantBed(world, bed); if (result === 'ok') sfxPlant(); }
  else if (world.tool === 'water') { result = waterBed(world, bed); if (result === 'ok') sfxWater(); }
  else if (world.tool === 'harvest') { result = harvestBed(world, bed); if (result === 'ok') { sfxHarvest(); sfxCoin(); } }
  else { result = clearBed(world, bed); if (result === 'shoo') sfxShoo(); }
  if (result === 'noseed') flash(world, 'Out of those seeds — harvest or pick another');
  else if (result === 'nocoin') flash(world, 'Not enough coins for that seed');
  else if (result === 'nowater') flash(world, 'Water tank empty — NEXT DAY refills it');
  else if (result === 'notripe') flash(world, 'Not ripe yet — water it and wait a day');
  else if (result === 'busy') flash(world, 'That bed is already planted');
  if (result && result !== 'ok' && result !== 'shoo') sfxError();
}

export function handleKey(world, event, hooks) {
  const code = event.code;
  if (code === 'KeyM') { toggleMute(); return; }
  if (world.mode === 'title' && (code === 'Enter' || code === 'Space')) { world.mode = 'play'; hooks.started(); return; }
  if (world.mode === 'festival' && code === 'Enter') { hooks.restart(); return; }
  if (world.mode !== 'play') return;
  if (code === 'KeyP') { world.paused = !world.paused; return; }
  if (world.paused) return;
  if (code === 'Digit1') world.tool = 'plant';
  else if (code === 'Digit2') world.tool = 'water';
  else if (code === 'Digit3') world.tool = 'harvest';
  else if (code === 'Digit4') world.tool = 'clear';
  else if (code === 'KeyN' || code === 'Space') { event.preventDefault(); nextDay(world); sfxDay(); }
  else if (code === 'KeyQ') {
    const i = CROPS.findIndex((c) => c.id === world.seedId);
    world.seedId = CROPS[(i + 1) % CROPS.length].id;
    world.tool = 'plant';
  }
}
