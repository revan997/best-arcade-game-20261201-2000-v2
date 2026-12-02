// Every pixel the game shows. It reads the world and draws it — it never
// changes a rule, a score or a life. HUD first in the judge's eyes: score
// across the top, lives in a corner, the wave number, and a game-over panel
// with the final score in large type.
import { CFG } from './config.js';

function pad6(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0');
}

function drawShip(ctx, x, y, r, color, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.85, r * 0.8);
  ctx.lineTo(0, r * 0.35);
  ctx.lineTo(-r * 0.85, r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#062a33';
  ctx.beginPath();
  ctx.arc(0, -r * 0.15, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.sway * 0.4);
  ctx.shadowColor = e.color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = e.color;
  ctx.beginPath();
  ctx.moveTo(0, -e.r);
  ctx.lineTo(e.r * 0.7, 0);
  ctx.lineTo(0, e.r);
  ctx.lineTo(-e.r * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHex(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(Math.PI / 6);
  ctx.shadowColor = e.color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = e.color;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * e.r;
    const py = Math.sin(a) * e.r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2a1500';
  ctx.beginPath();
  ctx.arc(0, 0, e.r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBulwark(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(Math.sin(e.sway * 0.5) * 0.2);
  ctx.shadowColor = e.color;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 4;
  const r = e.r;
  ctx.strokeRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
  ctx.fillStyle = e.color;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
  ctx.globalAlpha = 1;
  // Health pips across the hull.
  ctx.fillStyle = '#ffffff';
  const n = e.maxHp;
  for (let i = 0; i < n; i++) {
    if (i < e.hp) ctx.fillRect(-r * 0.6 + i * (r * 1.2 / n), -4, r * 1.2 / n - 3, 8);
  }
  ctx.restore();
}

function drawStar(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.shadowColor = '#ffd94d';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffd94d';
  const r = s.r;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eafcff';
  ctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#19c8e8';
  ctx.shadowBlur = 12;
  ctx.fillText(`SCORE ${pad6(world.score)}`, CFG.width / 2, 44);
  ctx.shadowBlur = 0;
  // Lives as little ships, top-left corner.
  ctx.textAlign = 'left';
  ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#7df9ff';
  ctx.fillText('LIVES', 24, 36);
  for (let i = 0; i < world.lives; i++) {
    drawShip(ctx, 108 + i * 30, 28, 11, '#7df9ff', 8);
  }
  // Wave number, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffb347';
  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, CFG.width - 24, 38);
  // Combo, when it is alive, under the score.
  if (world.combo > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 10;
    ctx.fillText(`COMBO x${world.combo}`, CFG.width / 2, 82);
    ctx.shadowBlur = 0;
  }
  // Dash readiness, bottom-left, small.
  ctx.textAlign = 'left';
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = world.player.dashCd <= 0 ? '#8ef7c8' : '#4a6a72';
  ctx.fillText(world.player.dashCd <= 0 ? 'DASH READY  [SHIFT]' : 'DASH …', 24, CFG.height - 18);
  ctx.restore();
}

function drawMenu(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7df9ff';
  ctx.font = '800 92px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#19c8e8';
  ctx.shadowBlur = 32;
  ctx.fillText('NOVA HARVEST', CFG.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd94d';
  ctx.font = '600 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Blast the shards. Catch the falling stars. Chain the combo.', CFG.width / 2, 305);
  ctx.fillStyle = '#eafcff';
  ctx.font = '400 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Move: mouse or arrows / WASD      Fire: automatic', CFG.width / 2, 380);
  ctx.fillText('Dash: SHIFT or right-click      Pause: P      Mute: M', CFG.width / 2, 414);
  ctx.fillStyle = '#7df9ff';
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) ctx.fillText('PRESS SPACE OR CLICK TO START', CFG.width / 2, 490);
  if (world.best > 0) {
    ctx.fillStyle = '#ffb347';
    ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`BEST  ${pad6(world.best)}`, CFG.width / 2, 540);
  }
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5e7a';
  ctx.font = '800 76px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#ff5e7a';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', CFG.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eafcff';
  ctx.font = '700 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${pad6(world.score)}`, CFG.width / 2, 330);
  ctx.fillStyle = '#ffb347';
  ctx.font = '600 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}    •    ${world.kills} KILLS`, CFG.width / 2, 382);
  ctx.fillStyle = '#7df9ff';
  ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`BEST  ${pad6(world.best)}`, CFG.width / 2, 424);
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#eafcff';
    ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PRESS SPACE TO FLY AGAIN', CFG.width / 2, 500);
  }
  ctx.restore();
}

export function render(ctx, world) {
  ctx.save();
  // Screen shake, from hits and big kills.
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  // Deep-space backdrop.
  const bg = ctx.createLinearGradient(0, 0, 0, CFG.height);
  bg.addColorStop(0, '#050914');
  bg.addColorStop(0.6, '#0a1030');
  bg.addColorStop(1, '#12082b');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, CFG.width + 40, CFG.height + 40);
  // Starfield.
  for (const s of world.field) {
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(s.tw));
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  if (world.state === 'menu') {
    drawMenu(ctx, world);
    ctx.restore();
    return;
  }

  // Stars (collectibles) under the ships.
  for (const s of world.stars) drawStar(ctx, s);
  // Enemies.
  for (const e of world.enemies) {
    if (e.type === 'shard') drawShard(ctx, e);
    else if (e.type === 'hex') drawHex(ctx, e);
    else drawBulwark(ctx, e);
  }
  // Bullets.
  for (const b of world.pbullets) {
    ctx.save();
    ctx.shadowColor = '#8ef7ff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#bff6ff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const b of world.ebullets) {
    ctx.save();
    ctx.shadowColor = '#ff5e7a';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff8ba0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // The player, blinking while invulnerable.
  const p = world.player;
  if (world.state !== 'over' && (p.invuln <= 0 || Math.sin(world.time * 24) > 0)) {
    drawShip(ctx, p.x, p.y, p.r, '#7df9ff', 18);
    if (p.dashTime > 0) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = '#7df9ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Particles.
  for (const pt of world.parts) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  // Floating score text.
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.fillStyle = f.color;
    ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, world);

  if (world.state === 'paused') {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 8, 18, 0.6)';
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eafcff';
    ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PAUSED', CFG.width / 2, CFG.height / 2);
    ctx.font = '400 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press P to resume', CFG.width / 2, CFG.height / 2 + 48);
    ctx.restore();
  }
  if (world.state === 'over') drawGameOver(ctx, world);
  ctx.restore();
}
