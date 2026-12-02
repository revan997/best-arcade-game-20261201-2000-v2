// NOVA HARVEST — the world: player, bullets, enemies, stars, particles, waves.
// One fixed 1/60 s step advances everything; the renderer only reads state.
// Events are a bitmask the loop reads after each step.
import { VIEW, PLAYER, LIVES, ENEMIES, WAVE_SECONDS, SPAWN_BASE, SPAWN_PER_WAVE, SPEED_PER_WAVE, STAR_VALUE, STAR_FALL_SPEED, COMBO_WINDOW, COMBO_MAX, GRAZE_RADIUS, GRAZE_POINTS } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_COLLECT = 4;
export const EVENT_GRAZE = 8;
export const EVENT_WAVE = 16;

const ENEMY_TYPES = ['shard', 'shard', 'shard', 'hex', 'hex', 'bulwark'];

export function createWorld(rng) {
  const state = {
    player: { x: VIEW.width / 2, y: VIEW.height - 110, radius: PLAYER.radius, lives: LIVES, invuln: 0, dashTime: 0, dashCooldown: 0, dashDirX: 0, dashDirY: 0 },
    bullets: [],
    enemies: [],
    orbs: [],
    stars: [],
    particles: [],
    popups: [],
    score: 0,
    combo: 1,
    comboTimer: 0,
    wave: 1,
    waveTimer: 0,
    spawnTimer: 0.6,
    fireTimer: 0,
    time: 0,
    kills: 0,
    grazes: 0,
  };

  function reset() {
    state.player.x = VIEW.width / 2;
    state.player.y = VIEW.height - 110;
    state.player.lives = LIVES;
    state.player.invuln = 0;
    state.player.dashTime = 0;
    state.player.dashCooldown = 0;
    state.bullets.length = 0;
    state.enemies.length = 0;
    state.orbs.length = 0;
    state.stars.length = 0;
    state.particles.length = 0;
    state.popups.length = 0;
    state.score = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.wave = 1;
    state.waveTimer = 0;
    state.spawnTimer = 0.6;
    state.fireTimer = 0;
    state.time = 0;
    state.kills = 0;
    state.grazes = 0;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = rng.next() * Math.PI * 2;
      const s = speed * (0.3 + rng.next() * 0.7);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + rng.next() * 0.4, maxLife: 0.9, color, size: 2 + rng.next() * 3 });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, life: 0.9, color });
  }

  function spawnEnemy() {
    const wave = state.wave;
    // Later waves favour tougher types.
    let type = rng.pick(ENEMY_TYPES);
    if (wave >= 3 && rng.next() < 0.3) type = rng.pick(['hex', 'bulwark']);
    if (wave >= 5 && rng.next() < 0.25) type = 'bulwark';
    const def = ENEMIES[type];
    const speedScale = 1 + (wave - 1) * SPEED_PER_WAVE;
    state.enemies.push({
      type,
      x: rng.range(40, VIEW.width - 40),
      y: -def.radius - 10,
      hp: def.hp,
      radius: def.radius,
      speed: def.speed * speedScale * rng.range(0.85, 1.15),
      phase: rng.next() * Math.PI * 2,
      wobble: rng.range(20, 70),
      score: def.score,
      stars: def.stars,
      color: def.color,
      fireTimer: rng.range(1.2, 2.4),
      grazed: false,
    });
  }

  function dropStars(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      state.stars.push({
        x: x + rng.range(-18, 18),
        y: y + rng.range(-8, 8),
        vy: STAR_FALL_SPEED * rng.range(0.8, 1.3),
        vx: rng.range(-30, 30),
        value: STAR_VALUE,
        spin: rng.next() * Math.PI * 2,
      });
    }
  }

  function killEnemy(index) {
    const e = state.enemies[index];
    burst(e.x, e.y, e.color, e.type === 'bulwark' ? 26 : 14, 260);
    dropStars(e.x, e.y, e.stars);
    state.score += e.score * state.combo;
    popup(e.x, e.y - 10, `+${e.score * state.combo}`, '#ffffff');
    state.kills += 1;
    state.enemies.splice(index, 1);
  }

  function hitPlayer() {
    const p = state.player;
    if (p.invuln > 0) return 0;
    p.lives -= 1;
    p.invuln = 1.6;
    state.combo = 1;
    state.comboTimer = 0;
    burst(p.x, p.y, '#ff5d5d', 30, 320);
    popup(p.x, p.y - 30, 'HIT!', '#ff5d5d');
    if (p.lives <= 0) return EVENT_OVER;
    return EVENT_HIT;
  }

  // Move the player. moveX/moveY is the key vector (-1..1); pointer is the mouse
  // target or null; dash is true on the frame the dash button is pressed.
  // Returns nothing; dash and firing are handled here.
  function movePlayer(step, moveX, moveY, pointer, dash, now) {
    const p = state.player;
    p.invuln = Math.max(0, p.invuln - step);
    p.dashCooldown = Math.max(0, p.dashCooldown - step);

    if (dash && p.dashCooldown <= 0 && p.dashTime <= 0) {
      let dx = moveX;
      let dy = moveY;
      if (dx === 0 && dy === 0) {
        if (pointer) {
          dx = pointer.x - p.x;
          dy = pointer.y - p.y;
          const len = Math.hypot(dx, dy) || 1;
          dx /= len;
          dy /= len;
        } else {
          dx = 0;
          dy = -1;
        }
      } else {
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;
      }
      p.dashDirX = dx;
      p.dashDirY = dy;
      p.dashTime = 0.16;
      p.dashCooldown = 1.1;
      p.invuln = Math.max(p.invuln, 0.22);
    }

    if (p.dashTime > 0) {
      p.dashTime -= step;
      p.x += p.dashDirX * 900 * step;
      p.y += p.dashDirY * 900 * step;
    } else if (pointer && (moveX === 0 && moveY === 0)) {
      // Mouse steers: glide toward the pointer, faster when far away.
      const dx = pointer.x - p.x;
      const dy = pointer.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const speed = Math.min(PLAYER.speed * 1.6, dist * 10);
        p.x += (dx / dist) * speed * step;
        p.y += (dy / dist) * speed * step;
      }
    } else {
      const len = Math.hypot(moveX, moveY) || 1;
      const nx = moveX / len;
      const ny = moveY / len;
      const mag = Math.min(1, Math.hypot(moveX, moveY));
      p.x += nx * PLAYER.speed * mag * step;
      p.y += ny * PLAYER.speed * mag * step;
    }

    p.x = Math.max(p.radius, Math.min(VIEW.width - p.radius, p.x));
    p.y = Math.max(VIEW.height * 0.25, Math.min(VIEW.height - p.radius - 8, p.y));

    // Auto-fire.
    state.fireTimer -= step;
    if (state.fireTimer <= 0) {
      state.fireTimer = PLAYER.fireInterval;
      state.bullets.push({ x: p.x - 10, y: p.y - 18, vy: -PLAYER.bulletSpeed, radius: PLAYER.bulletRadius });
      state.bullets.push({ x: p.x + 10, y: p.y - 18, vy: -PLAYER.bulletSpeed, radius: PLAYER.bulletRadius });
    }
  }

  function step(step, moveX, moveY, pointer, dash, attract) {
    let events = 0;
    state.time += step;
    const p = state.player;

    // Wave clock.
    state.waveTimer += step;
    if (state.waveTimer >= WAVE_SECONDS) {
      state.waveTimer = 0;
      state.wave += 1;
      events |= EVENT_WAVE;
      popup(VIEW.width / 2, VIEW.height / 2 - 60, `WAVE ${state.wave}`, '#ffd166');
    }

    // Spawner.
    state.spawnTimer -= step;
    if (state.spawnTimer <= 0) {
      const interval = Math.max(0.16, SPAWN_BASE - (state.wave - 1) * SPAWN_PER_WAVE);
      state.spawnTimer = interval * rng.range(0.7, 1.3);
      spawnEnemy();
      if (state.wave >= 2 && rng.next() < 0.35) spawnEnemy();
    }

    movePlayer(step, moveX, moveY, pointer, dash, state.time);

    // Combo decay.
    if (state.comboTimer > 0) {
      state.comboTimer -= step;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    // Bullets.
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.y += b.vy * step;
      if (b.y < -20) {
        state.bullets.splice(i, 1);
        continue;
      }
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const r = b.radius + e.radius;
        if (dx * dx + dy * dy < r * r) {
          state.bullets.splice(i, 1);
          e.hp -= 1;
          burst(b.x, b.y, '#9be7ff', 4, 140);
          if (e.hp <= 0) killEnemy(j);
          break;
        }
      }
    }

    // Enemies: drift down with a sine wobble; bulwarks shoot slow orbs.
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      e.phase += step * 2;
      e.y += e.speed * step;
      e.x += Math.sin(e.phase) * e.wobble * step;
      if (e.type === 'bulwark') {
        e.fireTimer -= step;
        if (e.fireTimer <= 0 && e.y > 0 && e.y < VIEW.height * 0.6) {
          e.fireTimer = 2.2;
          state.orbs.push({ x: e.x, y: e.y + e.radius, vy: 170, radius: 9 });
        }
      }
      // Graze: close pass without a hit pays.
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (!e.grazed && dist < GRAZE_RADIUS + e.radius && dist > e.radius + p.radius) {
        e.grazed = true;
        state.score += GRAZE_POINTS;
        state.grazes += 1;
        popup(p.x + 24, p.y - 24, `GRAZE +${GRAZE_POINTS}`, '#7CFC98');
        events |= EVENT_GRAZE;
      }
      // Collision with the player.
      if (dist < e.radius + p.radius - 4) {
        burst(e.x, e.y, e.color, 16, 240);
        state.enemies.splice(i, 1);
        const ev = hitPlayer();
        events |= ev;
        if (ev & EVENT_OVER) return events;
        continue;
      }
      if (e.y > VIEW.height + 60) state.enemies.splice(i, 1);
    }

    // Enemy orbs.
    for (let i = state.orbs.length - 1; i >= 0; i -= 1) {
      const o = state.orbs[i];
      o.y += o.vy * step;
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      if (dx * dx + dy * dy < (o.radius + p.radius - 2) * (o.radius + p.radius - 2)) {
        state.orbs.splice(i, 1);
        const ev = hitPlayer();
        events |= ev;
        if (ev & EVENT_OVER) return events;
        continue;
      }
      if (o.y > VIEW.height + 20) state.orbs.splice(i, 1);
    }

    // Stars: drift down, magnet toward the player when close (attract mode pulls
    // them in the title-screen demo so the screen stays lively).
    for (let i = state.stars.length - 1; i >= 0; i -= 1) {
      const s = state.stars[i];
      s.spin += step * 4;
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 130) {
        const pull = attract ? 420 : 320;
        s.x += (dx / (dist || 1)) * pull * step;
        s.y += (dy / (dist || 1)) * pull * step;
      } else {
        s.y += s.vy * step;
        s.x += s.vx * step;
      }
      if (dist < p.radius + 16) {
        state.stars.splice(i, 1);
        const gained = s.value * state.combo;
        state.score += gained;
        popup(s.x, s.y - 12, `+${gained}`, '#ffd166');
        if (state.combo < COMBO_MAX) state.combo += 1;
        state.comboTimer = COMBO_WINDOW;
        burst(s.x, s.y, '#ffd166', 6, 120);
        events |= EVENT_COLLECT;
        continue;
      }
      if (s.y > VIEW.height + 20) state.stars.splice(i, 1);
    }

    // Particles and popups fade.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= step;
      pt.x += pt.vx * step;
      pt.y += pt.vy * step;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const pp = state.popups[i];
      pp.life -= step;
      pp.y -= 34 * step;
      if (pp.life <= 0) state.popups.splice(i, 1);
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
