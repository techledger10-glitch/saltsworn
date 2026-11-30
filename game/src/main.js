// The game itself: it builds the sea, runs the clock, reads the helm and the ledger, and draws a
// frame. Everything else is a module with one job; this file only joins them.

import { VIEW, STEP, WORLD, GOODS } from './config.js';
import { makeRng } from './rng.js';
import { createWorld, openWater } from './world.js';
import { createWind } from './wind.js';
import { createShip, stepShip } from './ship.js';
import { createBattle, fireBroadside, stepBattle } from './combat.js';
import { stepPrivateers } from './enemies.js';
import { buy, sell, hire, repair } from './trade.js';
import { createCamera, stepCamera, drawScene } from './render.js';
import { drawHud, drawTitle } from './hud.js';
import { createInput } from './input.js';
import { poseShot } from './shots.js';

const PRIVATEER_NAMES = ['Cormorant', 'Grey Gull', 'Iron Wage', 'Bitter Wind'];

/** A fresh sea, a sloop under a captain, and three sails that mean her no good. */
export function createGame(seed) {
  const world = createWorld(seed);
  const rng = makeRng(seed * 977 + 13);
  const wind = createWind(rng);
  const player = createShip('sloop', world.spawn.x, world.spawn.y, -Math.PI / 2, 'player', 'Saltsworn');
  player.gold = 140;
  player.hold = { rum: 6, powder: 3 };
  const ships = [player];
  for (let i = 0; i < 3; i += 1) {
    const spot = openWater(world, rng, 420);
    const sail = createShip('privateer', spot.x, spot.y, rng.range(0, Math.PI * 2), 'privateer', PRIVATEER_NAMES[i]);
    sail.gold = rng.int(40, 120);
    ships.push(sail);
  }
  return {
    mode: 'title',
    seed,
    world,
    wind,
    rng,
    ships,
    player,
    battle: createBattle(),
    camera: createCamera(player),
    log: [{ text: 'The sea is charted. Fill the hold and mind the red sails.', life: 9 }],
    port: null,
    portMessage: '',
    banner: null,
    time: 0,
    aim: null,
    night: false,
  };
}

/** Tie up at the nearest harbour, or put back to sea. */
export function toggleHarbour(game) {
  if (game.port) {
    game.port = null;
    game.portMessage = '';
    return;
  }
  const island = game.world.portNear(game.player.x, game.player.y);
  if (!island) return;
  game.port = island;
  game.player.speed = 0;
  game.player.sail = 0;
}

/** The ledger's keys while a ship is tied up: buy, sell, hire, repair. */
export function handlePortKeys(game, input) {
  const port = game.port.port;
  GOODS.forEach((good, index) => {
    if (!input.hit(`Digit${index + 1}`)) return;
    if (input.down('shift')) {
      const count = sell(game.player, port, good.id, 10);
      game.portMessage = count > 0 ? `Sold ${count} ${good.name}` : `No ${good.name} to sell`;
    } else {
      const count = buy(game.player, port, good.id, 10);
      game.portMessage = count > 0 ? `Bought ${count} ${good.name}` : 'No gold or no room';
    }
  });
  if (input.hit('hire')) game.portMessage = hire(game.player) ? 'A hand signed on' : 'Not enough gold';
  if (input.hit('repair')) game.portMessage = repair(game.player) ? 'Hull patched' : 'Nothing to repair';
}

/** One fixed step of the world. */
export function stepGame(game, input, dt) {
  game.time += dt;
  game.wind.step(dt);

  if (game.mode === 'title') {
    if (input.hit('start')) game.mode = 'sail';
    return;
  }

  if (game.port) {
    handlePortKeys(game, input);
    if (input.hit('dock')) toggleHarbour(game);
    return;
  }

  stepShip(game.player, dt, game.wind, input.controls(), game.world);

  game.aim = input.down('port') ? 'port' : input.down('starboard') ? 'starboard' : null;
  if (input.hit('port') && fireBroadside(game.player, 'port', game.battle, game.rng)) {
    game.log.push({ text: 'Port broadside away', life: 3 });
  }
  if (input.hit('starboard') && fireBroadside(game.player, 'starboard', game.battle, game.rng)) {
    game.log.push({ text: 'Starboard broadside away', life: 3 });
  }
  if (input.hit('dock')) toggleHarbour(game);

  stepPrivateers(game.ships, game.player, game.wind, dt, game.battle, game.rng, game.log);
  stepBattle(game.battle, dt, game.ships);
  stepCamera(game.camera, game.player, game.world, dt);

  for (const ship of game.ships) {
    if (ship !== game.player && ship.sinking > 0 && !ship.paid) {
      ship.paid = true;
      game.player.gold += 90;
      game.log.push({ text: `${ship.name} struck her colours: 90 gold in prize`, life: 6 });
      game.banner = { text: 'PRIZE TAKEN', sub: `${ship.name} is yours`, life: 3 };
    }
  }
  if (game.player.sinking > 0 && !game.banner) {
    game.banner = { text: 'STRUCK', sub: 'press ENTER for a new sea', life: 999 };
    if (input.hit('start')) {
      Object.assign(game, createGame(game.seed + 1));
      game.mode = 'sail';
    }
  }

  for (const entry of game.log) entry.life -= dt;
  game.log = game.log.filter((entry) => entry.life > 0);
  if (game.banner && game.banner.life < 900) {
    game.banner.life -= dt;
    if (game.banner.life <= 0) game.banner = null;
  }
}

/** Draw one frame: the sea, then the panels over it. */
export function renderFrame(game, ctx) {
  drawScene(ctx, {
    world: game.world,
    camera: game.camera,
    ships: game.ships,
    player: game.player,
    battle: game.battle,
    time: game.time,
    aim: game.aim,
    night: game.night,
  });
  drawHud(ctx, {
    player: game.player,
    wind: game.wind,
    ships: game.ships,
    world: game.world,
    log: game.log,
    port: game.port,
    portMessage: game.portMessage,
    banner: game.banner,
    time: game.time,
  });
  if (game.mode === 'title') drawTitle(ctx, game.time);
}

/** Boot: size the canvas, build a sea, pose a screenshot or run the clock. */
export function boot() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed')) || WORLD.seed;
  const shot = params.get('shot');
  const game = createGame(seed);
  if (shot) {
    poseShot(game, shot);
    renderFrame(game, ctx);
    return;
  }
  const input = createInput(canvas);
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      stepGame(game, input, STEP);
      input.endFrame();
      accumulator -= STEP;
    }
    renderFrame(game, ctx);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') boot();
