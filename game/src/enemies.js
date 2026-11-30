// The privateers: what a hostile sail does with no captain aboard. Each one closes to broadside
// range, keeps her guns to the target, and breaks off when her hull is low.

import { COMBAT } from './config.js';
import { fireBroadside, inArc } from './combat.js';
import { angleDelta } from './wind.js';

const HUNT_RANGE = 1000;
const BREAK_OFF_HULL = 0.28;

/** Steer toward a bearing without overshooting: the rudder the hull needs this frame. */
function steerToward(ship, bearing, dt, gain = 1.6) {
  const delta = angleDelta(ship.heading, bearing);
  ship.heading += Math.max(-1, Math.min(1, delta * gain)) * ship.spec.turn * dt;
}

/** One step for every privateer: hunt, hold the beam on the target, fire when it bears. */
export function stepPrivateers(ships, player, wind, dt, battle, rng, log) {
  for (const ship of ships) {
    if (ship.faction === 'player' || ship.sinking) continue;
    const distance = Math.hypot(player.x - ship.x, player.y - ship.y);
    const bearing = Math.atan2(player.y - ship.y, player.x - ship.x);
    ship.sail = 0.85;

    if (ship.hull / ship.hullMax < BREAK_OFF_HULL) {
      steerToward(ship, bearing + Math.PI, dt, 1.2);
      ship.sail = 1;
    } else if (distance > COMBAT.range * 0.62 && distance < HUNT_RANGE) {
      steerToward(ship, bearing, dt);
    } else if (distance <= COMBAT.range * 0.62) {
      // Inside the guns' reach: swing the beam onto the target and hold the range.
      const side = angleDelta(bearing, ship.heading) > 0 ? 'starboard' : 'port';
      const beam = bearing + (side === 'starboard' ? -Math.PI / 2 : Math.PI / 2);
      steerToward(ship, beam, dt, 1.1);
      ship.sail = 0.45;
    }

    if (distance < COMBAT.range && (inArc(ship, 'port', player) || inArc(ship, 'starboard', player))) {
      const side = inArc(ship, 'port', player) ? 'port' : 'starboard';
      if (fireBroadside(ship, side, battle, rng)) {
        log.push({ text: `${ship.name} fires a broadside`, life: 4 });
      }
    }
  }
}
