// VOID HARRIER — everything the eye sees, drawn on one canvas.
// The HUD is part of the game picture: score across the top, lives
// as little ships in the top-left corner, wave number top-right, and
// the game-over screen shows the final score in full.
import { COLORS, FIELD, PLAYER } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function drawShip(ctx, x, y, angle, radius, body, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(radius + 6, 0);
  ctx.lineTo(-radius * 0.7, -radius * 0.75);
  ctx.lineTo(-radius * 0.35, 0);
  ctx.lineTo(-radius * 0.7, radius * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(radius * 0.25, 0, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShape(ctx, shape, x, y, radius, color, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.8);
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (shape === 'tri') {
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * 0.9, radius * 0.8);
    ctx.lineTo(-radius * 0.9, radius * 0.8);
  } else if (shape === 'dia') {
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius, 0);
  } else if (shape === 'hex') {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  } else {
    ctx.rect(-radius * 0.85, -radius * 0.85, radius * 1.7, radius * 1.7);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawStarfield(ctx, world, dt) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, COLORS.bgTop);
  grad.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Faint grid so motion reads at a glance.
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= FIELD.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
  }
  for (let y = 0; y <= FIELD.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
  }
  ctx.stroke();
  for (const s of world.stars) {
    const tw = 0.5 + 0.5 * Math.sin(world.time * 2 + s.twinkle);
    ctx.globalAlpha = 0.35 + 0.55 * tw;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(s.x, (s.y + world.time * s.speed) % FIELD.height, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.textBaseline = 'alphabetic';
  // Lives: little ships in the top-left corner.
  for (let i = 0; i < world.lives; i += 1) {
    drawShip(ctx, 28 + i * 30, 30, -Math.PI / 2, 9, '#39f5c8', '#39f5c8');
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SHIPS', 24, 56);
  if (world.aegis) {
    ctx.fillStyle = COLORS.accent;
    ctx.fillText('AEGIS', 24, 76);
  }
  if (world.overchargeTimer > 0) {
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(`OVERCHARGE ${Math.ceil(world.overchargeTimer)}s`, 24, 76 + (world.aegis ? 20 : 0));
  }
  // Score across the top, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 38);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 56);
  if (world.multiplier > 1) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(`COMBO x${world.multiplier.toFixed(1)}`, FIELD.width / 2, 78);
    // Combo time bar.
    ctx.fillStyle = 'rgba(255,210,62,0.25)';
    ctx.fillRect(FIELD.width / 2 - 60, 86, 120, 5);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(FIELD.width / 2 - 60, 86, 120 * (world.comboTimer / 3), 5);
  }
  // Wave number, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, FIELD.width - 24, 38);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`KILLS ${world.kills}   GRAZE ${world.grazes}`, FIELD.width - 24, 56);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(2, 1, 8, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.accent;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.shadowColor = COLORS.accent;
  ctx.shadowBlur = 24;
  ctx.fillText('VOID HARRIER', FIELD.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Blast the swarm. Graze the void. Chain the combo.', FIELD.width / 2, 256);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — fly      Mouse — aim      Hold click / Space — fire', FIELD.width / 2, 320);
  ctx.fillText('Motes 50 · Weavers 100 · Splitters 150 · Bulwarks 300', FIELD.width / 2, 348);
  ctx.fillText('Graze an enemy for +25 and combo — risk pays. R to restart, P to pause, M to mute.', FIELD.width / 2, 376);
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 22px system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS ENTER TO FLY', FIELD.width / 2, 450);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText('An original arcade game — no network, no build step, sounds synthesized live.', FIELD.width / 2, 500);
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.bannerTimer);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 18;
  ctx.fillText(world.banner, FIELD.width / 2, 150);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(2, 1, 8, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.warn;
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.shadowColor = COLORS.warn;
  ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', FIELD.width / 2, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score}`, FIELD.width / 2, 280);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(`Wave ${world.wave}   ·   Kills ${world.kills}   ·   Grazes ${world.grazes}`, FIELD.width / 2, 322);
  if (world.score >= world.best && world.score > 0) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText('NEW BEST', FIELD.width / 2, 358);
  }
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 22px system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 430);
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, world, dt) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawStarfield(ctx, world, dt);

  // Pickups: bobbing diamonds with a letter.
  for (const pk of world.pickups) {
    const bob = Math.sin(pk.t * 5) * 3;
    const label = pk.kind === 'overcharge' ? 'R' : pk.kind === 'aegis' ? 'A' : 'C';
    const color = pk.kind === 'core' ? COLORS.gold : pk.kind === 'aegis' ? COLORS.accent : '#ff9de2';
    ctx.save();
    ctx.translate(pk.x, pk.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = color;
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
    ctx.fillStyle = '#081018';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pk.x, pk.y + bob);
    ctx.textBaseline = 'alphabetic';
  }

  // Enemies.
  for (const e of world.enemies) {
    drawShape(ctx, e.shape, e.x, e.y, e.radius, e.color, e.t);
    if (e.maxHp > 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(e.x - e.radius, e.y - e.radius - 10, e.radius * 2, 4);
      ctx.fillStyle = e.color;
      ctx.fillRect(e.x - e.radius, e.y - e.radius - 10, e.radius * 2 * (e.hp / e.maxHp), 4);
    }
  }

  // Bullets: bright bolts.
  for (const b of world.bullets) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#bff6ff';
    ctx.fillRect(-9, -2, 18, 4);
    ctx.restore();
  }

  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // The player, blinking while invulnerable; a faint aegis ring when shielded.
  const p = world.player;
  if (p.alive && (p.invulnerable <= 0 || Math.floor(world.time * 12) % 2 === 0)) {
    drawShip(ctx, p.x, p.y, p.angle, p.radius, '#39f5c8', '#39f5c8');
    if (world.aegis) {
      ctx.strokeStyle = 'rgba(57,245,200,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_OVER) drawGameOver(ctx, world);
  if (world.paused && world.screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(2, 1, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hud;
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
  }
  ctx.restore();

  // Red flash on taking a hit.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 60, ${world.flash * 0.5})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}

export { PLAYER };
