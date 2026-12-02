// The loop that ties it together: input, world, render and audio, plus the
// state machine (menu -> playing -> paused -> gameover -> restart).
// A `?shot=` query puts the game into a screenshot pose — start, play,
// action or end — so the cover images are real renders of this code.
import { CFG } from './config.js';
import { input } from './input.js';
import { audio } from './audio.js';
import { createWorld, startRun, update } from './world.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.width;
canvas.height = CFG.height;

const world = createWorld();
input.attach(canvas);

// Test handle: the screenshot pass drives the game through this instead of
// faking pixels. Nothing in the game reads it during normal play.
window.__nova = {
  world,
  start: () => {
    audio.init();
    startRun(world);
  },
};

// Screenshot poses, read once at load. Each one is a real state of the real
// game: the menu, a run a few seconds in, a busy mid-game moment, and the
// game-over panel with a finished score.
function applyShotMode() {
  let shot = '';
  try {
    shot = new URLSearchParams(window.location.search).get('shot') ?? '';
  } catch {
    shot = '';
  }
  if (shot === 'play' || shot === 'action') {
    audio.init();
    startRun(world);
  }
  if (shot === 'action') {
    // Let the run breathe for a moment, then stage a busy frame: a combo
    // already rolling, a pack of enemies mid-screen and stars to catch.
    setTimeout(() => {
      if (world.state !== 'playing') return;
      world.combo = 5;
      world.comboTimer = CFG.comboWindow;
      world.score = 1920;
      world.wave = 2;
      const spots = [300, 480, 640, 800, 980];
      spots.forEach((x, i) => {
        world.enemies.push({
          type: i % 3 === 0 ? 'hex' : 'shard',
          x, y: 150 + (i % 2) * 90,
          vx: 0, vy: 90, r: i % 3 === 0 ? 22 : 14,
          hp: i % 3 === 0 ? 2 : 1, maxHp: i % 3 === 0 ? 2 : 1,
          score: 200, color: i % 3 === 0 ? '#ff9a2a' : '#ff4fd8',
          shootCd: 2, sway: i, swaySpeed: 1.2,
        });
      });
      for (let i = 0; i < 4; i++) {
        world.stars.push({ x: 420 + i * 130, y: 300 + (i % 2) * 60, r: 10, vy: 60, rot: i, spin: 1 });
      }
    }, 1200);
  }
  if (shot === 'end') {
    audio.init();
    startRun(world);
    world.score = 15715;
    world.wave = 4;
    world.kills = 62;
    world.lives = 0;
    world.state = 'over';
    // A fresh run's "WAVE 1" banner would ghost through the dimmed panel.
    world.floats = [];
    world.ebullets = [];
    if (world.score > world.best) {
      world.best = world.score;
      try {
        window.localStorage?.setItem('nova-harvest-best', String(world.best));
      } catch {
        // Best score is a nicety, not a rule.
      }
    }
  }
}

function beginFromMenu() {
  audio.init();
  startRun(world);
}

canvas.addEventListener('click', () => {
  if (world.state === 'menu' || world.state === 'over') beginFromMenu();
});

applyShotMode();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;

  if (input.muteWanted()) audio.toggleMute();

  if (world.state === 'menu') {
    if (input.startWanted()) beginFromMenu();
    update(world, input, dt, audio);
  } else if (world.state === 'playing') {
    if (input.pauseWanted()) {
      world.state = 'paused';
    } else {
      update(world, input, dt, audio);
    }
  } else if (world.state === 'paused') {
    if (input.pauseWanted()) world.state = 'playing';
  } else if (world.state === 'over') {
    if (input.startWanted()) beginFromMenu();
  }

  render(ctx, world);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
