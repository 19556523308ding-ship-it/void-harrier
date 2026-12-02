// VOID HARRIER — boot and the frame loop. A normal visit plays the
// game; ?shot=<kind>&seed=1 stages one deterministic screenshot
// scene instead and never starts the loop.
import { FIELD, STEP } from './config.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createWorld, startGame, stepWorld } from './world.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const world = createWorld(seed);
const input = makeInput(canvas);
const audio = makeAudio();

world.onEvent = (name) => {
  if (name === 'shoot') audio.shoot();
  else if (name === 'boom') audio.boom(false);
  else if (name === 'hit') audio.hit();
  else if (name === 'pickup') audio.pickup();
  else if (name === 'graze') audio.graze();
  else if (name === 'wave') audio.waveHorn();
  else if (name === 'over') audio.gameOver();
  else if (name === 'aegis') audio.pickup();
};

const shot = params.get('shot');
if (shot) {
  stageShot(shot, world, ctx);
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // One-shot keys first, whatever the screen.
    for (const key of input.drainPressed()) {
      audio.ensure();
      if (key === 'm') {
        world.muted = audio.toggleMute();
      } else if (key === 'p' && world.screen === SCREEN_PLAY) {
        world.paused = !world.paused;
      } else if (key === 'r') {
        // R restarts from anywhere — title, play, or game over — as
        // the title screen and README promise.
        startGame(world);
      } else if (key === 'enter' && world.screen === SCREEN_TITLE) {
        audio.ensure();
        startGame(world);
      }
    }
    if (input.drainClick()) {
      audio.ensure();
      if (world.screen === SCREEN_TITLE) startGame(world);
      else if (world.screen === SCREEN_OVER) startGame(world);
    }
    if (!world.paused) {
      acc += dt;
      while (acc >= STEP) {
        stepWorld(world, input, STEP);
        acc -= STEP;
      }
      if (world.screen !== SCREEN_PLAY) world.time += dt;
    }
    drawWorld(ctx, world, dt);
    requestAnimationFrame(frame);
  }
  drawWorld(ctx, world, 0);
  requestAnimationFrame(frame);
}
