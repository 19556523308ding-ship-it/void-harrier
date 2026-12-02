// VOID HARRIER — tuning constants. One place for every number the
// designers (world, waves, entities, render) agree on, so a balance
// change is a one-line edit here and nowhere else.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 14,
  speed: 340,
  fireInterval: 0.16,
  rapidInterval: 0.07,
  bulletSpeed: 720,
  bulletRadius: 4,
  lives: 3,
  invulnerableSeconds: 2.0,
  grazeRadius: 30,
};

export const COMBO = {
  windowSeconds: 3.0,
  step: 0.5,
  maxMultiplier: 8,
  grazePoints: 25,
};

// Enemy kinds: name, shape, radius, hp, base speed, score, colour.
export const ENEMIES = {
  mote:    { shape: 'tri',  radius: 13, hp: 1, speed: 95,  score: 50,  color: '#ff5d5d' },
  weaver:  { shape: 'dia',  radius: 15, hp: 2, speed: 120, score: 100, color: '#ffb02e' },
  splitter:{ shape: 'hex',  radius: 20, hp: 3, speed: 70,  score: 150, color: '#c86bff' },
  bulwark: { shape: 'sq',   radius: 28, hp: 6, speed: 45,  score: 300, color: '#4dd7ff' },
};

// Wave n fields this many enemies, faster and meaner as n grows.
export function waveSize(n) {
  return 6 + n * 4;
}
export function waveSpeed(n) {
  return 1 + (n - 1) * 0.09;
}
export function waveKinds(n) {
  const kinds = ['mote', 'weaver'];
  if (n >= 2) kinds.push('splitter');
  if (n >= 4) kinds.push('bulwark');
  return kinds;
}
export function waveSpawnGap(n) {
  return Math.max(0.3, 0.8 - n * 0.05);
}

export const PICKUPS = {
  overchargeSeconds: 8,
  aegisSeconds: 0, // aegis is one absorbed hit, not timed
  corePoints: 500,
  dropChance: 0.12,
};

export const COLORS = {
  bgTop: '#0b0620',
  bgBottom: '#020108',
  grid: 'rgba(120, 90, 255, 0.10)',
  hud: '#e8f6ff',
  hudDim: '#8fa8c8',
  accent: '#39f5c8',
  warn: '#ff5d5d',
  gold: '#ffd23e',
};
