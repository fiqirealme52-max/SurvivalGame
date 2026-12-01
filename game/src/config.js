// EMBERFALL ISLE — every tuning number and colour in one place.
// The view is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. The island itself is
// bigger than one screen: the camera follows Wren, so danger has to walk
// into view before it can reach her.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2300, height: 1500 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One full day (dawn to dawn) lasts this many real seconds. */
export const DAY_SECONDS = 150;

export const PLAYER = {
  radius: 20,
  speed: 235,
  sprintMultiplier: 1.45,
  swingSeconds: 0.32,
  swingReach: 96,
  hurtSeconds: 0.9,
  gatherSeconds: 0.5,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
  maxStamina: 100,
  maxThirst: 100,
};

export const NEEDS = {
  hungerPerSecond: 0.55,
  hungerNightExtra: 0.25,
  warmthDrainNight: 2.6,
  warmthDrainRain: 1.8,
  warmthRegenByFire: 9,
  healthDrainStarving: 3.2,
  healthDrainFreezing: 4.0,
  healthDrainThirsty: 3.0,
  healthRegenFed: 1.1,
  thirstPerSecond: 0.4,
  staminaDrainSprint: 20,
  staminaRegen: 14,
};

export const WOLF = {
  radius: 22,
  speed: 148,
  speedNight: 172,
  health: 70,
  damage: 11,
  attackSeconds: 1.05,
  spawnIntervalNight: 7,
  maxPack: 5,
  fearOfFire: 185,
};

/** Boar: thick hide, charges in a straight line after a visible telegraph. */
export const BOAR = {
  radius: 26,
  speed: 108,
  health: 120,
  chargeDamage: 16,
  bumpDamage: 8,
  chargeSpeed: 330,
  chargeRange: 340,
  telegraphSeconds: 0.8,
  chargeSeconds: 0.65,
  recoverSeconds: 1.2,
  cooldownSeconds: 2.5,
};

/** Stalker: fast, thin, hits once and falls back out of reach. */
export const STALKER = {
  radius: 18,
  speed: 208,
  health: 45,
  damage: 9,
  attackSeconds: 1.6,
  retreatSeconds: 1.8,
  retreatSpeed: 250,
};

/** A snare: one-use trap, hurts and roots the first foe that steps in. */
export const SNARE = { damage: 40, rootSeconds: 2.5, triggerRadius: 48 };

/** Fishing: hold gather at the pond; one fish per catch, no luck roll. */
export const FISH = { catchSeconds: 2.5, hunger: 20 };

/** The pond and the old ruins, fixed landmarks of the isle. */
export const POND = { x: 420, y: 1150, radius: 200 };
export const RUIN = { x: 1750, y: 380, loot: { wood: 6, stone: 4, fibre: 3 } };

export const FIRE = {
  lightRadius: 210,
  fuelSeconds: 34,
  maxFuel: 100,
  cookSeconds: 2.2,
};

export const PALETTE = {
  grassDay: '#5d8a4a',
  grassDusk: '#7a6a45',
  grassNight: '#22303a',
  dirt: '#8a6a44',
  pond: '#3f7d8c',
  emberTree: '#e07830',
  emberLeaf: '#f2a541',
  rock: '#8d9299',
  berry: '#b678e8',
  fibre: '#d8c25a',
  playerCloak: '#2f8f7a',
  playerSkin: '#f0c49a',
  lantern: '#ffd27a',
  wolf: '#4a4f5e',
  wolfEye: '#ff5340',
  boar: '#6b4a2e',
  boarBristle: '#3d2716',
  boarTusk: '#f4ead2',
  stalker: '#4a4060',
  stalkerEye: '#c9f27a',
  snare: '#d8c25a',
  ruinStone: '#7d838c',
  moon: '#e8e4c8',
  fireCore: '#ffd27a',
  fireEdge: '#ff7a2a',
  hudPanel: 'rgba(16, 24, 30, 0.82)',
  hudText: '#f4ead2',
  hudMuted: '#b9ac8d',
  danger: '#ff5340',
  good: '#7ddb6a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best day survived is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall-isle.best-day';
