// The captain's panels: hull and crew, the hold with what each good is worth here, the wind rose,
// the chart in the corner, and the harbour ledger a ship opens when she ties up.

import { VIEW, PALETTE, FONT, GOODS, COMBAT } from './config.js';
import { cargoUsed, cargoFree } from './ship.js';
import { priceAt, offerAt, crewPrice, repairCost } from './trade.js';
import { pointOfSailName, bearingName } from './wind.js';

/** A rounded panel with the chart's ink edge. */
function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.font = `600 11px ${FONT.ui}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'left';
    ctx.fillText(title.toUpperCase(), x + 14, y + 20);
  }
}

function bar(ctx, x, y, w, h, fraction, color, back = 'rgba(255,255,255,0.12)') {
  ctx.fillStyle = back;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(2, w * Math.max(0, Math.min(1, fraction))), h, h / 2);
  ctx.fill();
}

/** The hull, crew and purse, in the top-left corner. */
function drawShipPanel(ctx, player) {
  const x = 20;
  const y = 20;
  panel(ctx, x, y, 286, 104);
  ctx.font = `700 19px ${FONT.chart}`;
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.fillText(player.name, x + 14, y + 46);
  ctx.font = `11px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${player.spec.name.toUpperCase()} · ${player.crew} HANDS`, x + 14, y + 64);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `10px ${FONT.ui}`;
  ctx.fillText('HULL', x + 14, y + 82);
  bar(ctx, x + 48, y + 74, 150, 8, player.hull / player.hullMax, player.hull / player.hullMax > 0.35 ? PALETTE.crew : PALETTE.hostile);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 15px ${FONT.mono}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${player.gold}`, x + 272, y + 84);
  ctx.font = `10px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('GOLD', x + 272, y + 96);
}

/** The hold, one line per good, with the local price so the trade reads at a glance. */
function drawCargoPanel(ctx, player, port) {
  const x = 20;
  const h = 30 + GOODS.length * 26 + 34;
  const y = VIEW.height - h - 20;
  panel(ctx, x, y, 300, h, 'Hold');
  let row = y + 44;
  for (const good of GOODS) {
    const held = player.hold[good.id] ?? 0;
    ctx.fillStyle = good.color;
    ctx.beginPath();
    ctx.roundRect(x + 14, row - 9, 10, 10, 2);
    ctx.fill();
    ctx.font = `13px ${FONT.ui}`;
    ctx.fillStyle = held > 0 ? PALETTE.text : 'rgba(242, 236, 224, 0.45)';
    ctx.textAlign = 'left';
    ctx.fillText(good.name, x + 32, row);
    ctx.font = `600 13px ${FONT.mono}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = held > 0 ? PALETTE.gold : 'rgba(242, 236, 224, 0.3)';
    ctx.fillText(String(held), x + 150, row);
    if (port) {
      ctx.font = `11px ${FONT.mono}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`buy ${priceAt(port, good.id)}`, x + 226, row);
      ctx.fillStyle = PALETTE.crew;
      ctx.fillText(`sell ${offerAt(port, good.id)}`, x + 284, row);
    }
    row += 26;
  }
  const used = cargoUsed(player);
  ctx.font = `10px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText(`HOLD ${used} / ${player.spec.hold}`, x + 14, y + h - 14);
  bar(ctx, x + 110, y + h - 22, 176, 7, used / player.spec.hold, PALETTE.crew);
}

/** The wind rose: where it blows from, how hard, and what that angle is called. */
function drawWindRose(ctx, player, wind) {
  const cx = VIEW.width - 92;
  const cy = 92;
  panel(ctx, cx - 62, cy - 72, 124, 150);
  ctx.save();
  ctx.translate(cx, cy - 6);
  ctx.strokeStyle = 'rgba(232, 214, 176, 0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
    ctx.lineTo(Math.cos(a) * 36, Math.sin(a) * 36);
    ctx.stroke();
  }
  ctx.rotate(wind.dir);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(6, -8);
  ctx.lineTo(6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 196, 96, 0.45)';
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-30, 0);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = `700 13px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`WIND ${bearingName(wind.dir)}`, cx, cy + 44);
  ctx.font = `11px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${(wind.strength * 12).toFixed(0)} kn · ${pointOfSailName(player.heading, wind.dir)}`, cx, cy + 60);
}

/** The chart in the corner: the islands, the player's wake and every sail in sight. */
function drawChart(ctx, world, player, ships) {
  const size = 168;
  const x = VIEW.width - size - 20;
  const y = VIEW.height - size - 20;
  panel(ctx, x - 8, y - 26, size + 16, size + 34, 'Chart');
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  ctx.fillStyle = 'rgba(9, 34, 44, 0.9)';
  ctx.fillRect(x, y, size, size);
  const scale = size / world.size;
  for (const island of world.islands) {
    ctx.fillStyle = island.tint.grass;
    ctx.beginPath();
    ctx.arc(x + island.x * scale, y + island.y * scale, Math.max(2, island.radius * scale * 0.8), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const ship of ships) {
    if (ship === player) continue;
    ctx.fillStyle = PALETTE.hostile;
    ctx.beginPath();
    ctx.arc(x + ship.x * scale, y + ship.y * scale, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x + player.x * scale, y + player.y * scale, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The helm line: what each key does, and how fast the hull is making way. */
function drawHelmLine(ctx, player, wind) {
  const knots = (player.speed / 18).toFixed(1);
  ctx.textAlign = 'center';
  ctx.font = `700 13px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${knots} kn`, VIEW.width / 2, VIEW.height - 52);
  ctx.font = `11px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('W / S  sails     A / D  helm     Q / E  broadside     SPACE  harbour', VIEW.width / 2, VIEW.height - 30);
  if (player.grounded) {
    ctx.font = `700 14px ${FONT.ui}`;
    ctx.fillStyle = PALETTE.hostile;
    ctx.fillText('Aground — back the sails to get off', VIEW.width / 2, VIEW.height - 74);
  }
}

/** The last few things that happened, kept short and in the corner of the eye. */
function drawLog(ctx, log) {
  ctx.textAlign = 'left';
  ctx.font = `12px ${FONT.ui}`;
  let y = 150;
  for (const entry of log.slice(-5)) {
    ctx.fillStyle = `rgba(242, 236, 224, ${Math.min(0.9, entry.life)})`;
    ctx.fillText(entry.text, 26, y);
    y += 19;
  }
}

/** The harbour ledger: what the port asks, what it pays, and what a hand or a repair costs. */
export function drawPortPanel(ctx, player, port, message) {
  const w = 520;
  const h = 420;
  const x = (VIEW.width - w) / 2 + 90;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = 'rgba(4, 14, 19, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.font = `700 26px ${FONT.chart}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(port.name, x + 24, y + 46);
  ctx.font = `12px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Wants ${port.wants} · sells ${port.sells} · ${player.crew} hands aboard · ${player.gold} gold`, x + 24, y + 68);

  ctx.font = `600 11px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('GOOD', x + 24, y + 100);
  ctx.fillText('ABOARD', x + 220, y + 100);
  ctx.fillText('BUY', x + 320, y + 100);
  ctx.fillText('SELL', x + 400, y + 100);
  let row = y + 130;
  for (const good of GOODS) {
    ctx.fillStyle = good.color;
    ctx.beginPath();
    ctx.roundRect(x + 24, row - 10, 10, 10, 2);
    ctx.fill();
    ctx.font = `14px ${FONT.ui}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(good.name, x + 44, row);
    ctx.font = `600 14px ${FONT.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(player.hold[good.id] ?? 0), x + 250, row);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(String(priceAt(port, good.id)), x + 350, row);
    ctx.fillStyle = PALETTE.crew;
    ctx.fillText(String(offerAt(port, good.id)), x + 430, row);
    ctx.textAlign = 'left';
    row += 30;
  }

  ctx.font = `12px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('1-5 buy ten   ·   SHIFT + 1-5 sell ten   ·   H hire a hand   ·   R repair   ·   SPACE put to sea', x + 24, y + h - 52);
  ctx.font = `13px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`Hand ${crewPrice(player)} gold · Repair ${repairCost(player)} gold · Hold ${cargoUsed(player)}/${player.spec.hold}`, x + 24, y + h - 28);
  if (message) {
    ctx.fillStyle = PALETTE.crew;
    ctx.textAlign = 'right';
    ctx.fillText(message, x + w - 24, y + h - 28);
    ctx.textAlign = 'left';
  }
}

/** Everything the captain sees, drawn once a frame. */
export function drawHud(ctx, state) {
  const { player, wind, ships, world, log, port, portMessage, time } = state;
  drawShipPanel(ctx, player);
  drawCargoPanel(ctx, player, port ? port.port : null);
  drawWindRose(ctx, player, wind);
  drawChart(ctx, world, player, ships);
  drawHelmLine(ctx, player, wind);
  drawLog(ctx, log);

  const gunsReady = player.reload.port <= 0 && player.reload.starboard <= 0;
  ctx.textAlign = 'right';
  ctx.font = `11px ${FONT.ui}`;
  ctx.fillStyle = gunsReady ? PALETTE.gold : PALETTE.muted;
  ctx.textAlign = 'center';
  ctx.fillText(gunsReady ? 'GUNS RUN OUT' : `RELOADING ${Math.max(player.reload.port, player.reload.starboard).toFixed(1)}s`, VIEW.width - 92, 212);

  if (port) drawPortPanel(ctx, player, port.port, portMessage);
  if (state.banner) {
    ctx.textAlign = 'center';
    ctx.font = `700 30px ${FONT.chart}`;
    ctx.fillStyle = `rgba(240, 196, 96, ${Math.min(1, state.banner.life)})`;
    ctx.fillText(state.banner.text, VIEW.width / 2, 120);
    ctx.font = `13px ${FONT.ui}`;
    ctx.fillStyle = `rgba(242, 236, 224, ${Math.min(0.9, state.banner.life)})`;
    ctx.fillText(state.banner.sub, VIEW.width / 2, 146);
  }
}

/** The title card a fresh run opens on. */
export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(4, 14, 19, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `700 74px ${FONT.chart}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('SALTSWORN', VIEW.width / 2, VIEW.height / 2 - 30);
  ctx.font = `16px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('A charted sea, a hold to fill, and every sail a question', VIEW.width / 2, VIEW.height / 2 + 12);
  ctx.font = `13px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('press ENTER to weigh anchor', VIEW.width / 2, VIEW.height / 2 + 62);
}
