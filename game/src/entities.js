// VOID HARRIER — the things that fly: player bullets, four enemy
// kinds, explosion particles and pickups. Factories build them, small
// update functions move them; the rules (who dies, who scores) live
// in world.js, not here.
import { ENEMIES, FIELD } from './config.js';
import { range } from './random.js';

export function makePlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height - 90,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: 14,
    fireTimer: 0,
    invulnerable: 0,
    alive: true,
  };
}

export function makeBullet(x, y, angle, speed) {
  return {
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 4,
    life: 1.2,
  };
}

export function spawnEnemy(kind, x, y, speedScale, rng) {
  const spec = ENEMIES[kind];
  const enemy = {
    kind,
    shape: spec.shape,
    x, y,
    radius: spec.radius,
    hp: spec.hp,
    maxHp: spec.hp,
    speed: spec.speed * speedScale * range(rng, 0.9, 1.15),
    score: spec.score,
    color: spec.color,
    t: 0,
    phase: rng() * Math.PI * 2,
    grazed: false,
    // Weavers sine-drift sideways; bulwarks march straight down.
    drift: kind === 'weaver' ? range(rng, 60, 110) : 0,
    baseX: x,
  };
  return enemy;
}

export function makeParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  return {
    x, y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    color,
    life,
    maxLife: life,
    size,
  };
}

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    particles.push(makeParticle(x, y, color, speed * (0.4 + Math.random() * 0.8), 0.5 + Math.random() * 0.4, 2 + Math.random() * 3));
  }
}

export function makePickup(x, y, kind) {
  return { x, y, kind, radius: 12, vy: 55, t: 0 };
}

export function updateBullets(bullets, dt) {
  for (let i = bullets.length - 1; i >= 0; i -= 1) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
      bullets.splice(i, 1);
    }
  }
}

export function updateEnemies(enemies, dt) {
  for (const e of enemies) {
    e.t += dt;
    if (e.kind === 'weaver') {
      e.y += e.speed * dt;
      e.x = e.baseX + Math.sin(e.t * 2.2 + e.phase) * e.drift;
    } else if (e.kind === 'bulwark') {
      e.y += e.speed * dt;
    } else {
      // Motes and splitters drift down and wobble toward the player line.
      e.y += e.speed * dt;
      e.x += Math.sin(e.t * 1.6 + e.phase) * 24 * dt;
    }
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function updatePickups(pickups, dt) {
  for (let i = pickups.length - 1; i >= 0; i -= 1) {
    const p = pickups[i];
    p.t += dt;
    p.y += p.vy * dt;
    if (p.y > FIELD.height + 20) pickups.splice(i, 1);
  }
}
