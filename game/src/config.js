// NOVA HARVEST — tuning constants. One place for every number the game
// balances on, so a play-test tweak never means hunting through logic.
export const CFG = {
  width: 1280,
  height: 720,
  // Player
  playerRadius: 16,
  playerSpeed: 460,
  playerLives: 3,
  invulnSeconds: 2.0,
  dashSeconds: 0.22,
  dashCooldown: 1.4,
  dashSpeed: 950,
  // Shooting
  fireInterval: 0.14,
  bulletSpeed: 720,
  bulletRadius: 5,
  enemyBulletSpeed: 260,
  enemyBulletRadius: 6,
  // Enemies: shard = quick dart, hex = shooter, bulwark = tank
  enemies: {
    shard: { radius: 14, hp: 1, speed: 190, score: 100, color: '#ff4fd8' },
    hex: { radius: 22, hp: 2, speed: 110, score: 200, color: '#ff9a2a' },
    bulwark: { radius: 38, hp: 5, speed: 55, score: 500, color: '#b26bff' },
  },
  // Waves: a fresh wave every 22 s, denser and quicker as they climb
  waveSeconds: 22,
  baseWaveSize: 6,
  waveSizeStep: 2,
  speedStep: 14,
  // Stars and combos
  starRadius: 10,
  starFall: 120,
  starScore: 50,
  comboWindow: 3.0,
  comboMax: 8,
  grazeRadius: 30,
  grazeScore: 15,
  // Presentation
  starfieldCount: 130,
  shakeDecay: 26,
};
