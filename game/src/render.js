// The sea on screen: charted water with its depth rings, coasts and palms, hulls drawn as
// silhouettes that read at a glance, the wake behind them, and the arc a broadside would sweep.

import { VIEW, SEA, PALETTE, FONT, COMBAT, SHIPS, CAMERA } from './config.js';
import { muzzlePoint } from './combat.js';

/** A camera that follows a ship with a little look-ahead, kept inside the world. */
export function createCamera(ship) {
  return { x: ship.x, y: ship.y };
}

export function stepCamera(camera, ship, world, dt) {
  const lead = ship.speed * 0.35;
  const wantX = ship.x + Math.cos(ship.heading) * lead;
  const wantY = ship.y + Math.sin(ship.heading) * lead;
  camera.x += (wantX - camera.x) * Math.min(1, dt * 2.4);
  camera.y += (wantY - camera.y) * Math.min(1, dt * 2.4);
  const halfX = VIEW.width / 2 / CAMERA.zoom;
  const halfY = VIEW.height / 2 / CAMERA.zoom;
  camera.x = Math.max(halfX, Math.min(world.size - halfX, camera.x));
  camera.y = Math.max(halfY, Math.min(world.size - halfY, camera.y));
}

/** Shade the open water by depth, so the chart reads as a sea and not a flat field. */
function drawSea(ctx, world, camera, time, half) {
  const left = camera.x - half.x;
  const top = camera.y - half.y;
  const width = half.x * 2;
  const height = half.y * 2;
  const gradient = ctx.createLinearGradient(0, top, 0, top + height);
  gradient.addColorStop(0, SEA.mid);
  gradient.addColorStop(0.5, SEA.deep);
  gradient.addColorStop(1, SEA.mid);
  ctx.fillStyle = gradient;
  ctx.fillRect(left, top, width, height);

  const cell = 150;
  for (let y = top - cell; y < top + height + cell; y += cell) {
    for (let x = left - cell; x < left + width + cell; x += cell) {
      const depth = world.depthAt(x, y);
      if (depth > 620) continue;
      const closeness = Math.max(0, 1 - depth / 620);
      ctx.fillStyle = `rgba(58, 168, 168, ${0.14 * closeness * closeness})`;
      ctx.fillRect(x, y, cell + 1, cell + 1);
    }
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(214, 240, 236, 0.085)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 80; i += 1) {
    const phase = i * 137.5;
    const x = left + ((phase * 7.3 + time * 11) % (width + 400)) - 200;
    const y = top + ((phase * 3.7 + Math.sin(time * 0.3 + i) * 30) % (height + 200)) - 100;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 46, y - 7, x + 96, y + 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A closed coast, scaled about the island's centre. */
function coastPath(ctx, island, scale) {
  ctx.beginPath();
  for (let i = 0; i < island.points.length; i += 1) {
    const p = island.points[i];
    if (i === 0) ctx.moveTo(island.x + p.x * scale, island.y + p.y * scale);
    else ctx.lineTo(island.x + p.x * scale, island.y + p.y * scale);
  }
  ctx.closePath();
}

/** One island: surf, beach, canopy, headlands, palms and the port that trades there. */
function drawIsland(ctx, island, time) {
  ctx.save();

  coastPath(ctx, island, 1.1);
  ctx.fillStyle = 'rgba(198, 234, 228, 0.16)';
  ctx.fill();

  coastPath(ctx, island, 1.0);
  ctx.fillStyle = island.tint.sand;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  coastPath(ctx, island, 0.9);
  ctx.fillStyle = island.tint.grass;
  ctx.fill();

  // Canopy: small crowns clipped to the island, dense at the middle and thinner at the shore.
  ctx.save();
  coastPath(ctx, island, 0.78);
  ctx.clip();
  for (let i = 0; i < 46; i += 1) {
    const angle = (i * 2.399 + island.id) % (Math.PI * 2);
    const radius = island.radius * (0.12 + ((i * 37) % 100) / 130);
    const x = island.x + Math.cos(angle) * radius;
    const y = island.y + Math.sin(angle) * radius * 0.8;
    const size = 14 + ((i * 53) % 17);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(24, 62, 38, 0.55)' : 'rgba(46, 92, 56, 0.5)';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Headlands: a few pale rocks breaking the green.
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + island.id * 0.6;
    const radius = island.radius * 0.42;
    ctx.fillStyle = island.tint.rock;
    ctx.beginPath();
    ctx.ellipse(island.x + Math.cos(angle) * radius, island.y + Math.sin(angle) * radius * 0.8, 30, 20, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  // Palms along the beach, as dark crowns with a lit side.
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2 + island.id * 0.9;
    const radius = island.radius * 0.66;
    const x = island.x + Math.cos(angle) * radius;
    const y = island.y + Math.sin(angle) * radius * 0.8;
    ctx.fillStyle = island.tint.palm;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(150, 200, 120, 0.35)';
    ctx.beginPath();
    ctx.arc(x - 3, y - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // The port: a jetty, warehouses and a lantern that breathes.
  const px = island.port.x;
  const py = island.port.y;
  const toSea = Math.atan2(py - island.y, px - island.x);
  ctx.strokeStyle = '#7a5636';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(toSea) * 34, py + Math.sin(toSea) * 34);
  ctx.stroke();
  ctx.fillStyle = '#e6d6b0';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(px - Math.cos(toSea) * (8 + i * 12) - 5, py - Math.sin(toSea) * (8 + i * 12) - 5, 10, 10);
  }
  const glow = 0.55 + 0.45 * Math.sin(time * 2 + island.id);
  ctx.fillStyle = `rgba(240, 196, 96, ${0.55 + glow * 0.45})`;
  ctx.beginPath();
  ctx.arc(px + Math.cos(toSea) * 34, py + Math.sin(toSea) * 34, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `600 15px ${FONT.chart}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 18, 24, 0.8)';
  ctx.fillText(island.name.toUpperCase(), island.x + 1, island.y - island.radius * 0.62 + 1);
  ctx.fillStyle = 'rgba(240, 232, 210, 0.95)';
  ctx.fillText(island.name.toUpperCase(), island.x, island.y - island.radius * 0.62);
  ctx.restore();
}

/** A chart's own furniture: a rose and its rhumb lines, faint on the water. */
function drawChartWatermark(ctx, world, camera, half) {
  const cx = world.size / 2;
  const cy = world.size / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 214, 176, 0.07)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * world.size, cy + Math.sin(a) * world.size);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.5;
  for (const r of [120, 220, 320]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
    ctx.lineTo(cx + Math.cos(a + 0.2) * 210, cy + Math.sin(a + 0.2) * 210);
    ctx.lineTo(cx + Math.cos(a) * 320, cy + Math.sin(a) * 320);
    ctx.lineTo(cx + Math.cos(a - 0.2) * 210, cy + Math.sin(a - 0.2) * 210);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

/** The depth rings and soundings that make the water a chart. */
function drawSoundings(ctx, world, camera, half) {
  const left = camera.x - half.x;
  const top = camera.y - half.y;
  ctx.save();
  ctx.strokeStyle = SEA.contour;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([9, 12]);
  for (const island of world.islands) {
    if (Math.abs(island.x - camera.x) > half.x + 900 || Math.abs(island.y - camera.y) > half.y + 900) continue;
    for (const scale of [1.45, 2.1, 2.9]) {
      coastPath(ctx, island, scale);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.font = `11px ${FONT.chart}`;
  ctx.fillStyle = SEA.chart;
  ctx.textAlign = 'left';
  for (let gx = 0; gx < half.x * 2; gx += 260) {
    for (let gy = 0; gy < half.y * 2; gy += 210) {
      const wx = Math.round((left + gx) / 100);
      const wy = Math.round((top + gy) / 100);
      if ((wx + wy) % 3 !== 0) continue;
      const depth = world.depthAt(left + gx, top + gy);
      if (depth < 40) continue;
      ctx.fillText(String(Math.round(depth / 10)), left + gx, top + gy);
    }
  }
  ctx.restore();
}

/** A hull from above: deck, gun ports, masts with square sails, and an ensign that shows whose she is. */
export function drawShip(ctx, ship, time, hostile) {
  const spec = ship.spec;
  const length = spec.length;
  const beam = spec.beam;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);

  if (ship.wake.length > 1) {
    ctx.save();
    for (const side of [-1, 1]) {
      for (let i = 1; i < ship.wake.length; i += 1) {
        const a = ship.wake[i - 1];
        const b = ship.wake[i];
        const fade = 1 - b.age / 2.2;
        if (fade <= 0) continue;
        const spreadA = side * (3 + a.age * 12);
        const spreadB = side * (3 + b.age * 12);
        ctx.strokeStyle = `rgba(216, 240, 236, ${0.34 * fade})`;
        ctx.lineCap = 'round';
        ctx.lineWidth = 3 + fade * 5;
        ctx.beginPath();
        ctx.moveTo(a.x - ship.x + spreadA, a.y - ship.y + spreadA * 0.4);
        ctx.lineTo(b.x - ship.x + spreadB, b.y - ship.y + spreadB * 0.4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  ctx.rotate(ship.heel * 0.05);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;

  // Hull: a pointed bow, a squared stern with a slight tumblehome.
  const hull = new Path2D();
  hull.moveTo(length * 0.5, 0);
  hull.quadraticCurveTo(length * 0.3, -beam * 0.52, -length * 0.1, -beam * 0.5);
  hull.lineTo(-length * 0.42, -beam * 0.36);
  hull.lineTo(-length * 0.44, beam * 0.36);
  hull.lineTo(-length * 0.1, beam * 0.5);
  hull.quadraticCurveTo(length * 0.3, beam * 0.52, length * 0.5, 0);
  hull.closePath();
  ctx.fillStyle = PALETTE.hull;
  ctx.fill(hull);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(246, 234, 208, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke(hull);

  // Deck: a lighter plank field inset from the rail.
  const deck = new Path2D();
  deck.moveTo(length * 0.46, 0);
  deck.quadraticCurveTo(length * 0.26, -beam * 0.42, -length * 0.06, -beam * 0.4);
  deck.lineTo(-length * 0.38, -beam * 0.3);
  deck.lineTo(-length * 0.38, beam * 0.3);
  deck.lineTo(-length * 0.06, beam * 0.4);
  deck.quadraticCurveTo(length * 0.26, beam * 0.42, length * 0.46, 0);
  deck.closePath();
  ctx.fillStyle = PALETTE.deck;
  ctx.fill(deck);

  ctx.save();
  ctx.clip(deck);
  ctx.strokeStyle = 'rgba(58, 38, 22, 0.35)';
  ctx.lineWidth = 1.2;
  for (let x = -length * 0.34; x < length * 0.4; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, -beam);
    ctx.lineTo(x, beam);
    ctx.stroke();
  }
  ctx.restore();

  // Gun ports: a row along each side, which is what a broadside is aimed by.
  ctx.fillStyle = PALETTE.ink;
  for (let i = 0; i < spec.guns; i += 1) {
    const t = (i / Math.max(1, spec.guns - 1) - 0.5) * length * 0.6;
    for (const side of [-1, 1]) {
      ctx.fillRect(t - 4, side * beam * 0.44 - 3, 8, 6);
    }
  }

  // Stern castle and bowsprit, so the two ends read differently at a glance.
  ctx.fillStyle = PALETTE.hullLight;
  ctx.fillRect(-length * 0.46, -beam * 0.3, length * 0.1, beam * 0.6);
  ctx.strokeStyle = PALETTE.hullLight;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.lineTo(length * 0.62, 0);
  ctx.stroke();

  // Masts and sails: seen from above a sail is a curve across the beam, drawn as a lens that
  // widens with the canvas set.
  const belly = 0.75 + ship.sail * 0.5;
  for (let m = 0; m < spec.masts; m += 1) {
    const mx = length * (0.2 - m * 0.19);
    ctx.strokeStyle = '#1d130c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mx, -beam * 0.2);
    ctx.lineTo(mx, beam * 0.2);
    ctx.stroke();
    ctx.fillStyle = hostile ? '#e6d8c8' : PALETTE.sail;
    ctx.beginPath();
    ctx.ellipse(mx + length * 0.03, 0, length * 0.062 * belly, beam * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hostile ? 'rgba(150, 62, 48, 0.85)' : PALETTE.sailShade;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // A sloop's jib: a narrow triangle from the bowsprit to the foremast, under the main sail.
  if (spec.masts === 1) {
    ctx.fillStyle = hostile ? '#d9c9b9' : PALETTE.sailShade;
    ctx.beginPath();
    ctx.moveTo(length * 0.56, 0);
    ctx.lineTo(length * 0.24, -beam * 0.2);
    ctx.lineTo(length * 0.24, beam * 0.2);
    ctx.closePath();
    ctx.fill();
  }

  // The ensign: the player's the chart's gold, a privateer's the hostile red.
  ctx.fillStyle = hostile ? PALETTE.hostile : PALETTE.gold;
  const flutter = Math.sin(time * 6 + ship.x * 0.01) * 4;
  ctx.beginPath();
  ctx.moveTo(-length * 0.44, -beam * 0.08);
  ctx.lineTo(-length * 0.44 - 26, -beam * 0.08 + flutter);
  ctx.lineTo(-length * 0.44, -beam * 0.08 + 12);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/** The arc a broadside would sweep: two dotted edges, tick marks and the ring where shot lands. */
export function drawCannonArc(ctx, ship, side, time, loaded) {
  const muzzle = muzzlePoint(ship, side);
  const color = loaded ? 'rgba(240, 196, 96, 0.85)' : 'rgba(170, 190, 196, 0.4)';
  const reach = COMBAT.range;
  const spread = COMBAT.spread * 0.85;
  ctx.save();
  ctx.translate(muzzle.x, muzzle.y);
  ctx.rotate(muzzle.angle);

  ctx.fillStyle = loaded ? 'rgba(240, 196, 96, 0.045)' : 'rgba(170, 190, 196, 0.02)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, reach, -spread, spread);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 9]);
  for (const edge of [-spread, spread]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(edge) * reach, Math.sin(edge) * reach);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 3);
  ctx.beginPath();
  ctx.arc(0, 0, reach, -spread, spread);
  ctx.stroke();

  ctx.globalAlpha = 0.9;
  for (let i = 1; i <= 4; i += 1) {
    const r = (reach / 4) * i;
    for (const edge of [-spread, spread]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(edge) * (r - 6), Math.sin(edge) * (r - 6));
      ctx.lineTo(Math.cos(edge) * (r + 6), Math.sin(edge) * (r + 6));
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Round shot, splashes, smoke and the numbers that float up from a hit. */
export function drawBattle(ctx, battle) {
  for (const ball of battle.balls) {
    ctx.fillStyle = 'rgba(20, 24, 26, 0.9)';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 232, 214, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.02, ball.y - ball.vy * 0.02);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  for (const splash of battle.splashes) {
    const t = 1 - splash.life / splash.max;
    ctx.strokeStyle = `rgba(226, 244, 240, ${0.7 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(splash.x, splash.y, 8 + t * 30, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const puff of battle.smoke) {
    ctx.fillStyle = `rgba(228, 222, 208, ${0.2 * Math.max(0, puff.life)})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.size * (1.5 - puff.life * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = `700 16px ${FONT.mono}`;
  ctx.textAlign = 'center';
  for (const float of battle.floats) {
    ctx.fillStyle = float.tone === 'sink' ? 'rgba(217, 86, 63, 0.95)' : `rgba(240, 196, 96, ${Math.min(1, float.life)})`;
    ctx.fillText(float.text, float.x, float.y);
  }
}

/** Draw the whole sea: water, chart, coasts, every hull, the guns and the shot. */
export function drawScene(ctx, state) {
  const { world, camera, ships, player, battle, time, night } = state;
  const zoom = CAMERA.zoom;
  const half = { x: VIEW.width / 2 / zoom, y: VIEW.height / 2 / zoom };
  ctx.save();
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x, -camera.y);
  drawSea(ctx, world, camera, time, half);
  drawChartWatermark(ctx, world, camera, half);
  drawSoundings(ctx, world, camera, half);
  for (const island of world.islands) {
    if (Math.abs(island.x - camera.x) > half.x + 700 || Math.abs(island.y - camera.y) > half.y + 700) continue;
    drawIsland(ctx, island, time);
  }
  if (state.aim) drawCannonArc(ctx, player, state.aim, time, player.reload[state.aim] <= 0);
  for (const ship of ships) {
    if (ship === player) continue;
    if (Math.abs(ship.x - camera.x) > half.x + 250 || Math.abs(ship.y - camera.y) > half.y + 250) continue;
    drawShip(ctx, ship, time, ship.faction !== 'player');
  }
  drawShip(ctx, player, time, false);
  drawBattle(ctx, battle);
  if (night) {
    ctx.fillStyle = 'rgba(6, 14, 34, 0.62)';
    ctx.fillRect(camera.x - half.x * 2, camera.y - half.y * 2, half.x * 4, half.y * 4);
    const lamp = ctx.createRadialGradient(player.x, player.y, 30, player.x, player.y, 380);
    lamp.addColorStop(0, 'rgba(244, 202, 110, 0.42)');
    lamp.addColorStop(1, 'rgba(244, 202, 110, 0)');
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 380, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const vignette = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.35, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(2, 10, 16, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** A name a hull class is known by, for the panels. */
export function className(ship) {
  return SHIPS[ship.classId]?.name ?? 'Sail';
}
