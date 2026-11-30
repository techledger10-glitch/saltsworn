// The archipelago: islands with charted coasts, ports that trade, and the shallows that punish a
// captain who cuts a corner. One seed gives one sea, so a screenshot and a run agree.

import { WORLD, GOODS } from './config.js';
import { makeRng, makeNoise, fractal } from './rng.js';

const PORT_NAMES = [
  'Porto Vela', 'Cala Muerta', 'Bahía Sorda', 'Isla Perdida', 'Puerto Humo',
  'Santa Bruma', 'Cabo Roto', 'Ensenada Verde', 'Puerto Farol', 'Rada Alta',
  'Villa Ceniza', 'Puerto Sal', 'Caleta Norte', 'Bahía Hierro', 'Puerto Alba', 'Rada Baja',
];

const ISLAND_TINTS = [
  { sand: '#d9c08a', grass: '#4f7a4a', rock: '#6f6a58', palm: '#2f5a37' },
  { sand: '#cfae7c', grass: '#5c7f4e', rock: '#75695a', palm: '#365e39' },
  { sand: '#e0c896', grass: '#48704a', rock: '#6a6555', palm: '#2a5233' },
];

/** An island: a centre, a radius, and a closed coast of points, with a port on its lee shore. */
function makeIsland(rng, noise, index) {
  const size = rng.range(260, 560);
  const x = rng.range(700, WORLD.size - 700);
  const y = rng.range(700, WORLD.size - 700);
  const points = [];
  const steps = 44;
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const wobble = fractal(noise, Math.cos(angle) * 2.2 + index * 7.3, Math.sin(angle) * 2.2 + index * 3.1, 3);
    const radius = size * (0.62 + wobble * 0.62);
    points.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.82 });
  }
  const tint = ISLAND_TINTS[index % ISLAND_TINTS.length];
  const portAngle = rng.range(0, Math.PI * 2);
  const shore = points[Math.floor((portAngle / (Math.PI * 2)) * steps) % steps];
  return {
    id: index,
    name: PORT_NAMES[index % PORT_NAMES.length],
    x,
    y,
    radius: size,
    points,
    tint,
    port: {
      x: x + shore.x * 0.92,
      y: y + shore.y * 0.92,
      name: PORT_NAMES[index % PORT_NAMES.length],
      /** Each port pays a little more for one good and asks a little more for another. */
      wants: rng.pick(GOODS).id,
      sells: rng.pick(GOODS).id,
      bias: rng.range(-0.18, 0.22),
    },
  };
}

/** The whole sea: islands spaced apart, each with a port, and a spawn point in open water. */
export function createWorld(seed = WORLD.seed) {
  const rng = makeRng(seed);
  const noise = makeNoise(seed + 991);
  const islands = [];
  let guard = 0;
  while (islands.length < WORLD.islands && guard < 600) {
    guard += 1;
    const candidate = makeIsland(rng, noise, islands.length);
    const crowded = islands.some((other) => Math.hypot(other.x - candidate.x, other.y - candidate.y) < (other.radius + candidate.radius) * 1.55);
    if (crowded) continue;
    islands.push(candidate);
  }
  const spawn = { x: WORLD.size * 0.5, y: WORLD.size * 0.5 };
  return {
    seed,
    size: WORLD.size,
    islands,
    noise,
    spawn,
    /** How far a point is from the nearest coast: positive at sea, negative on land. */
    depthAt(x, y) {
      let nearest = Infinity;
      for (const island of islands) {
        const dx = x - island.x;
        const dy = (y - island.y) / 0.82;
        const d = Math.hypot(dx, dy) - island.radius * 0.86;
        if (d < nearest) nearest = d;
      }
      return nearest;
    },
    /** The island whose port a ship is close enough to hail, or null. */
    portNear(x, y, reach = 130) {
      for (const island of islands) {
        if (Math.hypot(island.port.x - x, island.port.y - y) < reach) return island;
      }
      return null;
    },
  };
}

/** A point in open water, at least `clearance` from every coast. */
export function openWater(world, rng, clearance = 260) {
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const x = rng.range(300, world.size - 300);
    const y = rng.range(300, world.size - 300);
    if (world.depthAt(x, y) > clearance) return { x, y };
  }
  return { x: world.size * 0.5, y: world.size * 0.5 };
}
