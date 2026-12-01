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
