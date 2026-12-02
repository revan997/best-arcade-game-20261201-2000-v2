// The game's state and its rules: spawning, movement, collisions, scoring,
// combos, grazing and the wave clock. Rendering lives in render.js; this file
// only decides what happens, never how it looks.
import { CFG } from './config.js';
import { rng } from './random.js';
import { fireEnemy, firePlayer, hits, stepBullets } from './shots.js';

export function createWorld() {
  const field = [];
  for (let i = 0; i < CFG.starfieldCount; i++) {
    field.push({
      x: rng.range(0, CFG.width),
      y: rng.range(0, CFG.height),
      speed: rng.range(12, 60),
      size: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
    });
  }
  return {
    state: 'menu', // menu | playing | paused | over
    time: 0,
    score: 0,
    best: Number(window.localStorage?.getItem('nova-harvest-best') ?? 0) || 0,
    combo: 0,
    comboTimer: 0,
    wave: 0,
    waveTimer: 3,
    trickleTimer: 1,
    fireTimer: 0,
    lives: CFG.playerLives,
    kills: 0,
    shake: 0,
    player: {
      x: CFG.width / 2,
      y: CFG.height - 110,
      r: CFG.playerRadius,
      invuln: 0,
      dashTime: 0,
      dashCd: 0,
      dashX: 0,
      dashY: -1,
    },
    enemies: [],
    pbullets: [],
    ebullets: [],
    stars: [],
    parts: [],
    floats: [],
    field,
  };
}

export function startRun(world) {
  world.state = 'playing';
  world.time = 0;
  world.score = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.wave = 0;
  world.waveTimer = CFG.waveSeconds;
  world.trickleTimer = 1.2;
  world.fireTimer = 0;
  world.lives = CFG.playerLives;
  world.kills = 0;
  world.shake = 0;
  world.player.x = CFG.width / 2;
  world.player.y = CFG.height - 110;
  world.player.invuln = 1.5;
  world.player.dashTime = 0;
  world.player.dashCd = 0;
  world.enemies = [];
  world.pbullets = [];
  world.ebullets = [];
  world.stars = [];
  world.parts = [];
  world.floats = [];
  spawnWave(world, 1);
}

export function spawnEnemy(world, type, x) {
  const def = CFG.enemies[type];
  const speed = def.speed + world.wave * CFG.speedStep;
  world.enemies.push({
    type,
    x: x ?? rng.range(40, CFG.width - 40),
    y: -def.radius - 10,
    vx: 0,
    vy: speed,
    r: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    score: def.score,
    color: def.color,
    shootCd: rng.range(1.4, 2.6),
    sway: rng.range(0, Math.PI * 2),
    swaySpeed: rng.range(0.8, 2.0),
  });
}

export function spawnWave(world, n) {
  world.wave = n;
  const count = CFG.baseWaveSize + (n - 1) * CFG.waveSizeStep;
  for (let i = 0; i < count; i++) {
    const roll = rng.next();
    const type = n < 2 ? (roll < 0.85 ? 'shard' : 'hex')
      : n < 4 ? (roll < 0.6 ? 'shard' : roll < 0.9 ? 'hex' : 'bulwark')
      : (roll < 0.45 ? 'shard' : roll < 0.8 ? 'hex' : 'bulwark');
    const e = spawnEnemy(world, type);
    // Stagger the wave down the screen instead of one flat line.
    world.enemies[world.enemies.length - 1].y -= i * rng.range(30, 70);
  }
  addFloat(world, CFG.width / 2, 200, `WAVE ${n}`, '#7df9ff', 1.6);
}

function dropStar(world, x, y) {
  world.stars.push({ x, y, r: CFG.starRadius, vy: CFG.starFall, rot: rng.range(0, Math.PI), spin: rng.range(-2, 2) });
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, Math.PI * 2);
    const v = rng.range(speed * 0.3, speed);
    world.parts.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rng.range(0.3, 0.7),
      max: 0.7,
      size: rng.range(2, 5),
      color,
    });
  }
}

function addFloat(world, x, y, text, color, life) {
  world.floats.push({ x, y, text, color, life: life ?? 0.9, max: life ?? 0.9 });
}

function killEnemy(world, enemy, sfx) {
  world.kills++;
  world.score += enemy.score;
  burst(world, enemy.x, enemy.y, enemy.color, enemy.type === 'bulwark' ? 26 : 14, 260);
  addFloat(world, enemy.x, enemy.y, `+${enemy.score}`, enemy.color, 0.8);
  dropStar(world, enemy.x, enemy.y);
  if (rng.chance(0.35)) dropStar(world, enemy.x + rng.range(-24, 24), enemy.y);
  world.shake = Math.min(10, world.shake + (enemy.type === 'bulwark' ? 7 : 3));
  sfx.boom(enemy.type === 'bulwark');
}

function hurtPlayer(world, sfx) {
  const p = world.player;
  world.lives--;
  world.combo = 0;
  world.comboTimer = 0;
  p.invuln = CFG.invulnSeconds;
  burst(world, p.x, p.y, '#7df9ff', 30, 320);
  world.shake = 12;
  sfx.boom(true);
  if (world.lives <= 0) {
    world.state = 'over';
    if (world.score > world.best) {
      world.best = world.score;
      try {
        window.localStorage?.setItem('nova-harvest-best', String(world.best));
      } catch {
        // Storage may be unavailable; the best score is a nicety, not a rule.
      }
    }
    sfx.over();
  }
}

export function update(world, input, dt, sfx) {
  world.time += dt;
  // The starfield always drifts, even on the menu.
  for (const s of world.field) {
    s.y += s.speed * dt;
    s.tw += dt * 2;
    if (s.y > CFG.height + 4) {
      s.y = -4;
      s.x = rng.range(0, CFG.width);
    }
  }
  if (world.state !== 'playing') return;

  const p = world.player;
  if (p.invuln > 0) p.invuln -= dt;
  if (p.dashCd > 0) p.dashCd -= dt;

  // --- Movement: keys steer, the mouse leads when no key is held. ---
  const mv = input.moveVector();
  if (mv.x !== 0 || mv.y !== 0) {
    input.usingMouse = false;
    p.x += mv.x * CFG.playerSpeed * dt;
    p.y += mv.y * CFG.playerSpeed * dt;
  } else if (input.usingMouse && input.mouse.inside) {
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      const step = Math.min(d, CFG.playerSpeed * 1.6 * dt);
      p.x += (dx / d) * step;
      p.y += (dy / d) * step;
    }
  }
  // --- Dash: a burst of speed and a blink of invulnerability. ---
  if (input.dashWanted() && p.dashCd <= 0) {
    p.dashTime = CFG.dashSeconds;
    p.dashCd = CFG.dashCooldown;
    if (mv.x !== 0 || mv.y !== 0) {
      p.dashX = mv.x;
      p.dashY = mv.y;
    } else {
      p.dashX = 0;
      p.dashY = -1;
    }
    sfx.dash();
  }
  if (p.dashTime > 0) {
    p.dashTime -= dt;
    p.x += p.dashX * CFG.dashSpeed * dt;
    p.y += p.dashY * CFG.dashSpeed * dt;
    if (rng.chance(0.7)) {
      world.parts.push({
        x: p.x + rng.range(-8, 8), y: p.y + rng.range(-8, 8),
        vx: 0, vy: 40, life: 0.25, max: 0.25, size: 3, color: '#7df9ff',
      });
    }
  }
  p.x = Math.max(p.r, Math.min(CFG.width - p.r, p.x));
  p.y = Math.max(p.r + 40, Math.min(CFG.height - p.r - 8, p.y));

  // --- Auto-fire. ---
  world.fireTimer -= dt;
  if (world.fireTimer <= 0) {
    firePlayer(world);
    world.fireTimer = CFG.fireInterval;
    sfx.shoot();
  }

  // --- Waves and the steady trickle between them. ---
  world.waveTimer -= dt;
  if (world.waveTimer <= 0) {
    spawnWave(world, world.wave + 1);
    world.waveTimer = CFG.waveSeconds;
  }
  world.trickleTimer -= dt;
  if (world.trickleTimer <= 0) {
    const roll = rng.next();
    const type = world.wave < 2 ? 'shard' : roll < 0.55 ? 'shard' : roll < 0.85 ? 'hex' : 'bulwark';
    spawnEnemy(world, type);
    world.trickleTimer = rng.range(0.9, 1.6);
  }

  // --- Enemies drift, sway and (for hexes) shoot. ---
  for (const e of world.enemies) {
    e.sway += e.swaySpeed * dt;
    e.y += e.vy * dt;
    e.x += Math.sin(e.sway) * 26 * dt;
    if (e.type === 'hex') {
      e.x += Math.sign(p.x - e.x) * 22 * dt;
      e.shootCd -= dt;
      if (e.shootCd <= 0 && e.y > 0 && e.y < CFG.height * 0.6) {
        fireEnemy(world, e);
        e.shootCd = rng.range(1.8, 2.8);
      }
    }
  }
  world.enemies = world.enemies.filter((e) => e.y < CFG.height + 60);

  stepBullets(world, dt);

  // --- Player bullets against enemies. ---
  for (const b of world.pbullets) {
    for (const e of world.enemies) {
      if (e.hp > 0 && hits(b, e)) {
        b.y = -9999;
        e.hp--;
        burst(world, b.x, b.y, '#ffffff', 4, 140);
        if (e.hp <= 0) killEnemy(world, e, sfx);
        break;
      }
    }
  }
  world.pbullets = world.pbullets.filter((b) => b.y > -100);
  world.enemies = world.enemies.filter((e) => e.hp > 0);

  // --- Enemy bullets: a graze pays, a hit costs a life. ---
  const vulnerable = p.invuln <= 0 && p.dashTime <= 0;
  for (const b of world.ebullets) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d2 = dx * dx + dy * dy;
    if (!b.grazed && d2 < CFG.grazeRadius * CFG.grazeRadius && d2 > (p.r + b.r) * (p.r + b.r)) {
      b.grazed = true;
      world.score += CFG.grazeScore;
      addFloat(world, p.x + 18, p.y - 18, `GRAZE +${CFG.grazeScore}`, '#ffe95e', 0.7);
      sfx.graze();
    }
    if (vulnerable && hits(b, p)) {
      b.y = CFG.height + 999;
      hurtPlayer(world, sfx);
      if (world.state !== 'playing') break;
    }
  }
  world.ebullets = world.ebullets.filter((b) => b.y < CFG.height + 100);

  // --- Enemies ramming the player. ---
  if (vulnerable && world.state === 'playing') {
    for (const e of world.enemies) {
      if (hits(e, p)) {
        e.hp = 0;
        killEnemy(world, e, sfx);
        hurtPlayer(world, sfx);
        break;
      }
    }
    world.enemies = world.enemies.filter((e) => e.hp > 0);
  }

  // --- Stars drift down; catching one feeds the combo. ---
  for (const s of world.stars) {
    s.y += s.vy * dt;
    s.rot += s.spin * dt;
  }
  world.stars = world.stars.filter((s) => s.y < CFG.height + 20);
  for (const s of world.stars) {
    if (hits(s, p)) {
      s.y = CFG.height + 999;
      world.combo = Math.min(CFG.comboMax, world.combo + 1);
      world.comboTimer = CFG.comboWindow;
      const gain = CFG.starScore * world.combo;
      world.score += gain;
      addFloat(world, s.x, s.y, `+${gain}`, '#ffd94d', 0.8);
      sfx.star();
    }
  }
  world.stars = world.stars.filter((s) => s.y < CFG.height + 100);
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // --- Particles and floating text fade out. ---
  for (const pt of world.parts) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 1 - 2.4 * dt;
    pt.vy *= 1 - 2.4 * dt;
    pt.life -= dt;
  }
  world.parts = world.parts.filter((pt) => pt.life > 0);
  for (const f of world.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - CFG.shakeDecay * dt);
}
