// The guns: a broadside throws a cone of round shot from one side of the hull, the shot flies, the
// water answers with a splash, and a ball that finds a hull takes a bite out of it.

import { COMBAT } from './config.js';
import { canFire, damageShip, reloadTime } from './ship.js';

/** The empty sea of a fight: round shot in the air, splashes, smoke and the numbers that float up. */
export function createBattle() {
  return { balls: [], splashes: [], smoke: [], floats: [], nextId: 1 };
}

/** Where a broadside's shot starts: just off the hull on `side`, where the gun deck is. */
export function muzzlePoint(ship, side) {
  const off = ship.heading + (side === 'port' ? -Math.PI / 2 : Math.PI / 2);
  return {
    x: ship.x + Math.cos(off) * ship.spec.beam * 0.55,
    y: ship.y + Math.sin(off) * ship.spec.beam * 0.55,
    angle: off,
  };
}

/** Fire one side. Returns true when the guns were ready and went off. */
export function fireBroadside(ship, side, battle, rng) {
  if (!canFire(ship, side)) return false;
  const muzzle = muzzlePoint(ship, side);
  const guns = ship.spec.guns;
  for (let i = 0; i < guns; i += 1) {
    const along = (i / Math.max(1, guns - 1) - 0.5) * ship.spec.length * 0.7;
    const spread = (rng.next() - 0.5) * COMBAT.spread * 2;
    battle.balls.push({
      id: battle.nextId++,
      x: muzzle.x + Math.cos(ship.heading) * along,
      y: muzzle.y + Math.sin(ship.heading) * along,
      vx: Math.cos(muzzle.angle + spread) * COMBAT.ballSpeed + Math.cos(ship.heading) * ship.speed * 0.35,
      vy: Math.sin(muzzle.angle + spread) * COMBAT.ballSpeed + Math.sin(ship.heading) * ship.speed * 0.35,
      life: COMBAT.range / COMBAT.ballSpeed,
      owner: ship,
      damage: COMBAT.damage * (1 + (ship.spec.guns - 2) * 0.06),
    });
  }
  for (let i = 0; i < 7; i += 1) {
    battle.smoke.push({
      x: muzzle.x + Math.cos(ship.heading) * (rng.next() - 0.5) * ship.spec.length * 0.6,
      y: muzzle.y + Math.sin(ship.heading) * (rng.next() - 0.5) * ship.spec.length * 0.6,
      vx: Math.cos(muzzle.angle) * rng.range(20, 70),
      vy: Math.sin(muzzle.angle) * rng.range(20, 70),
      life: rng.range(0.9, 1.7),
      size: rng.range(9, 20),
    });
  }
  ship.reload[side] = reloadTime(ship);
  ship.shake = Math.min(1, ship.shake + 0.55);
  ship.morale = Math.min(1, ship.morale + 0.02);
  return true;
}

/** Step every ball, splash, smoke puff and floating number in a fight. */
export function stepBattle(battle, dt, ships) {
  for (let i = battle.balls.length - 1; i >= 0; i -= 1) {
    const ball = battle.balls[i];
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.life -= dt;
    let hit = null;
    for (const ship of ships) {
      if (ship === ball.owner || ship.sinking) continue;
      if (Math.hypot(ship.x - ball.x, ship.y - ball.y) < ship.spec.length * 0.42) {
        hit = ship;
        break;
      }
    }
    if (hit) {
      const sank = damageShip(hit, ball.damage);
      battle.floats.push({ x: hit.x, y: hit.y - 20, text: `-${Math.round(ball.damage)}`, life: 1.1, tone: 'hit' });
      if (sank) battle.floats.push({ x: hit.x, y: hit.y - 44, text: 'struck', life: 2.4, tone: 'sink' });
      battle.balls.splice(i, 1);
      continue;
    }
    if (ball.life <= 0) {
      battle.splashes.push({ x: ball.x, y: ball.y, life: 0.75, max: 0.75 });
      battle.balls.splice(i, 1);
    }
  }
  for (let i = battle.splashes.length - 1; i >= 0; i -= 1) {
    battle.splashes[i].life -= dt;
    if (battle.splashes[i].life <= 0) battle.splashes.splice(i, 1);
  }
  for (let i = battle.smoke.length - 1; i >= 0; i -= 1) {
    const puff = battle.smoke[i];
    puff.x += puff.vx * dt;
    puff.y += puff.vy * dt;
    puff.vx *= 1 - dt * 1.4;
    puff.vy *= 1 - dt * 1.4;
    puff.life -= dt;
    if (puff.life <= 0) battle.smoke.splice(i, 1);
  }
  for (let i = battle.floats.length - 1; i >= 0; i -= 1) {
    battle.floats[i].life -= dt;
    battle.floats[i].y -= dt * 26;
    if (battle.floats[i].life <= 0) battle.floats.splice(i, 1);
  }
}

/** Whether a target lies inside a broadside's arc from `ship` on `side`: the renderer draws this. */
export function inArc(ship, side, target) {
  const off = ship.heading + (side === 'port' ? -Math.PI / 2 : Math.PI / 2);
  const toTarget = Math.atan2(target.y - ship.y, target.x - ship.x);
  let delta = Math.abs(((toTarget - off + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const distance = Math.hypot(target.x - ship.x, target.y - ship.y);
  return delta < COMBAT.spread * 1.6 && distance < COMBAT.range;
}
