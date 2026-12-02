// NOVA HARVEST — configuration. One place for every number the game tunes by.
export const VIEW = { width: 1280, height: 720 };

export const PLAYER = {
  radius: 16,
  speed: 460,
  fireInterval: 0.14,
  bulletSpeed: 720,
  bulletRadius: 5,
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 1.1,
  invulnTime: 1.6,
};

export const LIVES = 3;
export const STEP = 1 / 60;
export const BEST_KEY = 'nova-harvest-best';

// Combo: each star collected within COMBO_WINDOW seconds of the last one raises the
// multiplier by one step, up to COMBO_MAX. Taking a hit resets it to x1.
export const COMBO_WINDOW = 2.0;
export const COMBO_MAX = 8;

// Graze: an enemy that passes within GRAZE_RADIUS of the ship without touching it
// pays GRAZE_POINTS and shows a GRAZE popup. Risk pays.
export const GRAZE_RADIUS = 46;
export const GRAZE_POINTS = 15;

// Enemy types: hp, radius, speed, score, stars dropped.
export const ENEMIES = {
  shard: { hp: 1, radius: 14, speed: 150, score: 10, stars: 1, color: '#ff4d8d' },
  hex: { hp: 2, radius: 20, speed: 105, score: 25, stars: 2, color: '#b26bff' },
  bulwark: { hp: 4, radius: 30, speed: 62, score: 60, stars: 3, color: '#ff9f1c' },
};

// A wave lasts WAVE_SECONDS; each wave spawns faster and in denser patterns.
export const WAVE_SECONDS = 22;
export const SPAWN_BASE = 0.55;
export const SPAWN_PER_WAVE = 0.09;
export const SPEED_PER_WAVE = 0.08;

export const STAR_VALUE = 10;
export const STAR_FALL_SPEED = 90;
