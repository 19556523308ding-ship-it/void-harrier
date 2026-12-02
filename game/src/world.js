// VOID HARRIER — the rules. World owns the state machine (title,
// play, wave banner, game over), movement, firing, collisions,
// scoring with its combo multiplier, grazes, pickups, lives and the
// wave flow. Rendering only reads this state; it never changes it.
import { COMBO, ENEMIES, FIELD, PICKUPS, PLAYER, STEP, waveSpeed } from './config.js';
import { makeRng, chance, pick, range } from './random.js';
import { buildWave, waveBanner } from './waves.js';
import {
  burst, makePickup, makePlayer, spawnEnemy, updateBullets, updateEnemies,
  updateParticles, updatePickups, makeBullet,
} from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    seed,
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    lives: PLAYER.lives,
    wave: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    kills: 0,
    grazes: 0,
    time: 0,
    player: makePlayer(),
    bullets: [],
    enemies: [],
    particles: [],
    pickups: [],
    spawnQueue: [],
    spawnTimer: 0,
    banner: '',
    bannerTimer: 0,
    overchargeTimer: 0,
    aegis: false,
    shake: 0,
    flash: 0,
    muted: false,
    paused: false,
    stars: [],
    onEvent: null, // (name, detail) — wired to audio by main.js
  };
  for (let i = 0; i < 90; i += 1) {
    world.stars.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      size: range(rng, 0.6, 2.2),
      speed: range(rng, 8, 42),
      twinkle: rng() * Math.PI * 2,
    });
  }
  return world;
}

export function startGame(world) {
  world.screen = SCREEN_PLAY;
  world.score = 0;
  world.lives = PLAYER.lives;
  world.wave = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.kills = 0;
  world.grazes = 0;
  world.time = 0;
  world.player = makePlayer();
  world.bullets = [];
  world.enemies = [];
  world.particles = [];
  world.pickups = [];
  world.overchargeTimer = 0;
  world.aegis = false;
  world.shake = 0;
  world.flash = 0;
  nextWave(world);
}

function nextWave(world) {
  world.wave += 1;
  world.spawnQueue = buildWave(world.wave, world.rng);
  world.spawnTimer = 0;
  world.banner = waveBanner(world.wave);
  world.bannerTimer = 2.2;
  world.onEvent?.('wave', world.wave);
}

function addScore(world, base) {
  world.score += Math.round(base * world.multiplier);
}

function bumpCombo(world) {
  world.combo += 1;
  world.comboTimer = COMBO.windowSeconds;
  world.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(world.combo / 4) * COMBO.step);
}

function dropPickup(world, x, y) {
  if (!chance(world.rng, PICKUPS.dropChance)) return;
  const kind = pick(world.rng, ['overcharge', 'aegis', 'core']);
  world.pickups.push(makePickup(x, y, kind));
}

function killEnemy(world, index, byBullet) {
  const e = world.enemies[index];
  world.enemies.splice(index, 1);
  world.kills += 1;
  bumpCombo(world);
  addScore(world, e.score);
  burst(world.particles, e.x, e.y, e.color, e.kind === 'bulwark' ? 26 : 14, 260);
  world.onEvent?.('boom', e.kind === 'bulwark');
  if (e.kind === 'splitter') {
    // A splitter bursts into two motes that scatter sideways.
    for (const dx of [-1, 1]) {
      const mote = spawnEnemy('mote', e.x + dx * 16, e.y, waveSpeed(world.wave), world.rng);
      mote.y = Math.max(20, e.y);
      world.enemies.push(mote);
    }
  }
  dropPickup(world, e.x, e.y);
  return byBullet;
}

function hitPlayer(world) {
  const p = world.player;
  if (p.invulnerable > 0) return;
  if (world.aegis) {
    world.aegis = false;
    p.invulnerable = 1.2;
    burst(world.particles, p.x, p.y, '#39f5c8', 18, 220);
    world.onEvent?.('aegis', null);
    return;
  }
  world.lives -= 1;
  world.combo = 0;
  world.multiplier = 1;
  world.comboTimer = 0;
  world.shake = 0.45;
  world.flash = 0.35;
  burst(world.particles, p.x, p.y, '#ff5d5d', 30, 320);
  world.onEvent?.('hit', null);
  if (world.lives <= 0) {
    p.alive = false;
    world.screen = SCREEN_OVER;
    world.best = Math.max(world.best, world.score);
    world.onEvent?.('over', world.score);
  } else {
    p.invulnerable = PLAYER.invulnerableSeconds;
  }
}

function fireBullet(world) {
  const p = world.player;
  const angle = p.angle;
  const noseX = p.x + Math.cos(angle) * (p.radius + 6);
  const noseY = p.y + Math.sin(angle) * (p.radius + 6);
  world.bullets.push(makeBullet(noseX, noseY, angle, PLAYER.bulletSpeed));
  world.onEvent?.('shoot', null);
}

export function stepWorld(world, input, dt) {
  if (world.screen !== SCREEN_PLAY || world.paused) {
    // The final hit sets flash/shake and switches to GAME OVER in the
    // same step. Without this the values never decay, so the red flash
    // and shake freeze on the end screen forever. Let them settle.
    if (world.screen === SCREEN_OVER) {
      if (world.shake > 0) world.shake -= dt;
      if (world.flash > 0) world.flash -= dt;
    }
    return;
  }
  world.time += dt;
  const p = world.player;

  // --- player movement: WASD/arrows, clamped to the field ---
  const axis = input.axis();
  p.x += axis.x * PLAYER.speed * dt;
  p.y += axis.y * PLAYER.speed * dt;
  p.x = Math.max(p.radius, Math.min(FIELD.width - p.radius, p.x));
  p.y = Math.max(p.radius, Math.min(FIELD.height - p.radius, p.y));
  // Aim follows the mouse; firing follows mouse-down or Space.
  p.angle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);
  p.fireTimer -= dt;
  const firing = input.mouse.down || input.held(' ');
  const interval = world.overchargeTimer > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
  if (firing && p.fireTimer <= 0) {
    fireBullet(world);
    p.fireTimer = interval;
  }
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (world.overchargeTimer > 0) world.overchargeTimer -= dt;

  // --- combo decay ---
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }

  // --- spawning ---
  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const next = world.spawnQueue.shift();
      world.enemies.push(spawnEnemy(next.kind, next.x, -24, waveSpeed(world.wave), world.rng));
      world.spawnTimer = next.delay;
    }
  } else if (world.enemies.length === 0 && world.bannerTimer <= 0) {
    nextWave(world);
  }
  if (world.bannerTimer > 0) world.bannerTimer -= dt;

  updateBullets(world.bullets, dt);
  updateEnemies(world.enemies, dt);
  updateParticles(world.particles, dt);
  updatePickups(world.pickups, dt);
  if (world.shake > 0) world.shake -= dt;
  if (world.flash > 0) world.flash -= dt;

  // --- bullets vs enemies ---
  for (let bi = world.bullets.length - 1; bi >= 0; bi -= 1) {
    const b = world.bullets[bi];
    let spent = false;
    for (let ei = world.enemies.length - 1; ei >= 0; ei -= 1) {
      const e = world.enemies[ei];
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      const rr = b.radius + e.radius;
      if (dx * dx + dy * dy < rr * rr) {
        e.hp -= 1;
        burst(world.particles, b.x, b.y, '#ffffff', 3, 120);
        if (e.hp <= 0) killEnemy(world, ei, true);
        spent = true;
        break;
      }
    }
    if (spent) world.bullets.splice(bi, 1);
  }

  // --- enemies vs player: graze first (risk pays), then the hit ---
  for (let ei = world.enemies.length - 1; ei >= 0; ei -= 1) {
    const e = world.enemies[ei];
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (!e.grazed && dist < PLAYER.grazeRadius + e.radius && dist >= p.radius + e.radius) {
      e.grazed = true;
      world.grazes += 1;
      bumpCombo(world);
      addScore(world, COMBO.grazePoints);
      world.onEvent?.('graze', null);
    }
    if (dist < p.radius + e.radius) {
      // The enemy dies with the hit, so one mistake costs one life.
      world.enemies.splice(ei, 1);
      burst(world.particles, e.x, e.y, e.color, 16, 260);
      hitPlayer(world);
      if (world.screen !== SCREEN_PLAY) return;
    } else if (e.y > FIELD.height + 40) {
      // An enemy that slips past the bottom line costs nothing but the
      // combo: the swarm is the threat, not the straggler.
      world.enemies.splice(ei, 1);
      world.combo = 0;
      world.multiplier = 1;
      world.comboTimer = 0;
    }
  }

  // --- pickups ---
  for (let i = world.pickups.length - 1; i >= 0; i -= 1) {
    const pk = world.pickups[i];
    const dx = pk.x - p.x;
    const dy = pk.y - p.y;
    const rr = pk.radius + p.radius;
    if (dx * dx + dy * dy < rr * rr) {
      world.pickups.splice(i, 1);
      if (pk.kind === 'overcharge') world.overchargeTimer = PICKUPS.overchargeSeconds;
      if (pk.kind === 'aegis') world.aegis = true;
      if (pk.kind === 'core') addScore(world, PICKUPS.corePoints);
      world.onEvent?.('pickup', pk.kind);
    }
  }
}

export { STEP, ENEMIES };
