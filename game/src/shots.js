// VOID HARRIER — staged scenes for screenshots. A shot sets the game
// to one exact, deterministic state, paints it, and sets
// window.__shotReady. Each scene plays the real rules forward from a
// fresh world for a fixed number of steps, steered by a simple
// autopilot (drift toward the nearest enemy's column, keep firing),
// so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createWorld, startGame, stepWorld } from './world.js';
import { drawWorld } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 20;
const SWARM_MAX_SECONDS = 90;
const END_LIMIT_SECONDS = 300;

function autopilotInput(world) {
  // Hold the lower field and strafe under the nearest enemy, firing
  // at it: the ship stays readable at the bottom and the swarm comes
  // to it, instead of the pilot chasing up into the thick of it.
  let target = null;
  let best = Infinity;
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - world.player.x, e.y - world.player.y);
    if (d < best) {
      best = d;
      target = e;
    }
  }
  const p = world.player;
  const aimX = target ? target.x : FIELD.width / 2;
  const aimY = target ? target.y : 120;
  const holdX = target ? target.x : FIELD.width / 2;
  const holdY = 500;
  const keys = new Set();
  if (holdX < p.x - 12) keys.add('a');
  if (holdX > p.x + 12) keys.add('d');
  if (holdY < p.y - 12) keys.add('w');
  if (holdY > p.y + 12) keys.add('s');
  return {
    keys,
    held: (k) => keys.has(k),
    axis: () => {
      let x = 0;
      let y = 0;
      if (keys.has('a')) x -= 1;
      if (keys.has('d')) x += 1;
      if (keys.has('w')) y -= 1;
      if (keys.has('s')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    mouse: { x: aimX, y: aimY, down: true },
  };
}

// A sitting-duck pilot: fires straight up, never moves. It banks a
// few kills, then the swarm catches it — a real game over with a
// respectable final score.
function sittingDuckInput(world) {
  const p = world.player;
  return {
    keys: new Set(),
    held: () => false,
    axis: () => ({ x: 0, y: 0 }),
    mouse: { x: p.x, y: 0, down: true },
  };
}

function runFor(world, seconds, makeInput) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== SCREEN_PLAY) break;
    stepWorld(world, makeInput(world), STEP);
  }
}

// Step forward until `stop` is true, checking every half second, or
// the cap runs out. Returns whether the stop condition was met.
function runUntil(world, stop, maxSeconds) {
  const chunk = Math.floor(0.5 / STEP);
  const chunks = Math.floor(maxSeconds / 0.5);
  for (let c = 0; c < chunks; c += 1) {
    for (let i = 0; i < chunk; i += 1) {
      if (world.screen !== SCREEN_PLAY) return false;
      stepWorld(world, autopilotInput(world), STEP);
    }
    if (stop(world)) return true;
  }
  return stop(world);
}

// Set `world` to the named scene and return the screen to draw over it.
export function stageShot(name, world, ctx) {
  if (name === 'start') {
    world.screen = SCREEN_TITLE;
    world.time = START_SECONDS;
    drawWorld(ctx, world, 0);
    window.__shotReady = true;
    return SCREEN_TITLE;
  }
  startGame(world);
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, autopilotInput);
  } else if (name === 'swarm') {
    // Play on until wave 4 is thick with enemies, then freeze the
    // frame. If the pilot dies first, restage shorter and take wave 3
    // at full strength instead — never hand in a game-over as the
    // action shot.
    const thick = (w) => w.wave >= 4 && w.enemies.length >= 8;
    if (!runUntil(world, thick, SWARM_MAX_SECONDS)) {
      const fresh = createWorld(world.seed);
      startGame(fresh);
      runUntil(fresh, (w) => w.wave >= 3 && w.enemies.length >= 8, 60);
      Object.assign(world, fresh);
    }
  } else {
    // End: a sitting duck — fires, never moves — so the swarm catches
    // the ship and the game-over screen is real, with kills on it.
    runFor(world, END_LIMIT_SECONDS, sittingDuckInput);
  }
  drawWorld(ctx, world, 0);
  window.__shotReady = true;
  return world.screen;
}

export { PLAYER };
