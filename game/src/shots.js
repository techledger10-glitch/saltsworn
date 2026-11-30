// The screenshot scenes behind ?shot=cover|broadside|harbour|nightwatch. Each one poses the real
// state the renderer draws from, so a screenshot is the game's own code and never a mock-up.

/** Lay a wake behind a hull, as if she had been under way for a while. */
function trail(ship, heading, count = 22) {
  ship.wake = [];
  for (let i = count; i > 0; i -= 1) {
    ship.wake.push({
      x: ship.x - Math.cos(heading) * i * 13,
      y: ship.y - Math.sin(heading) * i * 13,
      age: (count - i) * 0.08,
    });
  }
}

/** Put a privateer at a bearing and distance from the player, under way on a given heading. */
function hostileAt(game, index, bearing, distance, heading) {
  const sail = game.ships[index];
  sail.x = game.player.x + Math.cos(bearing) * distance;
  sail.y = game.player.y + Math.sin(bearing) * distance;
  sail.heading = heading;
  sail.sail = 0.85;
  sail.speed = 95;
  trail(sail, heading, 16);
  return sail;
}

/** Frame the camera so the player sits at a chosen point on screen. */
function frameAt(game, screenX, screenY) {
  game.camera.x = game.player.x - (screenX - 640);
  game.camera.y = game.player.y - (screenY - 360);
}

export function poseShot(game, name) {
  const { player, world } = game;
  game.mode = 'sail';
  player.gold = 418;
  player.hold = { rum: 8, spice: 5, silk: 3, powder: 4, timber: 3 };

  if (name === 'cover') {
    const island = world.islands[0];
    player.x = island.x + island.radius * 2.6;
    player.y = island.y + island.radius * 0.4;
    player.heading = -0.97;
    player.sail = 0.95;
    player.speed = 150;
    player.hull = player.hullMax * 0.86;
    player.crew = 7;
    trail(player, player.heading);
    hostileAt(game, 1, 0.6, 300, 2.05);
    hostileAt(game, 2, -0.5, 700, 2.6);
    game.aim = 'starboard';
    frameAt(game, 700, 300);
    game.log = [
      { text: 'Cormorant bears south-east, guns run out', life: 6 },
      { text: 'Bought 10 spice at Cala Muerta for 512 gold', life: 6 },
      { text: 'Spice is worth 1,340 in Porto Vela', life: 6 },
    ];
    game.time = 12;
    return;
  }

  if (name === 'broadside') {
    const island = world.islands[1];
    player.x = island.x - island.radius * 1.6;
    player.y = island.y + island.radius * 0.1;
    player.heading = -2.14;
    player.sail = 0.7;
    player.speed = 110;
    player.hull = player.hullMax * 0.62;
    player.crew = 8;
    trail(player, player.heading);
    const target = hostileAt(game, 1, -0.57, 333, 1.0);
    target.hull = target.hullMax * 0.45;
    target.crew = 4;
    const muzzleAngle = player.heading + Math.PI / 2;
    for (let i = 0; i < 5; i += 1) {
      game.battle.smoke.push({
        x: player.x + Math.cos(muzzleAngle) * (34 + i * 9),
        y: player.y + Math.sin(muzzleAngle) * (34 + i * 9),
        vx: Math.cos(muzzleAngle) * 26,
        vy: Math.sin(muzzleAngle) * 26,
        life: 1.3 - i * 0.12,
        size: 10 + i * 2,
      });
    }
    game.battle.balls.push(
      { id: 1, x: target.x - 46, y: target.y - 34, vx: 150, vy: 60, life: 0.3, owner: player, damage: 9 },
      { id: 2, x: target.x - 22, y: target.y + 12, vx: 120, vy: 70, life: 0.2, owner: player, damage: 9 },
    );
    game.battle.splashes.push({ x: target.x + 54, y: target.y + 62, life: 0.5, max: 0.75 });
    game.battle.floats.push({ x: target.x, y: target.y - 40, text: '-18', life: 0.9, tone: 'hit' });
    game.aim = 'starboard';
    frameAt(game, 600, 430);
    game.log = [
      { text: 'Cormorant has the weather gauge', life: 6 },
      { text: 'Starboard broadside away: two strikes on her hull', life: 6 },
    ];
    game.time = 21;
    return;
  }

  if (name === 'harbour') {
    const island = world.islands[2];
    player.x = island.port.x + 96;
    player.y = island.port.y + 40;
    player.heading = -2.5;
    player.sail = 0.1;
    player.speed = 0;
    player.crew = 9;
    game.port = island;
    game.portMessage = 'Sold 7 spice for 868 gold';
    frameAt(game, 250, 300);
    game.log = [
      { text: `Tied up at ${island.name}`, life: 6 },
      { text: `Silk is cheap here: ${Math.round(island.port.bias * 0 + 84)} the bale`, life: 6 },
    ];
    game.time = 33;
    return;
  }

  if (name === 'nightwatch') {
    const island = world.islands[3];
    player.x = island.x + island.radius * 2.1;
    player.y = island.y - island.radius * 0.4;
    player.heading = -2.03;
    player.sail = 0.7;
    player.speed = 105;
    player.crew = 6;
    player.hull = player.hullMax * 0.74;
    trail(player, player.heading);
    const shadow = hostileAt(game, 2, -0.46, 380, 1.1);
    shadow.hull = shadow.hullMax * 0.7;
    game.night = true;
    game.aim = 'starboard';
    frameAt(game, 520, 470);
    game.log = [
      { text: 'A lantern answers from the dark: not a friend', life: 6 },
      { text: 'Keep her beam on and the guns loaded', life: 6 },
    ];
    game.time = 47;
  }
}
