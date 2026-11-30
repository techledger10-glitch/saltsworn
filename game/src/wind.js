// The wind: a direction and a strength that drift and gust, and the one rule that makes sailing a
// game rather than a throttle, a ship's speed depends on the angle it keeps to the wind.

import { WIND } from './config.js';

/** Shortest signed difference between two angles, in (-PI, PI]. */
export function angleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** How well a hull sailing on `heading` catches a wind blowing toward `windDir`, from 0.15 to 1. */
export function pointOfSail(heading, windDir) {
  const off = Math.abs(angleDelta(heading, windDir));
  return 0.15 + 0.85 * (0.5 - 0.5 * Math.cos(off));
}

/** The name a sailor gives the angle between a heading and the wind. */
export function pointOfSailName(heading, windDir) {
  const off = Math.abs(angleDelta(heading, windDir));
  const deg = (off * 180) / Math.PI;
  if (deg < 35) return 'in irons';
  if (deg < 70) return 'close-hauled';
  if (deg < 110) return 'beam reach';
  if (deg < 150) return 'broad reach';
  return 'running free';
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

/** A compass name for a bearing in radians (0 = north, clockwise). */
export function bearingName(radians) {
  const index = Math.round((((radians % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 16) % 16;
  return COMPASS[index];
}

/** A wind that wanders and gusts, drawn from the run's seed. */
export function createWind(rng) {
  let dir = rng.range(0, Math.PI * 2);
  let strength = 0.85;
  let gust = 0;
  let nextGust = rng.range(WIND.gustEvery[0], WIND.gustEvery[1]);
  let target = strength;
  let sinceGust = 0;
  return {
    get dir() {
      return dir;
    },
    get strength() {
      return Math.min(1.5, strength + gust);
    },
    /** The wind's own name, for the compass and the log. */
    name() {
      return bearingName(dir);
    },
    step(dt) {
      dir += Math.sin(sinceGust * 0.13) * WIND.drift * dt + rng.range(-0.02, 0.02) * dt;
      sinceGust += dt;
      if (sinceGust > nextGust) {
        sinceGust = 0;
        nextGust = rng.range(WIND.gustEvery[0], WIND.gustEvery[1]);
        gust = rng.chance(0.5) ? WIND.gustBonus : -0.18;
        target = rng.range(0.7, 1.15);
      }
      gust *= 1 - Math.min(1, dt * 0.35);
      strength += (target - strength) * Math.min(1, dt * 0.12);
    },
  };
}
