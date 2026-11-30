// Every tuning number and colour in one place. The view is a fixed 1280x720 logical area that the
// renderer scales to the window, so no rule depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The simulation runs on a fixed step, so a frame is the same on every machine. */
export const STEP = 1 / 60;

export const WORLD = { size: 7200, islands: 20, seed: 7 };

export const SEA = {
  deep: '#0d2f3f',
  mid: '#14485c',
  shelf: '#1e6478',
  shallow: '#2d8a90',
  foam: '#cfe9e4',
  contour: 'rgba(190, 226, 222, 0.20)',
  chart: 'rgba(232, 214, 176, 0.10)',
};

export const PALETTE = {
  ink: '#0a1a22',
  hull: '#2a1c14',
  hullLight: '#4a3122',
  deck: '#a8825a',
  sail: '#efe4cc',
  sailShade: '#cbb997',
  flag: '#c8452f',
  gold: '#e8b84b',
  text: '#f2ece0',
  muted: '#9fb3b8',
  panel: 'rgba(8, 24, 31, 0.86)',
  panelEdge: 'rgba(232, 214, 176, 0.28)',
  crew: '#7fd1c1',
  hostile: '#d9563f',
  friendly: '#6fb3d9',
};

export const FONT = {
  ui: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  chart: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, Menlo, Consolas, monospace',
};

/** Hull classes: what a captain can sail, and how each one handles. */
export const SHIPS = {
  sloop: {
    name: 'Sloop',
    length: 118,
    beam: 46,
    masts: 1,
    maxSpeed: 210,
    turn: 1.5,
    hull: 90,
    guns: 2,
    hold: 24,
    crewNeeded: 3,
    reload: 2.6,
    boarding: 1,
  },
  brig: {
    name: 'Brig',
    length: 152,
    beam: 54,
    masts: 2,
    maxSpeed: 195,
    turn: 1.15,
    hull: 150,
    guns: 4,
    hold: 46,
    crewNeeded: 6,
    reload: 3.2,
    boarding: 2,
  },
  frigate: {
    name: 'Frigate',
    length: 190,
    beam: 66,
    masts: 3,
    maxSpeed: 178,
    turn: 0.9,
    hull: 240,
    guns: 7,
    hold: 72,
    crewNeeded: 10,
    reload: 3.8,
    boarding: 4,
  },
  privateer: {
    name: 'Privateer',
    length: 158,
    beam: 60,
    masts: 2,
    maxSpeed: 200,
    turn: 1.2,
    hull: 120,
    guns: 4,
    hold: 20,
    crewNeeded: 6,
    reload: 3.0,
    boarding: 2,
  },
};

/** The goods a hold can carry, with the base price each port trades around. */
export const GOODS = [
  { id: 'rum', name: 'Rum', base: 34, color: '#c4632f' },
  { id: 'spice', name: 'Spice', base: 62, color: '#d9a13c' },
  { id: 'silk', name: 'Silk', base: 96, color: '#b06fa8' },
  { id: 'powder', name: 'Powder', base: 48, color: '#6d7a86' },
  { id: 'timber', name: 'Timber', base: 22, color: '#7d6144' },
];

export const COMBAT = {
  range: 380,
  spread: 0.16,
  ballSpeed: 620,
  damage: 9,
  splashRadius: 16,
  reloadCrewBonus: 0.06,
};

export const WIND = {
  baseSpeed: 1,
  drift: 0.035,
  gustEvery: [9, 22],
  gustBonus: 0.45,
};

export const CAMERA = { lookAhead: 0.35, zoom: 1 };
