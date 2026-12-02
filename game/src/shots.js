// The screenshot scenes behind ?shot=start|play|end (and ?shot=action for a
// fourth, busier frame). Each one plays the real rules forward from a fresh
// world for a fixed number of steps, steered by a simple autopilot (keep the
// ship under the lowest star, dodge the nearest enemy, dash when cornered), so
// the frame is what a real game looks like and the same seed always gives the
// same frame.
import { VIEW, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const ACTION_SECONDS = 42;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer the ship: chase the lowest star when the way is clear, else dodge. */
function autopilot(state) {
  const p = state.player;
  // Nearest threatening enemy (below the top, closing in).
  let threat = null;
  let threatDist = Infinity;
  for (const e of state.enemies) {
    if (e.y < 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < threatDist) {
      threatDist = d;
      threat = e;
    }
  }
  // Lowest star.
  let star = null;
  for (const s of state.stars) {
    if (star === null || s.y > star.y) star = s;
  }
  let tx = p.x;
  let ty = p.y;
  if (threat && threatDist < 170) {
    // Flee sideways from the threat.
    tx = threat.x < p.x ? p.x + 120 : p.x - 120;
    ty = p.y;
  } else if (star) {
    tx = star.x;
    ty = Math.min(star.y, VIEW.height - 110);
  } else {
    tx = VIEW.width / 2;
    ty = VIEW.height - 110;
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const mx = Math.abs(dx) > 6 ? dx / len : 0;
  const my = Math.abs(dy) > 6 ? dy / len : 0;
  const dash = threat !== null && threatDist < 80;
  return { mx, my, dash };
}

function runSteps(world, seconds, pilot) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const a = pilot ? autopilot(world.state) : { mx: 0, my: 0, dash: false };
    const pointer = pilot ? null : { x: VIEW.width / 2, y: VIEW.height - 110 };
    if (world.step(STEP, a.mx, a.my, pointer, a.dash, true) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. Names: start, play, action, end (anything else is start).
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play' || name === 'action') {
    const seconds = name === 'action' ? ACTION_SECONDS : PLAY_SECONDS;
    runSteps(world, seconds, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // A careless pilot that never dashes and chases stars blindly: it is caught
    // out once the waves speed up, as a hurried player is.
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      const st = world.state;
      let star = null;
      for (const s of st.stars) {
        if (star === null || s.y > star.y) star = s;
      }
      const tx = star ? star.x : VIEW.width / 2;
      const dx = tx - st.player.x;
      const mx = Math.abs(dx) > 6 ? Math.sign(dx) : 0;
      if (world.step(STEP, mx, 0, null, false, true) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  runSteps(world, START_SECONDS, false);
  return { screen: SCREEN_TITLE, best: 0 };
}
