// Recipes: what each craft costs, what it gives, and the trade-off it
// forces. Every recipe spends one resource to save another — wood that
// could be a fence becomes fire fuel; stone that could be a spear becomes
// a campfire; a berry eaten raw now is worth less than one cooked later.
export const RECIPES = {
  fire: {
    name: 'Campfire', key: '1', wood: 3, stone: 2, berry: 0, fibre: 0,
    text: '3 wood + 2 stone — light, warmth, cooking',
  },
  fence: {
    name: 'Spike fence', key: '2', wood: 4, stone: 0, berry: 0, fibre: 1,
    text: '4 wood + 1 fibre — wolves chew this first',
  },
  torch: {
    name: 'Torch post', key: '3', wood: 1, stone: 0, berry: 0, fibre: 1,
    text: '1 wood + 1 fibre — small light, keeps howlers back',
  },
  spear: {
    name: 'Ember spear', key: '4', wood: 2, stone: 1, berry: 0, fibre: 1,
    text: '2 wood + 1 stone + 1 fibre — hits twice as hard',
  },
  cook: {
    name: 'Cook berry', key: '5', wood: 0, stone: 0, berry: 1, fibre: 0,
    text: '1 berry at a lit fire — +38 hunger, not +10 raw',
  },
  bandage: {
    name: 'Bandage', key: '6', wood: 0, stone: 0, berry: 0, fibre: 1,
    text: '1 fibre — bind a wound, +25 health now',
  },
  axe: {
    name: 'Stone axe', key: '7', wood: 2, stone: 2, berry: 0, fibre: 0,
    text: '2 wood + 2 stone — gather twice as fast',
  },
  snare: {
    name: 'Snare trap', key: '8', wood: 1, stone: 0, berry: 0, fibre: 2,
    text: '1 wood + 2 fibre — hurts and roots the first foe that steps in',
  },
};

export function canAfford(inv, recipeId) {
  const r = RECIPES[recipeId];
  if (!r) return false;
  return inv.wood >= r.wood && inv.stone >= r.stone && inv.berry >= r.berry && inv.fibre >= r.fibre;
}

export function payCost(inv, recipeId) {
  const r = RECIPES[recipeId];
  inv.wood -= r.wood;
  inv.stone -= r.stone;
  inv.berry -= r.berry;
  inv.fibre -= r.fibre;
}

export function recipeList() {
  return Object.entries(RECIPES).map(([id, r]) => ({ id, ...r }));
}

/** Raw berry: quick food now, weak. Cooked berry: slow food, strong. */
export function eatBerry(state) {
  if (state.inv.berry <= 0) return 'No berries — pick the purple bushes.';
  state.inv.berry -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 10);
  return 'Ate a raw glowberry. +10 hunger.';
}

export function eatCooked(state) {
  if (state.inv.cooked <= 0) return 'No cooked berries — cook one at a lit fire [5].';
  state.inv.cooked -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 38);
  state.player.hp = Math.min(100, state.player.hp + 6);
  return 'Ate a cooked glowberry. +38 hunger, +6 health.';
}

/** A caught fish: real food, straight from the pond. */
export function eatFish(state) {
  if (state.inv.fish <= 0) return 'No fish — hold [E] at the pond to catch one.';
  state.inv.fish -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 20);
  state.player.thirst = Math.min(100, state.player.thirst + 5);
  return 'Ate a fresh-caught fish. +20 hunger.';
}

/** The pond south-west of the clearing is the island's only water. */
export function drinkPond(state) {
  const d = Math.hypot(420 - state.player.x, 1150 - state.player.y);
  if (d > 200) return 'No water nearby — the pond is south-west of the clearing.';
  if (state.player.thirst >= 100) return 'Already full — save the water for later.';
  state.player.thirst = Math.min(100, state.player.thirst + 40);
  return 'Drank from the pond. +40 thirst.';
}
