// The harbour trade: what each port asks for a good and pays for it, and the three things a captain
// spends gold on, cargo, crew and repairs.

import { GOODS } from './config.js';
import { cargoFree } from './ship.js';

/** The price a port asks for one unit of `goodId`. */
export function priceAt(port, goodId) {
  const good = GOODS.find((g) => g.id === goodId);
  let price = good.base * (1 + port.bias);
  if (port.sells === goodId) price *= 0.82;
  if (port.wants === goodId) price *= 1.06;
  return Math.max(4, Math.round(price));
}

/** What a port pays for one unit of `goodId`: a little under what it asks. */
export function offerAt(port, goodId) {
  const good = GOODS.find((g) => g.id === goodId);
  let price = good.base * (1 + port.bias) * 0.86;
  if (port.wants === goodId) price *= 1.38;
  if (port.sells === goodId) price *= 0.9;
  return Math.max(3, Math.round(price));
}

/** Buy up to `units` of a good, as far as gold and the hold allow. Returns the units bought. */
export function buy(ship, port, goodId, units) {
  const price = priceAt(port, goodId);
  const affordable = Math.floor(ship.gold / price);
  const count = Math.max(0, Math.min(units, affordable, cargoFree(ship)));
  if (count === 0) return 0;
  ship.gold -= count * price;
  ship.hold[goodId] = (ship.hold[goodId] ?? 0) + count;
  return count;
}

/** Sell up to `units` of a good. Returns the units sold. */
export function sell(ship, port, goodId, units) {
  const held = ship.hold[goodId] ?? 0;
  const count = Math.max(0, Math.min(units, held));
  if (count === 0) return 0;
  ship.gold += count * offerAt(port, goodId);
  ship.hold[goodId] = held - count;
  if (ship.hold[goodId] === 0) delete ship.hold[goodId];
  return count;
}

/** Hire one hand at a port: the price rises with the crew already aboard. */
export function crewPrice(ship) {
  return 25 + ship.crew * 6;
}

export function hire(ship) {
  const price = crewPrice(ship);
  if (ship.gold < price) return false;
  ship.gold -= price;
  ship.crew += 1;
  ship.morale = Math.min(1, ship.morale + 0.05);
  return true;
}

/** Careen and patch the hull at a port. */
export function repairCost(ship) {
  return Math.ceil((ship.hullMax - ship.hull) * 1.4);
}

export function repair(ship) {
  const cost = repairCost(ship);
  if (cost === 0 || ship.gold < cost) return false;
  ship.gold -= cost;
  ship.hull = ship.hullMax;
  return true;
}
