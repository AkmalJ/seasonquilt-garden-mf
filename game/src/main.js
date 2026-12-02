// SEASONQUILT main: boot the canvas, wire input, run the frame loop.
// A ?shot=N query stages a deterministic screenshot scene instead of live play.

import { VIEW_W, VIEW_H } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { drawGame } from './render.js';
import { canvasPos, bedIndexAt, handleClick, handleKey } from './input.js';
import { applyShot } from './shots.js';
import { sfxFanfare } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

let world = createWorld();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(world, shot);
window.GAME = world;

const hooks = {
  started() { /* first click leaves the title screen */ },
  restart() {
    const fresh = createWorld();
    fresh.mode = 'play';
    world = fresh;
    window.GAME = world;
  },
};

let wasFestival = false;
canvas.addEventListener('click', (event) => {
  const [x, y] = canvasPos(canvas, event);
  handleClick(world, x, y, hooks);
});
canvas.addEventListener('mousemove', (event) => {
  const [x, y] = canvasPos(canvas, event);
  world.hoverBed = bedIndexAt(x, y);
});
window.addEventListener('keydown', (event) => handleKey(world, event, hooks));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateWorld(world, dt);
  if (world.mode === 'festival' && !wasFestival) sfxFanfare();
  wasFestival = world.mode === 'festival';
  drawGame(ctx, world);
  const status = document.getElementById('status');
  if (status) status.textContent = `Day ${world.day} of 28, ${world.coins} coins, score ${world.score}, tool ${world.tool}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
