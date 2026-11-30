// A ship: what the helm, the sails and the wind do to it, and what its crew and hold carry. The
// same function steps the player's hull and every sail on the horizon.

import { SHIPS, COMBAT } from './config.js';
import { pointOfSail } from './wind.js';

/** A hull of `classId` at a place and a heading. `faction` is 'player' or 'privateer'. */
export function createShip(classId, x, y, heading, faction, name) {
  const spec = SHIPS[classId];
  return {
    classId,
    spec,
    faction,
    name,
    x,
    y,
    heading,
    speed: 0,
    sail: faction === 'player' ? 0.55 : 0.75,
    rudder: 0,
    hull: spec.hull,
    hullMax: spec.hull,
    crew: spec.crewNeeded + (faction === 'player' ? 3 : 1),
    morale: 0.8,
    gold: 0,
    hold: {},
    reload: { port: 0, starboard: 0 },
    wake: [],
    heel: 0,
    shake: 0,
    sinking: 0,
  };
}

/** How much cargo is aboard, in units. */
export function cargoUsed(ship) {
  return Object.values(ship.hold).reduce((sum, n) => sum + n, 0);
}

/** Room left in the hold, in units. */
export function cargoFree(ship) {
  return Math.max(0, ship.spec.hold - cargoUsed(ship));
}

/**
 * One step of sailing. `controls` carries the keys held this frame: thrust (sails up/down), helm
 * (rudder), and anchor. Speed follows the point of sail, and the hull carries its way, so a turn
 * bleeds speed the way a real keel does.
 */
export function stepShip(ship, dt, wind, controls, world) {
  if (controls.sailUp) ship.sail = Math.min(1, ship.sail + dt * 0.6);
  if (controls.sailDown) ship.sail = Math.max(0, ship.sail - dt * 0.7);
  if (controls.anchor) ship.sail = Math.max(0, ship.sail - dt * 1.6);

  const steer = (controls.left ? -1 : 0) + (controls.right ? 1 : 0);
  ship.rudder += (steer - ship.rudder) * Math.min(1, dt * 6);
  const speedRatio = ship.speed / ship.spec.maxSpeed;
  const turnRate = ship.spec.turn * (1 - 0.35 * speedRatio) * (0.35 + 0.65 * ship.sail);
  ship.heading += ship.rudder * turnRate * dt;

  const catchWind = pointOfSail(ship.heading, wind.dir);
  const crewFactor = Math.min(1.12, 0.55 + ship.crew / (ship.spec.crewNeeded * 2.2));
  const target = ship.spec.maxSpeed * ship.sail * catchWind * wind.strength * crewFactor;
  const accel = target > ship.speed ? 42 : 34;
  ship.speed += Math.max(-accel * dt, Math.min(accel * dt, target - ship.speed));

  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  ship.heel += (ship.rudder * ship.speed * 0.0009 - ship.heel) * Math.min(1, dt * 3);
  ship.shake = Math.max(0, ship.shake - dt * 2.4);

  // The shore: a hull that runs aground is pushed back into open water and loses way.
  const depth = world.depthAt(ship.x, ship.y);
  if (depth < 26) {
    const push = (26 - depth) * 0.8;
    ship.x -= Math.cos(ship.heading) * push;
    ship.y -= Math.sin(ship.heading) * push;
    ship.speed *= 0.4;
    ship.grounded = true;
  } else {
    ship.grounded = false;
  }
  ship.x = Math.max(40, Math.min(world.size - 40, ship.x));
  ship.y = Math.max(40, Math.min(world.size - 40, ship.y));

  // The wake: the last few seconds of track, which the renderer draws as foam.
  if (ship.speed > 12) {
    const last = ship.wake[ship.wake.length - 1];
    if (!last || Math.hypot(last.x - ship.x, last.y - ship.y) > 14) {
      ship.wake.push({ x: ship.x, y: ship.y, age: 0 });
      if (ship.wake.length > 26) ship.wake.shift();
    }
  }
  for (const point of ship.wake) point.age += dt;

  for (const side of ['port', 'starboard']) ship.reload[side] = Math.max(0, ship.reload[side] - dt);
  ship.morale = Math.max(0.2, Math.min(1, ship.morale + dt * 0.004));
}

/** Whether a broadside on `side` is loaded, manned and in range of nothing but water. */
export function canFire(ship, side) {
  return ship.reload[side] <= 0 && ship.crew >= 3 && ship.speed > 0;
}

/** How long a reload takes with this crew aboard. */
export function reloadTime(ship) {
  return Math.max(1.1, ship.spec.reload - ship.crew * COMBAT.reloadCrewBonus);
}

/** A hit on the hull: damage scaled by the shooter's guns, with a chance to start a leak. */
export function damageShip(ship, amount) {
  ship.hull = Math.max(0, ship.hull - amount);
  ship.morale = Math.max(0.2, ship.morale - amount * 0.004);
  ship.shake = Math.min(1, ship.shake + amount * 0.02);
  if (ship.hull <= 0) ship.sinking = 1;
  return ship.hull <= 0;
}
