// SEASONQUILT render: every drawing routine for the canvas game.
// Fixed zones only — HUD top, calendar under it, tools left, beds centre,
// basket / orders / log right, gardener on the path strip at the bottom.

import {
  VIEW_W, VIEW_H, HUD_H, CAL_Y, CAL_H, BODY_Y, LEFT_W, RIGHT_X, RIGHT_W,
  GRID_X, GRID_Y, GRID_W, GRID_H, COLS, ROWS, CELL_W, CELL_H, PATH_Y,
  SEASONS, TOOLS, seasonOfBed, seasonOfDay,
} from './config.js';
import { CROPS, STAGE_NAMES, RIPE, cropById, daysPerStage, thrivesIn } from './plants.js';

const FONT = "'Trebuchet MS','Segoe UI',Verdana,sans-serif";
function f(px, weight) { return `${weight || 700} ${px}px ${FONT}` }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function box(ctx, x, y, w, h, r, fill, stroke) {
  rr(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function txt(ctx, s, x, y, px, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = f(px, weight);
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function cellXY(col, row) { return [GRID_X + col * CELL_W, GRID_Y + row * CELL_H]; }

// ---------------- top HUD ----------------

export function drawHud(ctx, world) {
  ctx.fillStyle = '#22402a';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = '#18301f';
  ctx.fillRect(0, HUD_H - 3, VIEW_W, 3);
  txt(ctx, 'SEASONQUILT', 14, 24, 21, '#ffffff');
  // four season dots under the logo
  SEASONS.forEach((s, i) => {
    ctx.fillStyle = s.accent;
    ctx.beginPath(); ctx.arc(22 + i * 18, 48, 6, 0, Math.PI * 2); ctx.fill();
  });
  txt(ctx, 'One Garden · 4 Seasons', 92, 48, 10, '#bcd8c0', 'left', 400);

  const chip = (x, label, value, color) => {
    box(ctx, x, 12, 128, 38, 8, '#2e5537', '#3f7350');
    txt(ctx, label, x + 10, 24, 10, '#9fc4a8', 'left', 700);
    txt(ctx, value, x + 10, 41, 16, color || '#ffffff');
  };
  // coin chip with a drawn coin (starts at x=214 so the subtitle at x=92
  // ends well clear of it — the full "One Garden · 4 Seasons" stays visible)
  box(ctx, 214, 12, 110, 38, 8, '#2e5537', '#3f7350');
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(230, 31, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a514'; ctx.font = f(12); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('c', 230, 32);
  txt(ctx, 'COINS', 246, 24, 10, '#9fc4a8');
  txt(ctx, String(world.coins), 246, 41, 16, '#ffd94d');
  // water tank chip with a level bar
  box(ctx, 334, 12, 150, 38, 8, '#2e5537', '#3f7350');
  txt(ctx, 'WATER TANK', 344, 24, 10, '#9fc4a8');
  box(ctx, 344, 33, 96, 10, 5, '#17301f');
  box(ctx, 344, 33, Math.max(6, 96 * world.water / 100), 10, 5, '#4db2ff');
  txt(ctx, world.water + '%', 446, 39, 13, '#bfe3ff');
  chip(494, 'HARVESTED', String(world.harvested), '#ffb52e');
  chip(632, 'SCORE', String(world.score), '#ffffff');
  const season = seasonOfDay(Math.min(world.day, 28));
  box(ctx, 770, 12, 168, 38, 8, '#2e5537', season.accent);
  txt(ctx, 'DAY ' + world.day + ' / 28', 780, 24, 10, '#9fc4a8');
  txt(ctx, season.name + ' TIME', 780, 41, 15, season.accent);
  // next day button
  box(ctx, 952, 12, 150, 38, 9, '#f2a03d', '#ffd94d');
  txt(ctx, 'NEXT DAY ▸', 1027, 31, 17, '#40260a', 'center');
  txt(ctx, 'P pause · M sound', 1114, 24, 11, '#bcd8c0', 'left', 400);
  txt(ctx, world.paused ? 'PAUSED' : 'Keys 1-4 tools · N day', 1114, 41, 11, '#bcd8c0', 'left', 400);
}

// ---------------- season calendar ----------------

export function drawCalendar(ctx, world) {
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(0, CAL_Y, VIEW_W, CAL_H);
  const x0 = 8, totalW = VIEW_W - 16, cw = totalW / 28;
  for (let d = 1; d <= 28; d++) {
    const s = seasonOfDay(d);
    const x = x0 + (d - 1) * cw;
    const past = d < world.day;
    const today = d === world.day && world.mode !== 'festival';
    ctx.fillStyle = past ? shade(s.accent, -38) : s.accent;
    ctx.globalAlpha = past ? 0.55 : 0.95;
    rr(ctx, x + 1, CAL_Y + 3, cw - 2, CAL_H - 6, 4); ctx.fill();
    ctx.globalAlpha = 1;
    if (d === s.dayFrom) txt(ctx, s.short, x + cw / 2, CAL_Y + 10, 9, '#26303a', 'center', 800);
    txt(ctx, String(d), x + cw / 2, CAL_Y + 24, 13, today ? '#ffffff' : '#26303a', 'center', 800);
    // special-day markers in the cell's top-right corner, clear of the
    // centred season tag and the day number: a gold star on day 28
    // (FESTIVAL day) and a small white diamond on each season's first
    // day after spring (8 SUMMER, 15 AUTUMN, 22 WINTER, from dayFrom)
    if (d === 28) {
      const sx = x + cw - 8, sy = CAL_Y + 10;
      ctx.fillStyle = '#ffd94d';
      ctx.strokeStyle = 'rgba(38,48,58,0.6)'; ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const r = p % 2 === 0 ? 4.4 : 1.9;
        const a = -Math.PI / 2 + p * Math.PI / 5;
        const vx = sx + Math.cos(a) * r, vy = sy + Math.sin(a) * r;
        if (p === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (d === s.dayFrom && d > 1) {
      const sx = x + cw - 8, sy = CAL_Y + 10;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = 'rgba(38,48,58,0.55)'; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 3.2); ctx.lineTo(sx + 3.2, sy); ctx.lineTo(sx, sy + 3.2); ctx.lineTo(sx - 3.2, sy);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (today) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      rr(ctx, x + 1, CAL_Y + 3, cw - 2, CAL_H - 6, 4); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x + cw / 2 - 6, CAL_Y + CAL_H - 1);
      ctx.lineTo(x + cw / 2 + 6, CAL_Y + CAL_H - 1);
      ctx.lineTo(x + cw / 2, CAL_Y + CAL_H - 8);
      ctx.fill();
    }
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

// A pointed leaf drawn from its base at (x,y), extending `len` px in the
// `angle` direction with a two-curve silhouette and a centre vein line.
function leafShape(ctx, x, y, len, wid, angle, fill, vein) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (vein) {
    ctx.strokeStyle = vein; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(len - 2.5, 0); ctx.stroke();
  }
  ctx.restore();
}

// A small four-point sparkle star centred at (x,y).
function sparkleStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

// A dashed "quilt stitch" border just inside a card's edge, the dashes
// cycling through the four season colours so the craft theme shows.
function stitchBorder(ctx, x, y, w, h) {
  const inset = 7, dash = 7, step = 12;
  let n = 0;
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  const seg = (x1, y1, x2, y2) => {
    ctx.strokeStyle = SEASONS[n++ % 4].accent;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  for (let px = x + inset + 4; px + dash <= x + w - inset; px += step) seg(px, y + inset, px + dash, y + inset);
  for (let px = x + inset + 4; px + dash <= x + w - inset; px += step) seg(px, y + h - inset, px + dash, y + h - inset);
  for (let py = y + inset + 4; py + dash <= y + h - inset; py += step) seg(x + inset, py, x + inset, py + dash);
  for (let py = y + inset + 4; py + dash <= y + h - inset; py += step) seg(x + w - inset, py, x + w - inset, py + dash);
  ctx.lineCap = 'butt';
}

// ---------------- left panel: tools + seed pouch ----------------

export function drawLeftPanel(ctx, world) {
  ctx.fillStyle = '#f4ecd9';
  ctx.fillRect(0, BODY_Y, LEFT_W, VIEW_H - BODY_Y);
  ctx.fillStyle = '#e2d5b8';
  ctx.fillRect(LEFT_W - 3, BODY_Y, 3, VIEW_H - BODY_Y);
  txt(ctx, 'TOOLS', 12, BODY_Y + 16, 14, '#5a4632');
  TOOLS.forEach((tool, i) => {
    const y = BODY_Y + 30 + i * 44;
    const active = world.tool === tool.id;
    box(ctx, 10, y, LEFT_W - 20, 38, 8, active ? tool.color : '#fffaf0', active ? '#ffffff' : '#cbbd97');
    if (active) { ctx.strokeStyle = '#3a2c18'; ctx.lineWidth = 2; rr(ctx, 10, y, LEFT_W - 20, 38, 8); ctx.stroke(); }
    drawToolIcon(ctx, tool.id, 30, y + 19);
    txt(ctx, tool.name, 55, y + 19, 15, active ? '#ffffff' : '#4c3a26');
    txt(ctx, tool.key, LEFT_W - 24, y + 19, 12, active ? '#ffffff' : '#a08c62', 'center');
  });

  const pouchY = BODY_Y + 224;
  txt(ctx, 'SEED POUCH', 12, pouchY, 14, '#5a4632');
  txt(ctx, 'click a seed, then a bed', 12, pouchY + 16, 10, '#8a7452', 'left', 400);
  CROPS.forEach((crop, i) => {
    const y = pouchY + 28 + i * 62;
    const active = world.seedId === crop.id && world.tool === 'plant';
    const season = SEASONS.find((s) => s.id === crop.season);
    box(ctx, 10, y, LEFT_W - 20, 56, 8, active ? '#ffe9b0' : '#fffaf0', active ? '#f2a03d' : '#cbbd97');
    drawFruit(ctx, crop, 32, y + 22, 11);
    txt(ctx, crop.name, 50, y + 15, 14, '#4c3a26');
    txt(ctx, 'seeds x ' + world.seeds[crop.id], 50, y + 33, 12, world.seeds[crop.id] ? '#5a7a3a' : '#c0392b');
    // grow time from the crop table, right-aligned on its own band
    // between the name line and the season tag — no neighbour touches it
    txt(ctx, 'GROW ' + crop.growDays + 'D', LEFT_W - 24, y + 30, 10, '#8a7452', 'right', 800);
    txt(ctx, crop.seedCost + 'c', 50, y + 48, 11, '#a08c62', 'left', 400);
    box(ctx, 108, y + 36, 62, 15, 7, season.accent);
    txt(ctx, season.name + ' +', 139, y + 44, 9, '#26303a', 'center', 800);
  });

  const helpY = pouchY + 28 + 4 * 62 + 12;
  txt(ctx, 'HOW TO PLAY', 12, helpY, 12, '#5a4632');
  const lines = [
    '1 Plant seed in a bed',
    '2 Water it (can in hand)',
    '3 NEXT DAY grows crops',
    '4 Harvest ripe for coins',
    'Fill orders for bonuses!',
    'Click a pest to shoo it',
  ];
  lines.forEach((line, i) => txt(ctx, line, 12, helpY + 18 + i * 16, 11, '#6b5636', 'left', 400));
}

function drawToolIcon(ctx, toolId, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (toolId === 'plant') {
    ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -4); ctx.stroke();
    ctx.fillStyle = '#58b368';
    ctx.beginPath(); ctx.ellipse(-5, -6, 6, 3.4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5, -8, 6, 3.4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#79cc8a'; // upright centre leaf makes a three-leaf sprout
    ctx.beginPath(); ctx.ellipse(0, -9, 3, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (toolId === 'water') {
    drawCanShape(ctx, 0, 0, 1);
  } else if (toolId === 'harvest') {
    ctx.fillStyle = '#f2a03d';
    ctx.beginPath(); ctx.arc(0, 1, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c96510'; ctx.lineWidth = 1.2; // pumpkin ribs inside the silhouette
    for (const rx of [3.2, 5.8]) {
      ctx.beginPath(); ctx.ellipse(0, 1, rx, 7.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(-3, -2.5, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(2, -12, 7, -12); ctx.stroke();
  } else {
    ctx.strokeStyle = '#8a6844'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-7, 8); ctx.lineTo(6, -8); ctx.stroke();
    ctx.fillStyle = '#b08968';
    ctx.beginPath(); ctx.moveTo(2, -9); ctx.lineTo(10, -3); ctx.lineTo(4, 3); ctx.lineTo(-2, -3); ctx.fill();
    ctx.strokeStyle = '#d9b878'; ctx.lineWidth = 1.2; // blade edge catches the light
    ctx.beginPath(); ctx.moveTo(3.2, -7.6); ctx.lineTo(8.8, -2.8); ctx.stroke();
  }
  ctx.restore();
}

// A chunky watering can, drawn around (0,0) at the given scale — shaded
// body with a dark outline, a spout ending in a dotted rose head.
export function drawCanShape(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  // spout first (tucks behind the body), darker underside
  ctx.fillStyle = '#5b93bd';
  ctx.beginPath();
  ctx.moveTo(7, -3); ctx.lineTo(17, -10); ctx.lineTo(19.5, -5.5); ctx.lineTo(10, 3.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#41779f';
  ctx.beginPath();
  ctx.moveTo(10, 3.5); ctx.lineTo(19.5, -5.5); ctx.lineTo(18.2, -2.4); ctx.lineTo(10.4, 1); ctx.closePath(); ctx.fill();
  // body: light top band, mid body, dark base band + outline
  rr(ctx, -11, -7, 20, 15, 3);
  ctx.fillStyle = '#7fb3d9'; ctx.fill();
  ctx.fillStyle = '#a8d2ee';
  rr(ctx, -11, -7, 20, 5, 3); ctx.fill();
  ctx.fillStyle = '#5b93bd';
  rr(ctx, -11, 3.5, 20, 4.5, 3); ctx.fill();
  rr(ctx, -11, -7, 20, 15, 3);
  ctx.strokeStyle = '#35648c'; ctx.lineWidth = 1.4; ctx.stroke();
  // rose head: ellipse with sprinkle dots
  ctx.fillStyle = '#41779f';
  ctx.beginPath(); ctx.ellipse(18.6, -7.6, 3.6, 2.6, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dff2ff';
  for (const [dx, dy] of [[-1.2, -0.8], [0.8, -1.4], [0.2, 0.6], [1.8, 0.2]]) {
    ctx.beginPath(); ctx.arc(18.6 + dx, -7.6 + dy, 0.55, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#41779f'; ctx.lineWidth = 3; // handle
  ctx.beginPath(); ctx.arc(-13, 0, 5.5, Math.PI * 0.4, Math.PI * 1.6); ctx.stroke();
  ctx.strokeStyle = '#8fc3e8'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(-13, 0, 5.5, Math.PI * 0.75, Math.PI * 1.15); ctx.stroke();
  // specular streak on the body
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-4.5, -2.5, 3.1, 1.9, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// One crop fruit at (x,y) with radius r. Each crop keeps a silhouette
// that reads by shape alone: ribbed pumpkin with a curly vine, a grape
// cluster of shaded berries, a striped frost melon, a glossy tomato
// with a star calyx. Every fruit is shaded — dark base, light top,
// white specular dot — never a flat circle.
export function drawFruit(ctx, crop, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  if (crop.id === 'pumpkin') {
    // ribbed body, clipped so the rib arcs stay inside the silhouette
    ctx.beginPath(); ctx.ellipse(0, 1, r * 1.15, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fillStyle = crop.fruit; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 1, r * 1.15, r * 0.9, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(255,186,92,0.30)'; // warm mid tone under the ribs
    ctx.beginPath(); ctx.ellipse(-r * 0.16, -r * 0.1, r * 0.66, r * 0.52, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.fruitDark; ctx.globalAlpha = 0.6; ctx.lineWidth = Math.max(1.1, r * 0.14);
    for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
      ctx.beginPath(); ctx.ellipse(k * r * 1.15, 1, r * 0.34, r * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; // light top
    ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.42, r * 0.55, r * 0.3, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,50,0,0.20)'; // dark base
    ctx.beginPath(); ctx.ellipse(0, r * 0.72, r * 1.05, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = crop.fruitDark; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(0, 1, r * 1.15, r * 0.9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85; // specular
    ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.3, r * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // stem + curly vine tendril
    ctx.fillStyle = '#5da244'; ctx.fillRect(-r * 0.14, -r * 1.02, r * 0.28, r * 0.3);
    ctx.strokeStyle = '#5da244'; ctx.lineWidth = Math.max(1.1, r * 0.13);
    ctx.beginPath(); ctx.arc(r * 0.42, -r * 0.92, r * 0.26, Math.PI * 0.9, Math.PI * 2.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.62, -r * 0.92, r * 0.13, Math.PI * 1.1, Math.PI * 3.2); ctx.stroke();
    // one leaf tucked at the stem's base, tip level with the stem top
    leafShape(ctx, -r * 0.28, -r * 0.78, r * 0.44, r * 0.22, -2.55, '#5da244', '#3f7a2e');
  } else if (crop.id === 'berry') {
    // two leaves behind the cluster's top, inside the stem's own reach
    leafShape(ctx, -2, -r * 0.5, r * 0.62, r * 0.3, -2.2, '#4caf50', '#35793d');
    leafShape(ctx, 2, -r * 0.55, r * 0.55, r * 0.27, -0.9, '#58b368', '#35793d');
    // soft shadow mass behind the cluster so the berries sit in a bunch
    ctx.fillStyle = 'rgba(46,20,86,0.28)';
    ctx.beginPath(); ctx.ellipse(0, r * 0.16, r * 0.98, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    // grape-like cluster: each berry a shaded sphere with its own dot
    const berries = [[-r * 0.48, r * 0.18], [r * 0.48, r * 0.18], [-r * 0.24, -r * 0.28],
                     [r * 0.26, -r * 0.3], [0, r * 0.52], [0, -r * 0.02], [0, -r * 0.52]];
    for (const [dx, dy] of berries) {
      ctx.fillStyle = crop.fruitDark;
      ctx.beginPath(); ctx.arc(dx, dy + r * 0.1, r * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(dx, dy, r * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade(crop.fruit, 36); ctx.globalAlpha = 0.5; // soft top light
      ctx.beginPath(); ctx.ellipse(dx - r * 0.1, dy - r * 0.22, r * 0.26, r * 0.16, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(dx - r * 0.16, dy - r * 0.17, r * 0.13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#4caf50'; ctx.lineWidth = Math.max(1.1, r * 0.14); // stem
    ctx.beginPath(); ctx.moveTo(0, -r * 0.55); ctx.quadraticCurveTo(r * 0.1, -r * 0.9, r * 0.34, -r * 0.98); ctx.stroke();
  } else if (crop.id === 'frostmelon') {
    // pale melon: vertical lighter stripes clipped to the body + frost
    ctx.beginPath(); ctx.ellipse(0, 1, r * 0.85, r * 1.05, 0, 0, Math.PI * 2);
    ctx.fillStyle = crop.fruit; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 1, r * 0.85, r * 1.05, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (const k of [-0.52, 0, 0.52]) ctx.fillRect(k * r * 0.85 - r * 0.13, -r, r * 0.26, r * 2.1);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; // broad mid sheen down the left half
    ctx.beginPath(); ctx.ellipse(-r * 0.14, 0, r * 0.48, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(70,140,180,0.25)';
    ctx.beginPath(); ctx.ellipse(r * 0.2, r * 0.75, r * 0.8, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; // spherical light from the top-left
    ctx.beginPath(); ctx.ellipse(-r * 0.25, -r * 0.45, r * 0.45, r * 0.28, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; // frost crystals on the rind
    for (const [fx, fy] of [[-0.4, -0.05], [0.3, 0.15], [0.05, -0.6], [-0.15, 0.45], [0.45, -0.35]]) {
      ctx.beginPath(); ctx.arc(fx * r, fy * r, r * 0.06, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = crop.fruitDark; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 1, r * 0.85, r * 1.05, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#5aa88f'; ctx.fillRect(-r * 0.09, -r * 1.12, r * 0.18, r * 0.22); // stem
    sparkleStar(ctx, r * 0.42, -r * 0.5, r * 0.3, 'rgba(255,255,255,0.95)'); // frost glint
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.34, r * 0.11, 0, Math.PI * 2); ctx.fill();
  } else { // tomato: shaded sphere + star calyx
    ctx.fillStyle = crop.fruitDark;
    ctx.beginPath(); ctx.arc(0, 1 + r * 0.13, r * 0.95, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(0, 1, r * 0.95, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 1, r * 0.95, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(255,110,80,0.28)'; // warm mid tone bridging base and light
    ctx.beginPath(); ctx.ellipse(-r * 0.06, -r * 0.04, r * 0.64, r * 0.54, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.26)'; // light top
    ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.42, r * 0.55, r * 0.36, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,10,0,0.18)'; // shaded underside grounds the sphere
    ctx.beginPath(); ctx.ellipse(r * 0.15, r * 0.78, r * 0.7, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; // specular dot
    ctx.beginPath(); ctx.arc(-r * 0.33, -r * 0.28, r * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.55; // smaller companion glint
    ctx.beginPath(); ctx.arc(-r * 0.1, -r * 0.5, r * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // star calyx: five pointed sepals around a short stem
    ctx.fillStyle = '#3f9e4d';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.62;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.3) * r * 0.18, -r * 0.72 + Math.sin(a - 0.3) * r * 0.1);
      ctx.lineTo(Math.cos(a) * r * 0.62, -r * 0.72 + Math.sin(a) * r * 0.34);
      ctx.lineTo(Math.cos(a + 0.3) * r * 0.18, -r * 0.72 + Math.sin(a + 0.3) * r * 0.1);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#35793d'; ctx.fillRect(-r * 0.08, -r * 1.06, r * 0.16, r * 0.3);
  }
  ctx.restore();
}

// Season banner tags, drawn as their own pass AFTER the beds and weather
// (see drawGame): first-row plants and falling petals used to cross the
// banner and nibble its letters — most visibly the SPRING "S"/"P".
export function drawSeasonBanners(ctx, world) {
  for (let q = 0; q < 4; q++) {
    const s = SEASONS[q];
    const qx = GRID_X + (q % 2) * GRID_W / 2;
    const qy = GRID_Y + Math.floor(q / 2) * GRID_H / 2;
    // icon left, name left-aligned after a clear gap so no letter touches it
    box(ctx, qx + 8, qy + 7, 124, 20, 10, s.accent, '#ffffff');
    drawSeasonIcon(ctx, s.id, qx + 21, qy + 17);
    txt(ctx, s.name, qx + 36, qy + 17, 13, '#26303a', 'left', 800);
    // ripe count at the pill's right end, from real bed state. The pill
    // keeps its 124px width (first-row name tags sit just past its right
    // edge), so the label is measured and only drawn at a size that
    // leaves a clear gap after the season name — 'RIPE×n', falling back
    // to '×n' if a name ever runs long.
    if (world) {
      const ripe = world.beds.filter((b) => b.crop && b.stage === RIPE && b.season.id === s.id).length;
      ctx.font = f(13, 800);
      const nameEnd = qx + 36 + ctx.measureText(s.name).width;
      ctx.font = f(9.5, 800);
      let label = 'RIPE×' + ripe;
      if (nameEnd + 6 + ctx.measureText(label).width > qx + 126) label = '×' + ripe;
      txt(ctx, label, qx + 126, qy + 17, 9.5, '#26303a', 'right', 800);
    }
  }
}

// Low fences along the two quadrant dividers plus a little stone plaza
// where they cross. Drawn in the backdrop pass, so the beds cover the
// fences wherever a frame sits — the fences only ever show in the lawn
// gaps between beds, never over a bed, badge or label.
function drawDividerFences(ctx) {
  const dx = GRID_X + GRID_W / 2;
  const dy = GRID_Y + GRID_H / 2;
  // vertical fence: two slim rails + posts in the 8px gap between the
  // left and right quadrant bed frames, running the quilt's full height
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(dx - 3.4, GRID_Y + 4, 1.8, GRID_H - 8);
  ctx.fillRect(dx + 1.6, GRID_Y + 4, 1.8, GRID_H - 8);
  for (let y = GRID_Y + 8; y < GRID_Y + GRID_H - 10; y += 30) {
    box(ctx, dx - 2.5, y, 5, 12, 2, '#a4713e', '#7d5527');
  }
  // horizontal fence: posts + two rails in the lawn band between the
  // top and bottom bed rows (below row 1's moisture bars, above row 2's
  // season banners, which are drawn later and stay on top)
  const fy = dy - 7;
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(GRID_X + 6, fy + 3, GRID_W - 12, 2.2);
  ctx.fillRect(GRID_X + 6, fy + 9, GRID_W - 12, 2.2);
  for (let x = GRID_X + 10; x < GRID_X + GRID_W - 8; x += 34) {
    box(ctx, x, fy, 5, 15, 2, '#a4713e', '#7d5527');
  }
  // stone plaza where the fences cross: a cluster of flat grey stones
  for (const [ox, oy, r] of [[-5, -4, 5], [5, -5, 4.4], [0, 4, 5.4], [-6, 5, 3.8], [6, 5, 3.8]]) {
    ctx.fillStyle = '#9a958c';
    ctx.beginPath(); ctx.ellipse(dx + ox, dy + oy, r, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0bbb1';
    ctx.beginPath(); ctx.ellipse(dx + ox - 1, dy + oy - 1, r * 0.5, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// One signature prop per quadrant, placed only where the lawn is
// genuinely empty: spring/summer in the top band right of the banner
// pill (bed frames start 1px below their ground line, name tags 2px
// below), autumn/winter standing in an inter-bed gap of the bottom
// band, horizontally clear of every moisture bar and % pill.
function drawQuadrantDecor(ctx) {
  const topGy = GRID_Y + 22, botGy = GRID_Y + GRID_H;
  // SPRING: a blossom sprig at the quadrant's top-right corner
  {
    const x = GRID_X + 352, gy = topGy;
    ctx.strokeStyle = '#7a5636'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 2, gy); ctx.quadraticCurveTo(x - 1, gy - 9, x - 4, gy - 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 1, gy - 8); ctx.lineTo(x + 6, gy - 13); ctx.stroke();
    ctx.lineCap = 'butt';
    for (const [bx, by] of [[-4, -17], [6, -14], [-1, -10], [3, -19]]) {
      ctx.fillStyle = '#ff9ec4';
      for (let p = 0; p < 5; p++) {
        const a = p / 5 * Math.PI * 2;
        ctx.beginPath(); ctx.arc(x + bx + Math.cos(a) * 1.9, gy + by + Math.sin(a) * 1.9, 1.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(x + bx, gy + by, 0.9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,158,196,0.8)';
    ctx.beginPath(); ctx.ellipse(x - 6, gy - 1.2, 2.6, 1.2, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 6, gy - 1.6, 2.6, 1.2, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  // SUMMER: two small sunflowers at the top-right corner
  {
    const x = GRID_X + GRID_W / 2 + 352, gy = topGy;
    ctx.strokeStyle = '#3f7d33'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 4, gy); ctx.lineTo(x - 4, gy - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 5, gy); ctx.lineTo(x + 5, gy - 14); ctx.stroke();
    ctx.lineCap = 'butt';
    leafShape(ctx, x - 4, gy - 5, 6, 2.6, -0.5, '#4da75e', '#35793d');
    leafShape(ctx, x + 5, gy - 7, 6, 2.6, -2.6, '#4da75e', '#35793d');
    for (const [hx, hy, hr] of [[-4, -12, 4.5], [5, -16, 5]]) {
      ctx.fillStyle = '#ffb52e';
      for (let p = 0; p < 8; p++) {
        const a = p / 8 * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(x + hx + Math.cos(a) * hr * 0.78, gy + hy + Math.sin(a) * hr * 0.78, 2.4, 1.2, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#6e4520';
      ctx.beginPath(); ctx.arc(x + hx, gy + hy, hr * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a5f2a';
      ctx.beginPath(); ctx.arc(x + hx - 1, gy + hy - 1, 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + hx + 1.2, gy + hy + 0.8, 0.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  // AUTUMN: a tiny pumpkin pile in the bottom band's inter-bed gap
  {
    const x = GRID_X + 191, gy = botGy - 1;
    ctx.fillStyle = 'rgba(60,30,0,0.35)'; // ground shadow lifts it off the lawn
    ctx.beginPath(); ctx.ellipse(x, gy - 0.5, 13, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    const mini = (cx, cy, rx, ry) => {
      ctx.fillStyle = '#e07f24';
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(146,64,10,0.85)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(120,50,0,0.22)'; // shaded underside
      ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.55, rx * 0.8, ry * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.ellipse(cx - rx * 0.3, cy - ry * 0.35, rx * 0.4, ry * 0.26, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5da244'; ctx.fillRect(cx - 0.8, cy - ry - 1.6, 1.6, 2.2);
    };
    mini(x - 6, gy - 4.6, 5.5, 4.6);
    mini(x + 6, gy - 4.6, 5.5, 4.6);
    mini(x, gy - 11.5, 5, 4.2);
  }
  // WINTER: a tiny snowman in the bottom band's inter-bed gap
  {
    const x = GRID_X + GRID_W / 2 + 190, gy = botGy;
    ctx.strokeStyle = '#7a5636'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 5, gy - 11); ctx.lineTo(x - 7, gy - 14.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 5, gy - 11); ctx.lineTo(x + 7, gy - 13.5); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, gy - 6, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dceefc';
    ctx.beginPath(); ctx.ellipse(x + 2, gy - 3.4, 4.6, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, gy - 16.5, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(x - 4.4, gy - 13.4, 8.8, 2.2); // scarf
    ctx.fillStyle = '#26303a';
    ctx.beginPath(); ctx.arc(x - 1.6, gy - 17.6, 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 1.6, gy - 17.6, 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, gy - 7.5, 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f07f2e';
    ctx.beginPath(); ctx.moveTo(x + 1, gy - 15.8); ctx.lineTo(x + 5.4, gy - 14.9); ctx.lineTo(x + 1, gy - 14.2); ctx.closePath(); ctx.fill();
  }
}

// ---------------- the quilt of beds ----------------

export function drawQuiltBackdrop(ctx, world) {
  // four season quadrant lawns
  for (let q = 0; q < 4; q++) {
    const s = SEASONS[q];
    const qx = GRID_X + (q % 2) * GRID_W / 2;
    const qy = GRID_Y + Math.floor(q / 2) * GRID_H / 2;
    ctx.fillStyle = s.grass;
    ctx.fillRect(qx, qy, GRID_W / 2, GRID_H / 2);
    ctx.fillStyle = s.grassDark; // mow stripes
    for (let i = 0; i < 4; i++) if (i % 2 === 0) ctx.fillRect(qx, qy + i * GRID_H / 8, GRID_W / 2, GRID_H / 8);
    ctx.globalAlpha = 0.16; // season tint wash so the four quadrants can never blur together
    ctx.fillStyle = s.accent;
    ctx.fillRect(qx, qy, GRID_W / 2, GRID_H / 2);
    ctx.globalAlpha = 1;
    drawQuadrantTexture(ctx, s, qx, qy);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
    ctx.strokeRect(qx + 1, qy + 1, GRID_W / 2 - 2, GRID_H / 2 - 2);
  }
  drawDividerFences(ctx);
  drawQuadrantDecor(ctx);
  // stitching cross in the middle of the quilt
  ctx.strokeStyle = 'rgba(38,48,58,0.35)'; ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(GRID_X + GRID_W / 2, GRID_Y); ctx.lineTo(GRID_X + GRID_W / 2, GRID_Y + GRID_H);
  ctx.moveTo(GRID_X, GRID_Y + GRID_H / 2); ctx.lineTo(GRID_X + GRID_W, GRID_Y + GRID_H / 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

// Subtle ground texture inside one quadrant: deterministic speckles in
// the lawn's own character. This runs in the backdrop pass, before the
// beds are drawn over it, so it can never touch a bed, badge or label.
function drawQuadrantTexture(ctx, s, qx, qy) {
  const qw = GRID_W / 2, qh = GRID_H / 2;
  // faint patchwork stitch grid along the cell boundaries: dashed
  // lines in the lawn gaps between bed frames, so the quadrant ground
  // reads as stitched quilt cloth. Very low alpha on purpose — texture,
  // not noise; the beds are drawn over almost all of it anyway.
  ctx.save();
  ctx.strokeStyle = 'rgba(38,48,58,0.10)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  for (let k = 1; k < COLS / 2; k++) {
    const lx = qx + k * CELL_W;
    ctx.moveTo(lx, qy + 3); ctx.lineTo(lx, qy + qh - 3);
  }
  const ly = qy + CELL_H;
  ctx.moveTo(qx + 3, ly); ctx.lineTo(qx + qw - 3, ly);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  for (let i = 0; i < 46; i++) {
    const seedA = i * 97.7 + qx * 0.37 + qy * 1.13;
    const px = qx + 8 + ((seedA * 13.7) % (qw - 16));
    const py = qy + 8 + ((seedA * 7.9) % (qh - 16));
    if (s.id === 'spring') {
      if (i % 3 === 0) { // tiny five-dot flower
        ctx.fillStyle = i % 6 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(255,120,175,0.7)';
        for (let p = 0; p < 4; p++) {
          const a = p * Math.PI / 2 + 0.4;
          ctx.beginPath(); ctx.arc(px + Math.cos(a) * 2.2, py + Math.sin(a) * 2.2, 1.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,217,77,0.9)';
        ctx.beginPath(); ctx.arc(px, py, 1.1, 0, Math.PI * 2); ctx.fill();
      } else { // grass tuft: three short strokes
        ctx.strokeStyle = 'rgba(46,110,40,0.55)'; ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px - 2.4, py + 2); ctx.lineTo(px - 3, py - 2.6);
        ctx.moveTo(px, py + 2); ctx.lineTo(px, py - 3.4);
        ctx.moveTo(px + 2.4, py + 2); ctx.lineTo(px + 3, py - 2.6);
        ctx.stroke();
      }
    } else if (s.id === 'summer') {
      if (i % 4 === 0) sparkleStar(ctx, px, py, 3.6, 'rgba(255,230,130,0.75)');
      else {
        ctx.fillStyle = 'rgba(255,220,110,0.55)';
        ctx.beginPath(); ctx.arc(px, py, 1.7, 0, Math.PI * 2); ctx.fill();
      }
    } else if (s.id === 'autumn') {
      // leaf-pile speckles: two small rotated leaves in warm tones
      ctx.fillStyle = i % 2 ? 'rgba(160,90,20,0.5)' : 'rgba(230,140,50,0.55)';
      ctx.beginPath(); ctx.ellipse(px, py, 3.6, 2.1, seedA, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(120,64,16,0.45)';
      ctx.beginPath(); ctx.ellipse(px + 3.4, py + 2.2, 2.7, 1.6, seedA + 1, 0, Math.PI * 2); ctx.fill();
    } else {
      if (i % 4 === 0) { // pale snow drift
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.ellipse(px, py, 7.5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.arc(px, py, 1.5, 0, Math.PI * 2); ctx.fill();
        if (i % 5 === 0) sparkleStar(ctx, px + 5, py - 3, 3, 'rgba(255,255,255,0.85)');
      }
    }
  }
}

function drawSeasonIcon(ctx, id, x, y) {
  ctx.save(); ctx.translate(x, y);
  if (id === 'spring') {
    ctx.fillStyle = '#ff6fa5';
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 4.4, Math.sin(a) * 4.4, 3.2, 2.2, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'summer') {
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffb52e'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); ctx.lineTo(Math.cos(a) * 8.6, Math.sin(a) * 8.6); ctx.stroke();
    }
  } else if (id === 'autumn') {
    ctx.fillStyle = '#f07f2e';
    ctx.beginPath(); ctx.ellipse(0, 0, 6.4, 4, 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c96510'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(3, -3); ctx.lineTo(7, -7); ctx.stroke();
  } else {
    ctx.strokeStyle = '#4d9fd6'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * -7, Math.sin(a) * -7); ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); ctx.stroke();
    }
  }
  ctx.restore();
}

// One plant at bed centre (x,y), sized by its growth stage. Every stage
// is layered shape work: a soft ground shadow, a curved tapered stem,
// pointed two-tone leaves with centre veins, and — when ripe — shaded
// fruit with a sparkle, so the four stages never blur together.
export function drawPlant(ctx, bed, cx, cy) {
  const crop = cropById(bed.crop);
  const stage = bed.stage;
  const pop = (bed.pop > 0 ? 1 + bed.pop * 0.5 : 1) * 1.3;
  const leafDark = shade(crop.leaf, -34);
  const leafLight = shade(crop.leaf, 30);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  if (stage === 0) {
    // broad soil mound with three big pale seed dots resting on it —
    // sized to read at thumbnail scale, never as an empty bed
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(0, 22, 21, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a97e50';
    ctx.beginPath(); ctx.ellipse(0, 16.5, 21, 7.5, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6844';
    ctx.beginPath(); ctx.ellipse(0, 17, 21, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    for (const dx of [-12, 0, 12]) {
      ctx.fillStyle = '#e2c184';
      ctx.beginPath(); ctx.ellipse(dx, 13.2, 6.2, 4.4, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7ead0';
      ctx.beginPath(); ctx.ellipse(dx - 1.6, 11.8, 2.4, 1.5, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    // soil speckles pressed into the mound's dark band
    ctx.fillStyle = 'rgba(90,60,30,0.5)';
    for (const [sx2, sy2] of [[-16, 18], [7, 19.5], [17, 17]]) {
      ctx.beginPath(); ctx.arc(sx2, sy2, 1.2, 0, Math.PI * 2); ctx.fill();
    }
    // caption floats above the mound, mid-soil: at the plant's scale it
    // used to sit at local y=34, which lands in the bed's moisture-bar
    // band (bar + % pill are drawn after the plant and buried all but a
    // sliver of the word) — up here nothing else draws over it
    txt(ctx, 'seed', 0, 0, 9, '#e8dcc0', 'center', 400);
  } else if (stage === 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(0, 23, 13, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    // tapered curved stem: wide dark pass, thinner light pass offset
    ctx.strokeStyle = leafDark; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 21); ctx.quadraticCurveTo(2.5, 8, 0, -3); ctx.stroke();
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-0.8, 20); ctx.quadraticCurveTo(1.4, 8, -0.4, -2); ctx.stroke();
    ctx.lineCap = 'butt';
    // two pointed leaves with veins, dark under / light over
    leafShape(ctx, -1, -2, 18, 6, -2.5, leafDark, leafDark);
    leafShape(ctx, 1, -3, 18, 6, -0.62, crop.leaf, leafDark);
    leafShape(ctx, -1, -2, 15, 5, -2.5, leafLight, leafDark);
    leafShape(ctx, 0, -4, 13, 4.8, -1.5, leafLight, leafDark); // centre leaf stands upright
  } else if (stage === 2) {
    ctx.fillStyle = 'rgba(0,0,0,0.17)';
    ctx.beginPath(); ctx.ellipse(0, 25, 19, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = leafDark; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 23); ctx.quadraticCurveTo(-3, 0, 1, -21); ctx.stroke();
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-1.2, 22); ctx.quadraticCurveTo(-3.6, 0, 0.2, -20); ctx.stroke();
    ctx.lineCap = 'butt';
    // bushier: back leaves dark, front leaves light, all pointed+veined
    leafShape(ctx, -2, -6, 19, 9.2, -2.85, leafDark, leafDark);
    leafShape(ctx, 0, -13, 20, 9.6, -0.3, leafDark, leafDark);
    leafShape(ctx, -1, -19, 16, 8, -2.2, crop.leaf, leafDark);
    leafShape(ctx, 1, -22, 15, 7.8, -0.85, crop.leaf, leafDark);
    leafShape(ctx, 0, -10, 14, 7, -1.5, leafLight, leafDark);
    leafShape(ctx, 2, -3, 13, 6.4, -0.35, leafLight, leafDark); // low front leaf fills the bush
    // an extra mid pair so the growing bush reads fuller on both sides
    leafShape(ctx, -2, -15, 15, 7.4, -2.62, leafLight, leafDark);
    leafShape(ctx, 2, -19, 14, 7, -0.52, leafLight, leafDark);
    // three small buds in the crop's fruit colour
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(9, -9, 2.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-10, -16, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-4, -25, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.8;
    drawFruit(ctx, crop, 6, -13, 6.5);
    ctx.globalAlpha = 1;
  } else {
    // ripe: full layered bush — dark leaf mass behind, light leaves in
    // front, three shaded fruits and a sparkle on the top fruit
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 27, 23, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = leafDark; ctx.lineWidth = 6.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 25); ctx.quadraticCurveTo(-3, 0, 1, -25); ctx.stroke();
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.moveTo(-1.4, 24); ctx.quadraticCurveTo(-3.8, 0, 0.2, -24); ctx.stroke();
    ctx.lineCap = 'butt';
    leafShape(ctx, -2, -4, 23, 11.5, -2.8, leafDark, leafDark);
    leafShape(ctx, 1, -12, 24, 11.8, -0.32, leafDark, leafDark);
    leafShape(ctx, -1, -20, 19, 9.6, -2.25, leafDark, leafDark);
    leafShape(ctx, 1, -25, 18, 9.2, -0.8, leafDark, leafDark);
    leafShape(ctx, -3, -8, 18, 8.6, -2.45, crop.leaf, leafDark);
    leafShape(ctx, 2, -17, 17, 8.4, -0.55, crop.leaf, leafDark);
    leafShape(ctx, 0, -13, 14, 7.2, -1.5, leafLight, leafDark);
    leafShape(ctx, -3, -1, 15, 7.4, -2.95, leafLight, leafDark); // bright skirt leaves at the base
    leafShape(ctx, 3, -5, 14, 7, -0.2, leafLight, leafDark);
    // fuller clusters cupping the two side fruits
    leafShape(ctx, -13, -11, 16, 8.2, -2.7, leafLight, leafDark);
    leafShape(ctx, 14, -23, 16, 8.2, -0.45, leafLight, leafDark);
    drawFruit(ctx, crop, -11, -6, 10.5);
    drawFruit(ctx, crop, 12, -18, 10.5);
    drawFruit(ctx, crop, 0, -30, 9.5);
    sparkleStar(ctx, 17, -27, 5.5, '#fff6b0');
  }
  ctx.restore();
  // NOTE: the READY! badge is NOT drawn here — drawBeds stamps every
  // badge in a final pass after all plants, so no fruit can cover one.
}

function drawPest(ctx, x, y, t, scale) {
  const wig = Math.sin(t * 9 + x) * 1.6;
  ctx.save(); ctx.translate(x + wig, y);
  if (scale) ctx.scale(scale, scale);
  ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 2;
  for (const s of [-1, 1]) for (const dy of [-4, 0, 4]) {
    ctx.beginPath(); ctx.moveTo(s * 6, dy); ctx.lineTo(s * 11, dy + 3); ctx.stroke();
  }
  ctx.fillStyle = '#795548';
  ctx.beginPath(); ctx.ellipse(0, 0, 8.5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4e342e';
  ctx.beginPath(); ctx.arc(6, -1, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(7.4, -2.2, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff8a80';
  ctx.beginPath(); ctx.arc(-4, -2, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// A frozen watering pour staged on one bed: a tilted can at the bed's
// top-left, a fat arc of droplets falling to the soil, splash rings on
// the soil and a "+55 MOISTURE" pill along the bed's bottom. Drawn every
// frame while bed.pour is set, so a still screenshot always shows it.
function drawPour(ctx, x, y) {
  const cxp = x + CELL_W / 2;
  // splash rings on the soil where the water lands
  ctx.strokeStyle = 'rgba(140,210,255,0.95)';
  for (const [rx, lw] of [[13, 3], [22, 2.4], [31, 1.8]]) {
    ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(cxp + 6, y + 88, rx, rx * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // droplet arc: quadratic curve from the can's spout tip to the soil
  const sx = x + 47, sy = y + 47, ex = cxp + 6, ey = y + 86;
  const mx = (sx + ex) / 2 + 4, my = Math.min(sy, ey) - 16;
  ctx.fillStyle = '#4db2ff';
  for (let d = 0; d < 15; d++) {
    const t = d / 14;
    const px = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * ex;
    const py = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ey;
    ctx.beginPath(); ctx.arc(px, py, 3.1 - t * 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8fd0ff';
  }
  // the can itself, tilted nose-down over the bed
  ctx.save();
  ctx.translate(x + 24, y + 46); ctx.rotate(-0.32);
  drawCanShape(ctx, 0, 0, 1.55);
  ctx.restore();
  // moisture tag pill along the bottom, above the moisture bar
  box(ctx, x + 3, y + CELL_H - 48, 88, 15, 7, '#1d5f9e', '#bfe3ff');
  txt(ctx, '+55 MOISTURE', x + CELL_W / 2, y + CELL_H - 40.5, 9.5, '#ffffff', 'center', 800);
}

export function drawBeds(ctx, world) {
  world.beds.forEach((bed, i) => {
    const [x, y] = cellXY(bed.col, bed.row);
    const season = bed.season;
    const wet = bed.moisture >= 45;
    // wooden plank frame with corner pegs around the soil
    box(ctx, x + 4, y + 23, CELL_W - 8, CELL_H - 44, 10, '#a4713e', '#7d5527');
    box(ctx, x + 6.5, y + 25.5, CELL_W - 13, 5, 3, '#c08d4e');
    // plank shading: bottom plank in shade, left edge lit, right edge dark
    box(ctx, x + 6.5, y + CELL_H - 26.5, CELL_W - 13, 5, 3, '#8a5a2e');
    ctx.fillStyle = 'rgba(255,235,200,0.20)';
    ctx.fillRect(x + 7, y + 31, 3, CELL_H - 62);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + CELL_W - 10, y + 31, 3, CELL_H - 62);
    // wood grain dashes along the frame's top plank
    ctx.fillStyle = 'rgba(90,58,26,0.5)';
    for (const gx of [16, 38, 62]) ctx.fillRect(x + gx, y + 27.6, 9, 1.4);
    ctx.fillStyle = '#7d5527';
    for (const [px2, py2] of [[x + 9, y + 28], [x + CELL_W - 9, y + 28], [x + 9, y + CELL_H - 26], [x + CELL_W - 9, y + CELL_H - 26]]) {
      ctx.beginPath(); ctx.arc(px2, py2, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9b878';
      ctx.beginPath(); ctx.arc(px2 - 0.8, py2 - 0.8, 1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7d5527';
    }
    // soil with horizontal furrow stripes (alternating light/dark bands)
    box(ctx, x + 10, y + 29, CELL_W - 20, CELL_H - 56, 7, wet ? season.soilWet : season.soil, 'rgba(38,30,20,0.4)');
    ctx.save();
    rr(ctx, x + 10, y + 29, CELL_W - 20, CELL_H - 56, 7); ctx.clip();
    for (let band = 0; band < 6; band++) {
      ctx.fillStyle = band % 2 ? 'rgba(0,0,0,0.13)' : 'rgba(255,235,200,0.08)';
      ctx.fillRect(x + 10, y + 29 + band * 14, CELL_W - 20, 8);
      ctx.fillStyle = 'rgba(255,240,210,0.14)'; // ridge top catches the light
      ctx.fillRect(x + 10, y + 30 + band * 14, CELL_W - 20, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.20)'; // furrow shadow line
      ctx.fillRect(x + 10, y + 36 + band * 14, CELL_W - 20, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; // soft falloff under the shadow
      ctx.fillRect(x + 10, y + 38 + band * 14, CELL_W - 20, 2);
    }
    if (wet) {
      // glossy wet sheen: a soft diagonal light band across the soil
      ctx.fillStyle = 'rgba(190,225,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + CELL_H - 27); ctx.lineTo(x + 52, y + 29);
      ctx.lineTo(x + 70, y + 29); ctx.lineTo(x + 34, y + CELL_H - 27);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      ctx.fillRect(x + 12, y + 31, CELL_W - 24, 3);
    }
    ctx.restore();
    // tiny soil pebbles in the corners, clear of the plant and the bars
    ctx.fillStyle = 'rgba(40,26,14,0.35)';
    for (const [sx2, sy2] of [[17, 38], [CELL_W - 30, 36], [19, CELL_H - 38], [CELL_W - 21, CELL_H - 40]]) {
      ctx.beginPath(); ctx.arc(x + sx2, y + sy2, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    if (bed.crop) drawPlant(ctx, bed, x + CELL_W / 2, y + CELL_H / 2 + 8);
    else txt(ctx, 'empty bed', x + CELL_W / 2, y + CELL_H / 2 + 6, 11, 'rgba(255,255,255,0.6)', 'center', 400);
    // ripe crops sparkle so a full bed reads at a glance
    if (bed.crop && bed.stage === 3) {
      ctx.fillStyle = '#fff3a0';
      for (let sp = 0; sp < 3; sp++) {
        const sx = x + CELL_W / 2 + 6 + ((sp * 23 + i * 11) % 30);
        const sy = y + 34 + ((sp * 17 + i * 7) % 30);
        const tw = 2 + 1.6 * Math.abs(Math.sin(world.time * 3 + sp * 1.7 + i));
        ctx.beginPath();
        ctx.moveTo(sx, sy - tw * 2); ctx.lineTo(sx + tw, sy); ctx.lineTo(sx, sy + tw * 2); ctx.lineTo(sx - tw, sy);
        ctx.fill();
      }
    }
    // growth progress: a thin second bar on the bed frame's bottom-right
    // plank (the ★ home text owns the left of that plank) — the fraction
    // of the road to ripe already travelled, from the bed's real stage
    // plus the watered days it has banked toward the next one
    if (bed.crop) {
      const prog = Math.min(1, (bed.stage + bed.growth / daysPerStage(cropById(bed.crop))) / (RIPE + 1));
      box(ctx, x + 50, y + CELL_H - 27, 38, 5, 2.5, 'rgba(20,26,32,0.55)');
      if (prog > 0) box(ctx, x + 50, y + CELL_H - 27, Math.max(3, 38 * prog), 5, 2.5, bed.stage === RIPE ? '#ffd94d' : '#8bc34a');
    }
    // moisture bar — planted beds also get a numeric % pill beside it
    const barW = bed.crop ? 44 : CELL_W - 20;
    box(ctx, x + 10, y + CELL_H - 17, barW, 8, 4, 'rgba(20,26,32,0.65)');
    box(ctx, x + 10, y + CELL_H - 17, Math.max(4, barW * bed.moisture / 100), 8, 4, bed.moisture < 30 ? '#ff7043' : '#4db2ff');
    if (bed.crop) {
      box(ctx, x + 58, y + CELL_H - 19, 30, 12, 6, 'rgba(20,26,32,0.65)');
      txt(ctx, Math.round(bed.moisture) + '%', x + 73, y + CELL_H - 13, 10, '#bfe3ff', 'center', 800);
    }
    // thirsty marker: a plump droplet with a glint + alert mark, shown
    // on any planted bed under 35% moisture
    if (bed.crop && bed.moisture < 35) {
      const dxp = x + CELL_W - 15, dyp = y + 30;
      ctx.fillStyle = '#2f9be8';
      ctx.beginPath();
      ctx.moveTo(dxp, dyp);
      ctx.quadraticCurveTo(dxp + 6.5, dyp + 9, dxp + 5.2, dyp + 13.5);
      ctx.quadraticCurveTo(dxp + 3.4, dyp + 18.5, dxp, dyp + 18.5);
      ctx.quadraticCurveTo(dxp - 3.4, dyp + 18.5, dxp - 5.2, dyp + 13.5);
      ctx.quadraticCurveTo(dxp - 6.5, dyp + 9, dxp, dyp);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(dxp - 2, dyp + 12.5, 1.7, 0, Math.PI * 2); ctx.fill();
      txt(ctx, '!', dxp, y + 60, 13, '#ff7043', 'center', 800);
    }
    if (bed.crop && thrivesIn(cropById(bed.crop), season.id)) {
      txt(ctx, '★ home', x + 27, y + CELL_H - 27, 10, '#ffe082', 'center', 800);
    }
    if (bed.pest && bed.bigPest) {
      // staged pest: oversized bug on the plant + a red PEST! tag in the
      // bed's top-right corner, clear of the READY badge (top-left).
      // Sized and centred so even its legs stay inside the soil: at
      // scale 2.0 around x+CELL_W/2+8 the widest leg tip lands at
      // +78.6, inside the soil's right edge (+84).
      drawPest(ctx, x + CELL_W / 2 + 8, y + 58, world.time, 2.0);
      // on a ripe bed the READY badge owns the top strip, so the PEST!
      // tag drops to the bottom-right, above the moisture bar instead
      const pestTagY = bed.stage === 3 ? y + CELL_H - 48 : y + 30;
      box(ctx, x + CELL_W - 62, pestTagY, 54, 16, 8, '#d63a2f', '#ffffff');
      txt(ctx, 'PEST!', x + CELL_W - 35, pestTagY + 8, 10, '#ffffff', 'center', 800);
    } else if (bed.pest) drawPest(ctx, x + CELL_W - 20, y + CELL_H - 34, world.time);
    // staged frozen watering pour: can, droplet arc, splash rings, tag
    if (bed.pour) drawPour(ctx, x, y);
    // (the staged stage ribbon is stamped in the final pass below,
    // together with the READY badges, so nothing can draw over it)
    // staged crop-name tag: a small dark pill in the bed's top-right
    // corner (staged beds are picked unripe and pest-free, so the corner
    // is always clear of READY badges, PEST tags and thirsty drops)
    if (bed.nameTag) {
      ctx.font = f(9, 800);
      const nw = ctx.measureText(bed.nameTag).width + 12;
      box(ctx, x + CELL_W - nw - 5, y + 24, nw, 13, 6, 'rgba(38,48,58,0.88)');
      txt(ctx, bed.nameTag, x + CELL_W - nw / 2 - 5, y + 30.5, 9, '#ffe082', 'center', 800);
    }
    // staged harvest coin tag, gold pill on the bed's right side below
    // the READY badge (top-left) and clear of the plant's top fruit
    if (bed.coinTag) {
      box(ctx, x + CELL_W - 50, y + 60, 44, 17, 8, '#ffd94d', '#ffffff');
      ctx.fillStyle = '#d9a514'; ctx.beginPath(); ctx.arc(x + CELL_W - 41, y + 68.5, 5, 0, Math.PI * 2); ctx.fill();
      txt(ctx, bed.coinTag, x + CELL_W - 24, y + 68.5, 11, '#6b4e00', 'center', 800);
    }
    // watering splash: droplets + rings while the splash timer runs
    if (bed.splash > 0) {
      const cxp = x + CELL_W / 2, cyp = y + 44;
      ctx.strokeStyle = 'rgba(120,200,255,0.9)'; ctx.lineWidth = 2.4;
      const rad = Math.max(0.5, (0.8 - bed.splash) * 34);
      ctx.beginPath(); ctx.ellipse(cxp, y + CELL_H - 26, rad, rad * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#7ecbff';
      for (let d = 0; d < 7; d++) {
        const dx = cxp + Math.sin(d * 2.4 + world.time * 30) * 16;
        const dy = cyp + ((world.time * 260 + d * 17) % 42);
        ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    // hover outline
    if (world.hoverBed === i && world.mode === 'play') {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      rr(ctx, x + 4, y + 22, CELL_W - 8, CELL_H - 30, 10); ctx.stroke();
    }
  });
}

// Stage badges and ribbons, stamped as their own pass: drawGame calls
// this AFTER the weather particles, so badges are the topmost bed
// element in every frame — no fruit, pest, pour or drifting petal /
// spark / leaf / snowflake can ever cover a READY! badge or a ribbon.
export function drawBedBadges(ctx, world) {
  world.beds.forEach((bed) => {
    if (!bed.crop) return;
    const [x, y] = cellXY(bed.col, bed.row);
    const cx = x + CELL_W / 2, cy = y + CELL_H / 2 + 8;
    if (bed.stage === RIPE) {
      // badge in the bed's top-left corner, clear of the quadrant banner
      box(ctx, cx - 38, cy - 47, 46, 14, 7, '#ffd94d', '#ffffff');
      txt(ctx, 'READY!', cx - 15, cy - 40, 9, '#6b4e00', 'center', 800);
    }
    if (bed.tag) {
      box(ctx, cx - 30, y + CELL_H - 48, 60, 14, 7, '#22402a', '#ffd94d');
      txt(ctx, bed.tag, cx, y + CELL_H - 41, 9, '#ffffff', 'center', 800);
    }
  });
}

// Weather particles: each quadrant runs its own weather at the same time.
export function drawParticles(ctx, world) {
  for (let q = 0; q < 4; q++) {
    const s = SEASONS[q];
    const qx = GRID_X + (q % 2) * GRID_W / 2;
    const qy = GRID_Y + Math.floor(q / 2) * GRID_H / 2;
    const qw = GRID_W / 2, qh = GRID_H / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(qx, qy, qw, qh); ctx.clip();
    for (let i = 0; i < 21; i++) {
      const seedA = i * 67.3 + q * 131.7;
      const px = qx + ((seedA * 7.1) % qw);
      const fall = (world.time * (14 + (i % 4) * 5) + seedA * 3) % (qh + 24) - 12;
      const py = qy + fall;
      const sway = Math.sin(world.time * 1.7 + seedA) * 9;
      if (s.particle === 'petal') {
        ctx.fillStyle = 'rgba(255,150,190,0.85)';
        ctx.beginPath(); ctx.ellipse(px + sway, py, 4.6, 2.8, world.time + seedA, 0, Math.PI * 2); ctx.fill();
      } else if (s.particle === 'spark') {
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(world.time * 2.4 + seedA));
        ctx.fillStyle = `rgba(255,205,60,${tw})`;
        ctx.beginPath(); ctx.arc(px + sway * 0.3, py, 2.8, 0, Math.PI * 2); ctx.fill();
      } else if (s.particle === 'leaf') {
        ctx.fillStyle = 'rgba(240,127,46,0.85)';
        ctx.beginPath(); ctx.ellipse(px + sway, py, 5.2, 3.1, world.time * 1.4 + seedA, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath(); ctx.arc(px + sway * 0.5, py, 2.9, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
  // two butterflies drift over the spring and summer quadrants
  for (const q of [0, 1]) {
    const qx = GRID_X + q * GRID_W / 2, qy = GRID_Y;
    const bx = qx + 90 + ((world.time * (26 + q * 9) + q * 210) % (GRID_W / 2 - 150));
    const by = qy + 66 + Math.sin(world.time * 1.9 + q * 2.4) * 22;
    const flap = Math.abs(Math.sin(world.time * 11 + q));
    ctx.fillStyle = q === 0 ? '#ff6fa5' : '#b388ff';
    ctx.beginPath(); ctx.ellipse(bx - 4 - flap * 2, by, 5.5, 3.6, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(bx + 4 + flap * 2, by, 5.5, 3.6, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26303a'; ctx.fillRect(bx - 1, by - 4, 2, 8);
  }
}

// ---------------- gardener + scarecrow + bee ----------------

// Path-strip props, drawn in the strip's empty stretches with tiny name
// labels underneath. `gy` is the ground line they stand on.
function drawWheelbarrow(ctx, cx, gy) {
  // soil heap with a sprout, peeking over the tray rim
  ctx.fillStyle = '#6e5233';
  ctx.beginPath(); ctx.ellipse(cx - 2, gy - 24, 17, 6, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 2, gy - 27); ctx.lineTo(cx - 2, gy - 32); ctx.stroke();
  ctx.fillStyle = '#58b368';
  ctx.beginPath(); ctx.ellipse(cx - 6, gy - 33, 4.6, 2.4, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 2, gy - 34, 4.6, 2.4, 0.5, 0, Math.PI * 2); ctx.fill();
  // tray: green trapezoid with a light rim and a dark base band
  ctx.fillStyle = '#3f7d44';
  ctx.beginPath();
  ctx.moveTo(cx - 26, gy - 24); ctx.lineTo(cx + 26, gy - 24);
  ctx.lineTo(cx + 17, gy - 10); ctx.lineTo(cx - 17, gy - 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#58b368'; ctx.fillRect(cx - 26, gy - 26, 52, 4);
  ctx.fillStyle = '#2f5d33'; ctx.fillRect(cx - 17, gy - 13, 34, 3);
  // handles + legs + wheel
  ctx.strokeStyle = '#7a5636'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 24, gy - 16); ctx.lineTo(cx - 33, gy - 11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 18, gy - 10); ctx.lineTo(cx + 24, gy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 12, gy - 10); ctx.lineTo(cx - 16, gy); ctx.stroke();
  ctx.fillStyle = '#37474f';
  ctx.beginPath(); ctx.arc(cx + 24, gy - 2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(cx + 24, gy - 2, 2.6, 0, Math.PI * 2); ctx.fill();
}

function drawBeehive(ctx, cx, gy) {
  // three stacked golden tiers, each with a shade band, under a roof arc
  const tiers = [[40, 11], [46, 11], [50, 11]];
  tiers.forEach(([w, h], i) => {
    const ty = gy - 33 + i * 11;
    box(ctx, cx - w / 2, ty, w, h, 5, '#f2c14e', '#d9a92f');
    ctx.fillStyle = '#d9a92f'; ctx.fillRect(cx - w / 2 + 3, ty + h - 3.4, w - 6, 2.2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(cx - w / 2 + 3, ty + 1.6, w - 6, 2);
  });
  ctx.fillStyle = '#d9a92f';
  ctx.beginPath(); ctx.ellipse(cx, gy - 33, 21, 6, 0, Math.PI, Math.PI * 2); ctx.fill();
  // entrance hole in the bottom tier + two bees on duty
  ctx.fillStyle = '#5a4632';
  ctx.beginPath(); ctx.ellipse(cx, gy - 5.5, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  for (const [bx, by] of [[cx - 32, gy - 30], [cx + 31, gy - 20]]) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.ellipse(bx, by, 3.6, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26303a'; ctx.fillRect(bx - 0.8, by - 2.8, 1.6, 5.6);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(bx, by - 4.4, 3, 1.6, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCompost(ctx, cx, gy) {
  // leafy heap spilling over the rim: browns and greens in layers
  ctx.fillStyle = '#7a9a3d';
  ctx.beginPath(); ctx.ellipse(cx - 8, gy - 31, 13, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a4713e';
  ctx.beginPath(); ctx.ellipse(cx + 7, gy - 32, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#58b368';
  ctx.beginPath(); ctx.ellipse(cx, gy - 35, 10, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c96510';
  ctx.beginPath(); ctx.ellipse(cx - 14, gy - 29, 4.6, 2.6, 0.6, 0, Math.PI * 2); ctx.fill();
  // slatted wooden bin
  box(ctx, cx - 22, gy - 30, 44, 30, 3, '#8a6844', '#6e5233');
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(cx - 22, gy - 20.5, 44, 2.4);
  ctx.fillRect(cx - 22, gy - 10.5, 44, 2.4);
  ctx.fillStyle = 'rgba(255,235,200,0.25)';
  ctx.fillRect(cx - 22, gy - 29, 44, 2);
  ctx.fillStyle = '#6e5233';
  ctx.fillRect(cx - 22, gy - 30, 4, 30); ctx.fillRect(cx + 18, gy - 30, 4, 30);
}

function drawPathProps(ctx) {
  const gy = PATH_Y + 40; // ground line: props stand on the path
  drawWheelbarrow(ctx, GRID_X + 364, gy);
  drawBeehive(ctx, GRID_X + 449, gy);
  drawCompost(ctx, GRID_X + 619, gy);
  txt(ctx, 'WHEELBARROW', GRID_X + 364, PATH_Y + 51, 9, '#5a4632', 'center', 800);
  txt(ctx, 'BEEHIVE', GRID_X + 449, PATH_Y + 51, 9, '#5a4632', 'center', 800);
  txt(ctx, 'COMPOST', GRID_X + 619, PATH_Y + 51, 9, '#5a4632', 'center', 800);
}

export function drawGardener(ctx, world) {
  const bed = world.beds[world.gardenerBed];
  const gx = GRID_X + bed.col * CELL_W + CELL_W / 2;
  const gy = PATH_Y + 20;
  // path
  ctx.fillStyle = '#d9c49a';
  ctx.fillRect(GRID_X, PATH_Y, GRID_W, VIEW_H - PATH_Y);
  ctx.fillStyle = '#cbb489';
  for (let i = 0; i < 16; i++) ctx.fillRect(GRID_X + i * 48 + 8, PATH_Y + 30, 30, 5);
  drawPathProps(ctx);
  // scarecrow at the left end of the path
  drawScarecrow(ctx, GRID_X + 30, 717);
  // bee looping near the right end
  const bx = GRID_X + GRID_W - 44 + Math.sin(world.time * 1.3) * 16;
  const by = gy + 12 + Math.cos(world.time * 2.1) * 6;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.ellipse(bx, by, 7, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26303a'; ctx.fillRect(bx - 2, by - 5, 3.4, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.ellipse(bx - 1, by - 8, 5, 3, -0.5, 0, Math.PI * 2); ctx.fill();

  // the gardener at full cast size, watering can always in hand: boots
  // on the path at y=716, hat crown at 658 — two px clear of the beds'
  // bottom edge (656), so the bigger figure never touches a bed, a
  // moisture pill or a badge. Drawn unscaled so the face, the straw
  // hat and the can all read at frame scale.
  ctx.save();
  ctx.translate(gx, 716);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(3, -1, 27, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  // boots: shaft, lighter top band, dark sole
  ctx.fillStyle = '#5d4037'; ctx.fillRect(-14, -10, 11, 9); ctx.fillRect(4, -10, 11, 9);
  ctx.fillStyle = '#6d4a38'; ctx.fillRect(-14, -10, 11, 3); ctx.fillRect(4, -10, 11, 3);
  ctx.fillStyle = '#3e2723'; ctx.fillRect(-14, -2, 11, 2); ctx.fillRect(4, -2, 11, 2);
  // overalls legs: shade side, light edge, cuffs, a stitched leg pocket
  ctx.fillStyle = '#3f6fb5'; ctx.fillRect(-13, -24, 27, 15);
  ctx.fillStyle = '#35609c'; ctx.fillRect(3, -24, 11, 15);
  ctx.fillStyle = '#7ea8d8'; ctx.fillRect(-13, -24, 3, 15);
  ctx.fillStyle = '#35609c'; ctx.fillRect(-13, -13, 11, 3); ctx.fillRect(4, -13, 11, 3);
  ctx.fillStyle = '#35609c'; ctx.fillRect(5, -22, 7, 6);
  ctx.strokeStyle = '#7ea8d8'; ctx.lineWidth = 0.8; ctx.strokeRect(5, -22, 7, 6);
  // neck + arms (left hangs, right reaches to the can handle)
  ctx.fillStyle = '#e0aa6e'; ctx.fillRect(-3, -37, 6, 5);
  ctx.fillStyle = '#58b368'; ctx.fillRect(-19, -37, 6, 16);
  ctx.fillStyle = '#4da75e'; ctx.fillRect(-19, -37, 2, 16);
  ctx.fillStyle = '#f2c185'; ctx.beginPath(); ctx.arc(-16, -19, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(13, -34); ctx.rotate(0.62);
  ctx.fillStyle = '#58b368'; ctx.fillRect(0, -3, 14, 6.5);
  ctx.fillStyle = '#79cc8a'; ctx.fillRect(0, -3, 14, 2);
  ctx.fillStyle = '#f2c185'; ctx.beginPath(); ctx.arc(15.5, 0.5, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // shirt torso with light + shade sides
  ctx.fillStyle = '#58b368'; ctx.fillRect(-15, -38, 30, 15);
  ctx.fillStyle = '#4da75e'; ctx.fillRect(4, -38, 11, 15);
  ctx.fillStyle = '#79cc8a'; ctx.fillRect(-15, -38, 5, 15);
  // overalls bib + straps over the shirt, brass buttons, and the same
  // dark-wood name plaque Sam wears, pinned to the bib
  ctx.fillStyle = '#3f6fb5'; ctx.fillRect(-10, -38, 20, 15);
  ctx.fillStyle = '#35609c'; ctx.fillRect(4, -38, 6, 15);
  ctx.fillStyle = '#3f6fb5'; ctx.fillRect(-10, -42, 4.5, 5); ctx.fillRect(5.5, -42, 4.5, 5);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(-7.8, -37, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(7.8, -37, 1.4, 0, Math.PI * 2); ctx.fill();
  box(ctx, -10, -33, 20, 10, 3, '#5a4632', '#3d2d1e');
  txt(ctx, 'PAT', 0, -28, 8, '#fffaf0', 'center', 800);
  // head, then the straw hat over its crown, then the face features
  // below the brim line: ears, shaded cheek side, brows, eyes, nose,
  // smile, rosy cheeks
  ctx.fillStyle = '#e0aa6e';
  ctx.beginPath(); ctx.arc(-9.5, -43, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(9.5, -43, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c185'; ctx.beginPath(); ctx.arc(0, -43, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,120,60,0.35)';
  ctx.beginPath(); ctx.arc(3, -43, 8.2, -0.9, 0.9); ctx.lineTo(3, -43); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; // soft round highlight on the lit cheek
  ctx.beginPath(); ctx.ellipse(-3.6, -45.6, 3, 4.4, -0.3, 0, Math.PI * 2); ctx.fill();
  // straw hat: crown with a red band and a wide brim over a shade brim
  ctx.fillStyle = '#d9a92f';
  ctx.beginPath(); ctx.ellipse(0, -50.2, 22, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-8.5, -58, 17, 8);
  ctx.fillStyle = 'rgba(217,169,47,0.8)'; ctx.fillRect(-8.5, -58, 17, 2.2);
  ctx.fillStyle = '#c0392b'; ctx.fillRect(-8.5, -52.4, 17, 3);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(0, -51.4, 22, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(150,90,40,0.22)'; // shadow the brim casts on the forehead
  ctx.beginPath(); ctx.ellipse(0, -47.9, 7.4, 1.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(240,130,110,0.5)';
  ctx.beginPath(); ctx.arc(-6.2, -40.3, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6.4, -40.3, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5.2, -46.1); ctx.lineTo(-1.8, -46.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -46.7); ctx.lineTo(5.4, -46.1); ctx.stroke();
  ctx.fillStyle = '#26303a';
  ctx.beginPath(); ctx.arc(-3.5, -44, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3.7, -44, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c98a54'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(0.4, -43.4); ctx.lineTo(1.4, -41.6); ctx.stroke();
  ctx.strokeStyle = '#26303a'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(0.2, -40.4, 3.4, 0.35, Math.PI - 0.55); ctx.stroke();
  // the can, gripped by its handle in the reaching hand
  const tilt = world.tool === 'water' ? 0.35 : 0;
  ctx.save();
  ctx.translate(33, -24); ctx.rotate(tilt);
  drawCanShape(ctx, 0, 0, 1.05);
  ctx.restore();
  ctx.restore();
  // name tag pinned to the top-left of the path strip, clear of the gardener
  box(ctx, GRID_X + 64, PATH_Y + 6, 150, 20, 10, 'rgba(255,250,240,0.92)', '#cbbd97');
  txt(ctx, 'PAT · CAN IN HAND', GRID_X + 139, PATH_Y + 16, 10, '#5a4632', 'center', 800);
}

function drawScarecrow(ctx, x, y) {
  // Sam the scarecrow at full cast size (hat crown 660 -> post base 717,
  // inside the 664-720 path strip): patched rust-red shirt with stitched
  // patches, a burlap face with button eyes and a stitched smile, straw
  // bursting from collar, cuffs and hem, and the same dark-wood name
  // plaque Pat wears on his bib.
  ctx.save(); ctx.translate(x, y);
  ctx.lineCap = 'round';
  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath(); ctx.ellipse(0, -1, 24, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  // post + outstretched arm bar, with a grain line down the post
  ctx.strokeStyle = '#7a5636'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(0, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-25, -38); ctx.lineTo(25, -38); ctx.stroke();
  ctx.strokeStyle = '#5f4128'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(1.4, -30); ctx.lineTo(1.4, -6); ctx.stroke();
  // straw hands fanning past the bar ends
  ctx.strokeStyle = '#e8c766'; ctx.lineWidth = 2.6;
  for (const s of [-1, 1]) for (const dy of [-3, 0, 3]) {
    ctx.beginPath(); ctx.moveTo(s * 25, -38); ctx.lineTo(s * 30, -38 + dy); ctx.stroke();
  }
  // shirt body: light + shade sides, belt stripe, two stitched patches
  ctx.fillStyle = '#c65b39'; ctx.fillRect(-14, -40, 28, 26);
  ctx.fillStyle = '#a34a2e'; ctx.fillRect(3, -40, 11, 26);
  ctx.fillStyle = '#e0784f'; ctx.fillRect(-14, -40, 5, 26);
  ctx.fillStyle = '#a34a2e'; ctx.fillRect(-14, -24, 28, 3.5);
  ctx.fillStyle = '#7a9a3d'; ctx.fillRect(-12.5, -38.5, 7, 6);
  ctx.fillStyle = '#3f6fb5'; ctx.fillRect(5.5, -20.5, 7, 5);
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]);
  ctx.strokeRect(-11.5, -37.5, 5, 4);
  ctx.strokeRect(6.5, -19.5, 5, 3);
  ctx.setLineDash([]);
  // SAM name plaque on the chest — same treatment as Pat's
  box(ctx, -11, -32, 22, 10, 3, '#5a4632', '#3d2d1e');
  txt(ctx, 'SAM', 0, -27, 8, '#fffaf0', 'center', 800);
  // straw spilling from the hem
  ctx.strokeStyle = '#e8c766'; ctx.lineWidth = 2.4;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 5, -14); ctx.lineTo(i * 5 - 2, -9); ctx.stroke(); }
  // straw collar tufts around the neck
  ctx.lineWidth = 2.2;
  for (const [x1, x2] of [[-5, -9], [-2, -4], [2, 4], [5, 9]]) {
    ctx.beginPath(); ctx.moveTo(x1, -39); ctx.lineTo(x2, -43); ctx.stroke();
  }
  // burlap head, then the straw hat over its crown, then the face
  // below the brim line: button eyes with glints, triangle nose, and
  // a smile sewn from three little crosses
  ctx.fillStyle = '#eec98f'; ctx.beginPath(); ctx.arc(0, -46, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,110,50,0.35)';
  ctx.beginPath(); ctx.arc(2.6, -46, 7.3, -0.9, 0.9); ctx.lineTo(2.6, -46); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)'; // soft round highlight on the burlap
  ctx.beginPath(); ctx.ellipse(-3, -48.4, 2.8, 4, -0.3, 0, Math.PI * 2); ctx.fill();
  // straw hat — crown with a shirt-red band over a wide brim
  ctx.fillStyle = '#d9a92f';
  ctx.beginPath(); ctx.ellipse(0, -50.6, 19, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-8, -58, 16, 7);
  ctx.fillStyle = 'rgba(217,169,47,0.8)'; ctx.fillRect(-8, -58, 16, 2);
  ctx.fillStyle = '#c65b39'; ctx.fillRect(-8, -52.6, 16, 2.6);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(0, -51.8, 19, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26303a';
  ctx.beginPath(); ctx.arc(-3, -47.2, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -47.2, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath(); ctx.arc(-3.5, -47.7, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2.5, -47.7, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c96510';
  ctx.beginPath(); ctx.moveTo(0, -45.9); ctx.lineTo(-1.8, -43.3); ctx.lineTo(1.8, -43.3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#26303a'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.arc(0, -42.9, 3.6, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.lineWidth = 1.2;
  for (const sx of [-3.2, 0, 3.2]) {
    const sy = -41.1 + Math.abs(sx) * 0.22;
    ctx.beginPath();
    ctx.moveTo(sx - 1.1, sy - 1.1); ctx.lineTo(sx + 1.1, sy + 1.1);
    ctx.moveTo(sx + 1.1, sy - 1.1); ctx.lineTo(sx - 1.1, sy + 1.1);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------- right panel: basket, orders, log, tool in hand ----------------

// Season grade thresholds — the same fixed steps the festival
// medallion uses: S from 2000, A from 1500, B from 1000, C from 500.
const GRADE_STEPS = [['S', 2000], ['A', 1500], ['B', 1000], ['C', 500], ['D', 0]];
export function seasonGrade(score) {
  for (let i = 0; i < GRADE_STEPS.length; i++) {
    if (score >= GRADE_STEPS[i][1]) {
      const next = i > 0 ? GRADE_STEPS[i - 1] : null;
      return { grade: GRADE_STEPS[i][0], nextGrade: next ? next[0] : null, nextAt: next ? next[1] : null };
    }
  }
  return { grade: 'D', nextGrade: 'C', nextAt: 500 };
}

export function drawRightPanel(ctx, world) {
  ctx.fillStyle = '#f4ecd9';
  ctx.fillRect(RIGHT_X, BODY_Y, RIGHT_W, VIEW_H - BODY_Y);
  ctx.fillStyle = '#e2d5b8';
  ctx.fillRect(RIGHT_X, BODY_Y, 3, VIEW_H - BODY_Y);
  const px = RIGHT_X + 14;

  // Cursor-stack layout: each section draws at cursorY and advances it by
  // its own height + GAP, so no section can ever overlap the previous one.
  const GAP = 6;
  let cursorY = BODY_Y;

  // HARVEST BASKET — heading on its own line, then 4 rows at 21px pitch
  txt(ctx, 'HARVEST BASKET', px, cursorY + 11, 14, '#5a4632');
  CROPS.forEach((crop, i) => {
    const y = cursorY + 20 + i * 21;
    box(ctx, px, y, RIGHT_W - 28, 19, 7, '#fffaf0', '#cbbd97');
    drawFruit(ctx, crop, px + 13, y + 9.5, 7.5);
    txt(ctx, crop.name, px + 26, y + 9.5, 12, '#4c3a26');
    txt(ctx, 'x ' + world.basket[crop.id], px + RIGHT_W - 44, y + 9.5, 15, '#22402a', 'right');
    txt(ctx, crop.sellPrice + 'c each', px + 140, y + 9.5, 10, '#a08c62', 'left', 400);
  });
  // TOTAL VALUE line: the whole basket priced at each crop's real
  // market sell price from the crop table
  const basketTotal = CROPS.reduce((a, c) => a + world.basket[c.id] * c.sellPrice, 0);
  txt(ctx, 'TOTAL VALUE', px, cursorY + 113, 12, '#5a4632', 'left', 800);
  txt(ctx, basketTotal + 'c', px + RIGHT_W - 28, cursorY + 113, 14, '#22402a', 'right', 800);
  cursorY += 117 + GAP;

  // ORDERS — heading on its own line, then 3 cards at 33px pitch
  txt(ctx, 'ORDERS · click READY to deliver', px, cursorY + 11, 14, '#5a4632');
  world.orders.forEach((order, i) => {
    const crop = cropById(order.crop);
    const y = cursorY + 20 + i * 33;
    const ready = order.done && !order.paid;
    box(ctx, px, y, RIGHT_W - 28, 30, 8, order.paid ? '#dff2d8' : ready ? '#ffe9b0' : '#fffaf0', order.paid ? '#58b368' : ready ? '#f2a03d' : '#cbbd97');
    drawFruit(ctx, crop, px + 15, y + 15, 9);
    // buyer name: a presentation label for the real order, fixed by
    // order index so the same order carries the same name everywhere
    const BUYER_NAMES = ['Poppy', 'Rowan', 'Hazel', 'Basil', 'Clover', 'Ember'];
    txt(ctx, BUYER_NAMES[i % BUYER_NAMES.length] + ' · ' + order.need + ' x ' + crop.name, px + 31, y + 10, 13, '#4c3a26');
    txt(ctx, 'reward ' + order.reward + ' coins', px + 31, y + 21, 10, '#8a7452', 'left', 400);
    // progress bar along the card's bottom edge: how much of the order
    // the basket already covers, from the real basket count (full once
    // the order is paid)
    const frac = order.paid ? 1 : Math.min(1, world.basket[order.crop] / order.need);
    box(ctx, px + 31, y + 25, 150, 4, 2, 'rgba(20,26,32,0.16)');
    if (frac > 0) box(ctx, px + 31, y + 25, Math.max(4, 150 * frac), 4, 2, order.paid ? '#58b368' : ready ? '#f2a03d' : '#8bc34a');
    if (order.paid) txt(ctx, '✓ PAID', px + RIGHT_W - 42, y + 15, 13, '#2e7d32', 'right', 800);
    else if (ready) txt(ctx, 'READY!', px + RIGHT_W - 42, y + 15, 13, '#c96510', 'right', 800);
    else txt(ctx, Math.min(world.basket[order.crop], order.need) + '/' + order.need, px + RIGHT_W - 42, y + 15, 13, '#8a7452', 'right');
  });
  cursorY += 116 + GAP;

  // GARDEN LOG — heading on its own line, then 3 lines at 13px pitch
  txt(ctx, 'GARDEN LOG', px, cursorY + 11, 14, '#5a4632');
  world.log.slice(0, 3).forEach((line, i) => {
    txt(ctx, '· ' + line, px, cursorY + 26 + i * 13, 12, i === 0 ? '#4c3a26' : '#8a7452', 'left', 400);
  });
  cursorY += 55 + GAP;

  // MARKET — heading on its own line, then one row per crop at 15px pitch;
  // every crop's real sell price plus its home-quadrant price at the game's
  // +50% home bonus, with the home season as a short inline tag in the
  // season's own colour (no separate right-aligned tag column)
  txt(ctx, 'MARKET · sell prices', px, cursorY + 11, 14, '#5a4632');
  CROPS.forEach((crop, i) => {
    const y = cursorY + 29 + i * 15;
    const season = SEASONS.find((s) => s.id === crop.season);
    drawFruit(ctx, crop, px + 7, y, 5.5);
    ctx.font = f(11, 800);
    const nw = ctx.measureText(crop.name).width;
    txt(ctx, crop.name, px + 18, y, 11, '#4c3a26', 'left', 800);
    const price = crop.sellPrice + 'c · home ' + Math.round(crop.sellPrice * 1.5) + 'c';
    ctx.font = f(11, 400);
    const pw = ctx.measureText(price).width;
    txt(ctx, price, px + 21 + nw, y, 11, '#6b5636', 'left', 400);
    txt(ctx, '· ★' + season.name.slice(0, 3).toUpperCase(), px + 24 + nw + pw, y, 11, season.accent, 'left', 800);
  });
  cursorY += 76 + GAP;

  // GARDEN STATS — heading on its own line, then 2x2 tiles computed live
  // from the beds array
  txt(ctx, 'GARDEN STATS', px, cursorY + 11, 14, '#5a4632');
  const planted = world.beds.filter((b) => b.crop).length;
  const ripe = world.beds.filter((b) => b.crop && b.stage === RIPE).length;
  const avgMoist = Math.round(world.beds.reduce((a, b) => a + b.moisture, 0) / world.beds.length);
  const pests = world.beds.filter((b) => b.pest).length;
  const tiles = [
    ['PLANTED', planted + ' / ' + world.beds.length], ['RIPE NOW', String(ripe)],
    ['AVG MOIST', avgMoist + '%'], ['PESTS', String(pests)],
  ];
  tiles.forEach(([label, value], i) => {
    const tx = px + (i % 2) * 150, ty = cursorY + 19 + Math.floor(i / 2) * 21;
    box(ctx, tx, ty, 146, 20, 6, '#fffaf0', '#cbbd97');
    txt(ctx, label, tx + 8, ty + 10, 10, '#8a7452', 'left', 800);
    txt(ctx, value, tx + 138, ty + 10, 13, '#22402a', 'right', 800);
  });
  // GRADE TRACK — one thin line under the tiles: the live score against
  // the festival grade thresholds, so the goal is visible all season
  // (at the top step it simply names the grade already secured). The
  // space is funded by the stack's tightened gaps above; the panel
  // still ends at y=716, above the 720 canvas edge.
  const sg = seasonGrade(world.score);
  txt(ctx, sg.nextAt === null
    ? 'SCORE ' + world.score + ' · GRADE ' + sg.grade
    : 'SCORE ' + world.score + ' · next ' + sg.nextGrade + ' at ' + sg.nextAt,
    px, cursorY + 71, 10, '#6b5636', 'left', 800);
  cursorY += 74 + GAP;

  // season effects card (replaces the old quilt tip, tip line kept):
  // the current season, how much of it is left, what follows it, and
  // the home-quadrant bonus rule — all read from the season table
  const seasonNow = seasonOfDay(Math.min(world.day, 28));
  const daysLeft = seasonNow.dayTo - Math.min(world.day, 28);
  const seasonNext = SEASONS[(SEASONS.indexOf(seasonNow) + 1) % SEASONS.length];
  const fxY = cursorY;
  box(ctx, px, fxY, RIGHT_W - 28, 54, 10, seasonNow.sky, seasonNow.accent);
  txt(ctx, 'SEASON EFFECTS', px + 12, fxY + 11, 11, '#5a4632', 'left', 800);
  txt(ctx, seasonNow.name + ' · ' + daysLeft + (daysLeft === 1 ? ' day' : ' days') + ' left · next ' + seasonNext.name, px + 12, fxY + 24, 11, '#4c3a26', 'left', 400);
  txt(ctx, '★ Home quadrant pays +50% sell price', px + 12, fxY + 37, 11, '#4c3a26', 'left', 400);
  txt(ctx, 'Tip: water before NEXT DAY so crops grow', px + 12, fxY + 49, 11, '#4c3a26', 'left', 400);
  cursorY += 54 + GAP;

  // IN HAND NOW — tool-in-hand card: the watering can, big, whenever
  // WATER is selected. The card stays 84 tall; its rows ride higher so
  // a bed-inspector line fits along the bottom (see below).
  const cardY = cursorY;
  box(ctx, px, cardY, RIGHT_W - 28, 84, 10, '#22402a', '#3f7350');
  txt(ctx, 'IN HAND NOW', px + 12, cardY + 11, 11, '#9fc4a8');
  if (world.tool === 'water') {
    drawCanShape(ctx, px + 52, cardY + 44, 1.7);
    txt(ctx, 'WATERING CAN', px + 104, cardY + 30, 19, '#bfe3ff');
    txt(ctx, 'click a bed to pour', px + 104, cardY + 47, 12, '#bcd8c0', 'left', 400);
    txt(ctx, 'soil moisture +55', px + 104, cardY + 59, 12, '#bcd8c0', 'left', 400);
  } else if (world.tool === 'plant') {
    const crop = cropById(world.seedId);
    drawFruit(ctx, crop, px + 52, cardY + 44, 17);
    txt(ctx, crop.name.toUpperCase() + ' SEED', px + 104, cardY + 30, 18, '#ffffff');
    txt(ctx, 'click an empty bed', px + 104, cardY + 47, 12, '#bcd8c0', 'left', 400);
    txt(ctx, 'thrives in ' + crop.season.toUpperCase(), px + 104, cardY + 59, 12, '#bcd8c0', 'left', 400);
  } else if (world.tool === 'harvest') {
    drawFruit(ctx, CROPS[2], px + 52, cardY + 44, 17);
    txt(ctx, 'HARVEST HANDS', px + 104, cardY + 30, 17, '#ffb52e');
    txt(ctx, 'click a READY crop', px + 104, cardY + 47, 12, '#bcd8c0', 'left', 400);
    txt(ctx, 'home quadrant pays +50%', px + 104, cardY + 59, 12, '#bcd8c0', 'left', 400);
  } else {
    txt(ctx, '✕', px + 52, cardY + 44, 30, '#ffb52e', 'center');
    txt(ctx, 'CLEAR / SHOO', px + 104, cardY + 30, 18, '#ffffff');
    txt(ctx, 'click a bed or a pest', px + 104, cardY + 47, 12, '#bcd8c0', 'left', 400);
  }
  // BED INSPECTOR — the bed the gardener is working on: the staged
  // scene's target bed when one is set (the pour bed, the harvest
  // bed), else the bed the gardener last acted on. Every value is
  // read off the bed object itself — crop, stage, live moisture,
  // and the home-quadrant marker when the crop thrives there.
  const targetBed = world.beds[world.targetBed != null ? world.targetBed : world.gardenerBed];
  if (targetBed && targetBed.crop) {
    const tc = cropById(targetBed.crop);
    const home = thrivesIn(tc, targetBed.season.id);
    let line = 'BED: ' + tc.name + ' · ' + STAGE_NAMES[targetBed.stage].toUpperCase() +
      ' · moisture ' + targetBed.moisture + '%' + (home ? ' · ★ home' : '');
    ctx.font = f(11, 700);
    if (ctx.measureText(line).width > RIGHT_W - 52) {
      line = 'BED: ' + tc.name + ' · ' + STAGE_NAMES[targetBed.stage].toUpperCase() +
        ' · ' + targetBed.moisture + '%' + (home ? ' · ★ home' : '');
    }
    txt(ctx, line, px + 12, cardY + 74, 11, '#ffe9b0');
  }
}

// ---------------- overlays ----------------

function drawToast(ctx, world) {
  if (world.messageTimer <= 0 || !world.message) return;
  const w = world.message.length * 9.5 + 36;
  box(ctx, GRID_X + GRID_W / 2 - w / 2, GRID_Y + 8, w, 30, 15, 'rgba(34,64,42,0.92)', '#ffd94d');
  txt(ctx, world.message, GRID_X + GRID_W / 2, GRID_Y + 23, 15, '#ffffff', 'center');
}

// A miniature growth-stage glyph for the title legend: each stage gets
// the same shapes the beds draw — seed dots on a mound, a two-leaf
// sprout, a leafy bush with a bud, a ripe fruit — at icon scale.
function drawStageIcon(ctx, stage, x, y) {
  ctx.save(); ctx.translate(x, y);
  if (stage === 0) {
    ctx.fillStyle = '#a97e50';
    ctx.beginPath(); ctx.ellipse(0, 4, 8, 3.4, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2c184';
    for (const dx of [-4.5, 0, 4.5]) {
      ctx.beginPath(); ctx.ellipse(dx, 2.6, 2.2, 1.6, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 1) {
    ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -2); ctx.stroke();
    ctx.lineCap = 'butt';
    leafShape(ctx, 0, -2, 8, 3, -2.5, '#58b368', null);
    leafShape(ctx, 0, -2, 8, 3, -0.64, '#58b368', null);
  } else if (stage === 2) {
    ctx.strokeStyle = '#35793d'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -4); ctx.stroke();
    ctx.lineCap = 'butt';
    leafShape(ctx, 0, 0, 10, 4.6, -2.7, '#4caf50', null);
    leafShape(ctx, 0, -3, 10, 4.6, -0.44, '#4caf50', null);
    ctx.fillStyle = '#e8483f';
    ctx.beginPath(); ctx.arc(4.5, -1, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    leafShape(ctx, 0, 2, 11, 5, -2.6, '#3f9e4d', null);
    leafShape(ctx, 0, 2, 11, 5, -0.54, '#3f9e4d', null);
    drawFruit(ctx, CROPS[0], 0, -2, 7.5);
  }
  ctx.restore();
}

export function drawTitle(ctx, world) {
  // lighter dim + a smaller card than v1, so the four-season quilt garden
  // stays clearly visible around the card — the cover sells the garden
  ctx.fillStyle = 'rgba(24,36,26,0.34)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  box(ctx, cx - 300, 122, 600, 424, 18, 'rgba(244,236,217,0.94)', '#22402a');
  stitchBorder(ctx, cx - 300, 122, 600, 424);
  const letters = 'SEASONQUILT';
  ctx.font = f(58, 800);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let lx = cx - ctx.measureText(letters).width / 2;
  for (let i = 0; i < letters.length; i++) {
    ctx.fillStyle = SEASONS[i % 4].accent;
    ctx.textAlign = 'left';
    ctx.fillText(letters[i], lx, 176);
    lx += ctx.measureText(letters[i]).width;
  }
  txt(ctx, 'One Garden · Four Seasons at Once', cx, 220, 21, '#22402a', 'center');
  txt(ctx, 'Your quilt is split into SPRING · SUMMER · AUTUMN · WINTER', cx, 252, 14, '#6b5636', 'center', 400);
  txt(ctx, 'quadrants — all growing side by side, all year.', cx, 272, 14, '#6b5636', 'center', 400);
  const rows = [
    'PLANT seeds from the pouch — each crop thrives in one quadrant',
    'WATER with the can in hand · NEXT DAY grows watered crops',
    'HARVEST ripe crops, fill ORDERS, shoo pests, reach Day 28',
  ];
  rows.forEach((line, i) => txt(ctx, line, cx, 304 + i * 24, 14, '#4c3a26', 'center', 400));
  // stage legend in the free band under the how-to lines: the four
  // growth stages in order, each with its own mini icon
  const legend = [['SEED', 0], ['SPROUT', 1], ['GROWING', 2], ['RIPE', 3]];
  ctx.font = f(12, 800);
  const segWs = legend.map(([label]) => 24 + ctx.measureText(label).width);
  const arrowW = 22;
  let legX = cx - (segWs.reduce((a, b) => a + b, 0) + arrowW * (legend.length - 1)) / 2;
  legend.forEach(([label, stage], i) => {
    drawStageIcon(ctx, stage, legX + 10, 368);
    txt(ctx, label, legX + 24, 368, 12, '#5a4632', 'left', 800);
    legX += segWs[i];
    if (i < legend.length - 1) {
      txt(ctx, '→', legX + 3, 368, 13, '#8a7452', 'left', 800);
      legX += arrowW;
    }
  });
  SEASONS.forEach((s, i) => {
    const bx = cx - 264 + i * 136;
    box(ctx, bx, 380, 124, 30, 8, s.accent, '#ffffff');
    txt(ctx, s.name, bx + 62, 395, 13, '#26303a', 'center', 800);
  });
  // feature chips: the game's real numbers, one chip each, laid out as
  // a single centred row under the season buttons
  const chips = ['32 BEDS', '4 CROPS', '4 SEASONS AT ONCE', '3 ORDERS', '28-DAY SEASON'];
  ctx.font = f(10, 800);
  const chipWs = chips.map((c) => ctx.measureText(c).width + 18);
  let chipX = cx - (chipWs.reduce((a, b) => a + b, 0) + (chips.length - 1) * 8) / 2;
  chips.forEach((c, i) => {
    box(ctx, chipX, 420, chipWs[i], 22, 11, '#22402a', '#3f7350');
    txt(ctx, c, chipX + chipWs[i] / 2, 431, 10, '#ffe082', 'center', 800);
    chipX += chipWs[i] + 8;
  });
  const pulse = 0.5 + 0.5 * Math.sin(world.time * 3);
  box(ctx, cx - 130, 452, 260, 48, 12, '#f2a03d', '#ffffff');
  txt(ctx, '▶  CLICK TO START', cx, 476, 20, '#40260a', 'center', 800);
  txt(ctx, 'Mouse + keys 1-4 · N next day · P pause · M sound', cx, 522, 12, '#6b5636', 'center', 400);
  if (pulse > 0.9) txt(ctx, '', cx, 0, 1, '#000000', 'center', 400);
}

export function drawFestival(ctx, world) {
  ctx.fillStyle = 'rgba(24,36,26,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  box(ctx, cx - 300, 106, 600, 492, 18, 'rgba(244,236,217,0.98)', '#f2a03d');
  stitchBorder(ctx, cx - 300, 106, 600, 492);
  txt(ctx, '🎉 FESTIVAL DAY 🎉', cx, 146, 32, '#22402a', 'center', 800);
  txt(ctx, 'Day 28 · the whole quilt season is complete', cx, 178, 15, '#6b5636', 'center', 400);
  const best = world.bestCrop !== '—' ? cropById(world.bestCrop).name : '—';
  // order coins actually earned: the rewards of every paid order
  const orderCoins = world.orderCoinsEarned != null
    ? world.orderCoinsEarned
    : world.orders.filter((o) => o.paid).reduce((a, o) => a + o.reward, 0);
  // best quadrant: the season quadrant holding the most ripe beds now
  let bestQuadrant = world.bestQuadrant;
  if (!bestQuadrant) {
    let bestCount = -1;
    for (const s of SEASONS) {
      const n = world.beds.filter((b) => b.crop && b.stage === RIPE && b.season.id === s.id).length;
      if (n > bestCount) { bestCount = n; bestQuadrant = s.name; }
    }
  }
  const rows = [
    ['FINAL SCORE', String(world.score)],
    ['COINS IN PURSE', String(world.coins)],
    ['CROPS HARVESTED', String(world.harvested)],
    ['ORDERS DELIVERED', world.orders.filter((o) => o.paid).length + ' / 3'],
    ['ORDER COINS EARNED', String(orderCoins)],
    ['BEST CROP', best + (world.cropCounts[world.bestCrop] ? ' x ' + world.cropCounts[world.bestCrop] : '')],
    ['BEST QUADRANT', bestQuadrant],
  ];
  rows.forEach(([label, value], i) => {
    const y = 198 + i * 39;
    box(ctx, cx - 262, y, 524, 34, 8, i % 2 ? '#fffaf0' : '#ffe9b0', '#cbbd97');
    txt(ctx, label, cx - 244, y + 17, 14, '#5a4632');
    txt(ctx, value, cx + 244, y + 17, 19, '#22402a', 'right', 800);
  });
  // SEASON GRADE medallion: a gold seal at the card's top-right, its
  // letter derived from the final score by fixed thresholds — placed
  // clear of the centred title, the subtitle and the stat rows
  const grade = seasonGrade(world.score).grade;
  const gx = cx + 240, gy = 148;
  ctx.fillStyle = '#c96510';
  ctx.beginPath(); ctx.arc(gx, gy, 31, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(gx, gy, 28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath(); ctx.arc(gx, gy, 22, 0, Math.PI * 2); ctx.fill();
  txt(ctx, grade, gx, gy + 1, 30, '#c96510', 'center', 800);
  txt(ctx, 'GRADE', gx, gy + 43, 9, '#8a7452', 'center', 800);
  // HARVEST BY CROP strip: every crop's season total from the same
  // per-crop harvest counts the BEST CROP row is derived from (they
  // sum to CROPS HARVESTED). One icon + name + count per crop, the
  // whole strip centred as a single measured group.
  box(ctx, cx - 262, 471, 524, 26, 8, '#fffaf0', '#cbbd97');
  const stripParts = CROPS.map((c) => ({
    crop: c, label: c.name + ' ×' + (world.cropCounts[c.id] || 0),
  }));
  ctx.font = f(12, 700);
  const stripW = stripParts.reduce((a, p) => a + 21 + ctx.measureText(p.label).width, 0) + (stripParts.length - 1) * 30;
  let stripX = cx - stripW / 2;
  for (const p of stripParts) {
    drawFruit(ctx, p.crop, stripX + 8, 484, 7.5);
    txt(ctx, p.label, stripX + 21, 484, 12, '#4c3a26');
    stripX += 21 + ctx.measureText(p.label).width + 30;
  }
  txt(ctx, 'Basket at the fair: ' + CROPS.map((c) => c.name + ' x' + world.basket[c.id]).join(' · '), cx, 513, 13, '#4c3a26', 'center', 400);
  box(ctx, cx - 120, 522, 240, 50, 12, '#58b368', '#ffffff');
  txt(ctx, '↻  PLAY AGAIN', cx, 547, 19, '#ffffff', 'center', 800);
  txt(ctx, 'a fresh 28-day quilt season awaits', cx, 586, 12, '#6b5636', 'center', 400);
}

// ---------------- master draw ----------------

export function drawGame(ctx, world) {
  ctx.fillStyle = '#20301f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawQuiltBackdrop(ctx, world);
  drawBeds(ctx, world);
  drawParticles(ctx, world);
  drawBedBadges(ctx, world);
  drawSeasonBanners(ctx, world);
  drawGardener(ctx, world);
  drawLeftPanel(ctx, world);
  drawRightPanel(ctx, world);
  drawHud(ctx, world);
  drawCalendar(ctx, world);
  drawToast(ctx, world);
  // Staged dusk wash (screenshot scenes only): a warm golden-hour
  // gradient over the finished frame. world.dusk is set solely by
  // shots.js staging — normal play never sets it. The alphas stay
  // low so every pill, badge and line of text underneath stays crisp.
  if (world.dusk) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, 'rgba(255,170,60,0.10)');
    grad.addColorStop(1, 'rgba(120,50,120,0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'festival') drawFestival(ctx, world);
  if (world.paused && world.mode === 'play') {
    box(ctx, GRID_X + GRID_W / 2 - 90, GRID_Y + GRID_H / 2 - 22, 180, 44, 12, 'rgba(34,64,42,0.94)', '#ffffff');
    txt(ctx, '❚❚ PAUSED', GRID_X + GRID_W / 2, GRID_Y + GRID_H / 2, 19, '#ffffff', 'center', 800);
  }
}
