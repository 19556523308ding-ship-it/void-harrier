// VOID HARRIER — the wave director. A wave is a queue of spawns:
// kind, x and the delay after the previous one. Early waves are
// gentle single-file motes; later waves mix weavers and splitters,
// then bulwarks, with tighter gaps and faster ships.
import { FIELD, waveKinds, waveSize, waveSpawnGap } from './config.js';
import { pick, range } from './random.js';

export function buildWave(n, rng) {
  const kinds = waveKinds(n);
  const count = waveSize(n);
  const gap = waveSpawnGap(n);
  const queue = [];
  for (let i = 0; i < count; i += 1) {
    // Weighted pick: motes stay the backbone, rare kinds appear more
    // often as the waves climb.
    const roll = rng();
    let kind;
    if (kinds.includes('bulwark') && roll < 0.08) kind = 'bulwark';
    else if (kinds.includes('splitter') && roll < 0.30) kind = 'splitter';
    else if (roll < 0.62) kind = 'weaver';
    else kind = 'mote';
    if (!kinds.includes(kind)) kind = pick(rng, kinds);
    queue.push({
      kind,
      x: range(rng, 40, FIELD.width - 40),
      delay: i === 0 ? 0.6 : gap * range(rng, 0.7, 1.3),
    });
  }
  return queue;
}

// A wave's banner text, shown for a beat before the first spawn.
export function waveBanner(n) {
  if (n === 1) return 'WAVE 1 — MOTES INBOUND';
  if (n === 2) return 'WAVE 2 — WEAVERS JOIN';
  if (n === 4) return 'WAVE 4 — BULWARKS APPROACH';
  return `WAVE ${n}`;
}
