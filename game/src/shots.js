// Bullets: who fired them, where they go, and when they leave the field.
// Shots never owns the world — it takes the world's arrays and mutates them,
// so world.js stays the one place that decides what a hit means.
import { CFG } from './config.js';

export function firePlayer(world) {
  const p = world.player;
  world.pbullets.push({
    x: p.x,
    y: p.y - p.r - 6,
    vx: 0,
    vy: -CFG.bulletSpeed,
    r: CFG.bulletRadius,
  });
}

export function fireEnemy(world, enemy) {
  const p = world.player;
  const dx = p.x - enemy.x;
  const dy = p.y - enemy.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = CFG.enemyBulletSpeed * (1 + world.wave * 0.03);
  world.ebullets.push({
    x: enemy.x,
    y: enemy.y + enemy.r * 0.5,
    vx: (dx / d) * speed,
    vy: (dy / d) * speed,
    r: CFG.enemyBulletRadius,
    grazed: false,
  });
}

export function stepBullets(world, dt) {
  for (const b of world.pbullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  for (const b of world.ebullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  const W = CFG.width;
  const H = CFG.height;
  world.pbullets = world.pbullets.filter((b) => b.y > -20 && b.x > -20 && b.x < W + 20);
  world.ebullets = world.ebullets.filter((b) => b.y > -20 && b.y < H + 20 && b.x > -20 && b.x < W + 20);
}

// Circle overlap, the one collision test the whole game uses.
export function hits(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const rr = a.r + b.r;
  return dx * dx + dy * dy < rr * rr;
}
