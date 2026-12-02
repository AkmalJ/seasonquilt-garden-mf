// SEASONQUILT config: canvas size, fixed layout zones, seasons and tools.
// Every panel lives in a fixed zone so the HUD never overlaps the beds.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const HUD_H = 62;              // top stat bar
export const CAL_Y = 62;              // season calendar strip
export const CAL_H = 34;
export const BODY_Y = 104;            // everything below the calendar

export const LEFT_X = 0;
export const LEFT_W = 188;            // tools + seed pouch
export const RIGHT_X = 956;
export const RIGHT_W = 324;           // basket, orders, log, tool-in-hand

export const GRID_X = 196;
export const GRID_Y = 112;
export const GRID_W = 752;
export const GRID_H = 544;
export const COLS = 8;
export const ROWS = 4;
export const CELL_W = GRID_W / COLS;  // 94
export const CELL_H = GRID_H / ROWS;  // 136

export const PATH_Y = 664;            // gardener path strip under the beds
export const SEASON_DAYS = 28;        // one full quilt season

// The quilt is split into four season quadrants that all exist at once:
// top-left SPRING, top-right SUMMER, bottom-left AUTUMN, bottom-right WINTER.
export const SEASONS = [
  { id: 'spring', name: 'SPRING', short: 'SPR', dayFrom: 1,  dayTo: 7,
    grass: '#9bd673', grassDark: '#84bd5c', soil: '#8a6844', soilWet: '#6e5233',
    sky: '#ffd9e8', accent: '#ff8fb8', particle: 'petal' },
  { id: 'summer', name: 'SUMMER', short: 'SUM', dayFrom: 8,  dayTo: 14,
    grass: '#3f9e46', grassDark: '#2f7f36', soil: '#966f45', soilWet: '#77572f',
    sky: '#ffe9a8', accent: '#ffb52e', particle: 'spark' },
  { id: 'autumn', name: 'AUTUMN', short: 'AUT', dayFrom: 15, dayTo: 21,
    grass: '#c99a3f', grassDark: '#a87f30', soil: '#7d5a38', soilWet: '#62452a',
    sky: '#ffd2a0', accent: '#f07f2e', particle: 'leaf' },
  { id: 'winter', name: 'WINTER', short: 'WIN', dayFrom: 22, dayTo: 28,
    grass: '#cfe6f2', grassDark: '#aecfe2', soil: '#6f6257', soilWet: '#574c43',
    sky: '#dceeff', accent: '#7fc4ea', particle: 'snow' },
];

// Which quadrant a bed belongs to: column half x row half.
export function seasonOfBed(col, row) {
  if (row < 2) return col < 4 ? SEASONS[0] : SEASONS[1];
  return col < 4 ? SEASONS[2] : SEASONS[3];
}

export function seasonOfDay(day) {
  for (const s of SEASONS) if (day >= s.dayFrom && day <= s.dayTo) return s;
  return SEASONS[3];
}

export const TOOLS = [
  { id: 'plant',   name: 'PLANT',   key: '1', color: '#58b368' },
  { id: 'water',   name: 'WATER',   key: '2', color: '#3f9be0' },
  { id: 'harvest', name: 'HARVEST', key: '3', color: '#f2a03d' },
  { id: 'clear',   name: 'CLEAR',   key: '4', color: '#b08968' },
];

export const START_COINS = 60;
export const WATER_MAX = 100;
export const WATER_PER_BED = 18;
export const DAY_SECONDS = 26;        // slow auto-advance; NEXT DAY is instant
