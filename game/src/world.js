// The island itself: terrain, resources, the day-night clock, hunger and
// warmth, gathering, crafting placement, fire fuel and the wolf clock.
// Everything the renderer draws and the autopilot plays comes from here.
import { WORLD, PLAYER, NEEDS, WOLF, FIRE, DAY_SECONDS, FISH, POND, RUIN } from './config.js';
import { canAfford, payCost, eatBerry, eatCooked, eatFish, drinkPond } from './crafting.js';
import { spawnHowler, spawnBoar, spawnStalker, updateHowlers, updateSnares, hurtHowler } from './enemies.js';

export const EVENT_NONE = 0;
export const EVENT_GATHER = 1;
export const EVENT_HURT = 2;
export const EVENT_CRAFT = 4;
export const EVENT_OVER = 8;
export const EVENT_DAWN = 16;

const YIELD = { tree: { wood: 1 }, rock: { stone: 1 }, bush: { berry: 1 }, grass: { fibre: 1 } };
const KIND_NAME = { tree: 'emberwood', rock: 'stone', bush: 'glowberry', grass: 'fibre' };

function scatter(random, kind, count, minX, minY, maxX, maxY, amount) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    out.push({ kind, x: random.range(minX, maxX), y: random.range(minY, maxY), amount, maxAmount: amount, sway: random.range(0, 6.28) });
  }
  return out;
}

export function createWorld(random) {
  const world = {
    random,
    state: null,
    reset,
    step,
  };

  function reset() {
    const resources = [
      ...scatter(random, 'tree', 26, 80, 80, WORLD.width - 80, WORLD.height - 80, 3),
      ...scatter(random, 'rock', 18, 80, 80, WORLD.width - 80, WORLD.height - 80, 3),
      ...scatter(random, 'bush', 14, 80, 80, WORLD.width - 80, WORLD.height - 80, 3),
      ...scatter(random, 'grass', 22, 80, 80, WORLD.width - 80, WORLD.height - 80, 2),
    ];
    // A friendly clearing at the spawn: one of everything, close by.
    const cx = WORLD.width / 2;
    const cy = WORLD.height / 2;
    resources.push(
      { kind: 'tree', x: cx - 190, y: cy - 120, amount: 3, maxAmount: 3, sway: 1 },
      { kind: 'rock', x: cx + 210, y: cy - 90, amount: 3, maxAmount: 3, sway: 2 },
      { kind: 'bush', x: cx - 150, y: cy + 170, amount: 3, maxAmount: 3, sway: 3 },
      { kind: 'grass', x: cx + 180, y: cy + 150, amount: 2, maxAmount: 2, sway: 4 },
      { kind: 'tree', x: cx + 320, y: cy + 60, amount: 3, maxAmount: 3, sway: 5 },
    );
    world.state = {
      elapsed: 0,
      day: 1,
      clockHours: 7,
      isNight: false,
      isDusk: false,
      player: {
        x: cx, y: cy, hp: PLAYER.maxHealth, hunger: 92, warmth: 100, stamina: PLAYER.maxStamina, thirst: 90, exhausted: false, hasAxe: false,
        facing: 1, moving: false, swing: 0, hurtTimer: 0, gatherTimer: 0, fishTimer: 0,
      },
      inv: { wood: 0, stone: 0, berry: 0, fibre: 0, cooked: 0, spear: 0, fish: 0 },
      structures: [{ kind: 'ruin', x: RUIN.x, y: RUIN.y, hp: 100, lit: false, fuel: 0, flame: 0, looted: false }],
      resources,
      enemies: [],
      particles: [],
      floaters: [],
      shake: 0,
      weather: { rain: 0, rainTarget: 0, rainTimer: 18, wind: 0.4 },
      score: { gathered: 0, crafted: 0, kills: 0 },
      events: { hurt: false, gather: false, craft: false, snare: false, splash: false, charge: false },
      message: 'Gather wood and stone before dusk. Howlers come at night.',
      lastMessage: 'Gather wood and stone before dusk. Howlers come at night.',
      messageTimer: 0,
      prevNight: false,
      gameOver: false,
      won: false,
      cause: '',
      spawnTimer: 5,
      boarTimer: 22,
      stalkerTimer: 10,
      dawnAnnounced: false,
    };
    return world.state;
  }

  function nearestResource(state, maxDist) {
    let best = null;
    let bestD = Infinity;
    for (const r of state.resources) {
      if (r.amount <= 0) continue;
      const d = Math.hypot(r.x - state.player.x, r.y - state.player.y);
      if (d < bestD && d < maxDist) { bestD = d; best = r; }
    }
    return best;
  }

  function nearestFire(state, maxDist) {
    let best = null;
    let bestD = Infinity;
    for (const s of state.structures) {
      if (s.kind !== 'fire') continue;
      const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
      if (d < bestD && d < maxDist) { bestD = d; best = s; }
    }
    return best;
  }

  function nearestRuin(state, maxDist) {
    for (const s of state.structures) {
      if (s.kind !== 'ruin' || s.looted) continue;
      if (Math.hypot(s.x - state.player.x, s.y - state.player.y) < maxDist) return s;
    }
    return null;
  }

  function tryGather(state, dt) {
    // The old ruins hold one cache, once: hold E beside the broken
    // pillars and the chest gives up its wood, stone and fibre.
    const ruin = nearestRuin(state, 95);
    if (ruin) {
      state.player.gatherTimer += dt;
      if (state.player.gatherTimer < PLAYER.gatherSeconds) return;
      state.player.gatherTimer = 0;
      ruin.looted = true;
      for (const [key, value] of Object.entries(RUIN.loot)) state.inv[key] += value;
      state.score.gathered += 1;
      state.events.gather = true;
      state.floaters.push({ x: ruin.x, y: ruin.y - 40, text: '+6 wood +4 stone +3 fibre', life: 1.4, color: '#ffd27a' });
      for (let i = 0; i < 10; i += 1) {
        state.particles.push({ x: ruin.x, y: ruin.y - 10, kind: 'hit', life: 0.6, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 120, size: 3 });
      }
      state.message = 'The old cache: wood, stone and fibre. It will not refill.';
      return;
    }
    // Fishing: no resource in reach, but the pond is — hold E at the
    // water and a fish bites every couple of seconds, no luck roll.
    const dPond = Math.hypot(POND.x - state.player.x, POND.y - state.player.y);
    if (dPond < POND.radius && !nearestResource(state, 86)) {
      state.player.fishTimer += dt;
      state.player.gatherTimer = state.player.fishTimer;
      if (state.player.fishTimer < FISH.catchSeconds) return;
      state.player.fishTimer = 0;
      state.player.gatherTimer = 0;
      state.inv.fish += 1;
      state.score.gathered += 1;
      state.events.gather = true;
      state.events.splash = true;
      state.floaters.push({ x: state.player.x, y: state.player.y - 34, text: '+1 fish', life: 1, color: '#4fc3f7' });
      for (let i = 0; i < 8; i += 1) {
        state.particles.push({ x: POND.x + (state.player.x - POND.x) * 0.6, y: POND.y + (state.player.y - POND.y) * 0.6, kind: 'splash', life: 0.6, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 160, size: 3 });
      }
      state.message = 'Caught a fish! Eat it with [F] — +20 hunger.';
      return;
    }
    state.player.fishTimer = 0;
    const target = nearestResource(state, 86);
    if (!target) { state.player.gatherTimer = 0; return; }
    state.player.gatherTimer += dt;
    // A stone axe halves the time every gather takes.
    const need = state.player.hasAxe ? PLAYER.gatherSeconds / 2 : PLAYER.gatherSeconds;
    if (state.player.gatherTimer < need) return;
    state.player.gatherTimer = 0;
    const gain = YIELD[target.kind];
    for (const [key, value] of Object.entries(gain)) state.inv[key] += value;
    target.amount -= 1;
    state.score.gathered += 1;
    state.events.gather = true;
    const label = Object.entries(gain).map(([k, v]) => `+${v} ${k}`).join(' ');
    state.floaters.push({ x: target.x, y: target.y - 30, text: label, life: 1, color: '#ffe08a' });
    state.particles.push({ x: target.x, y: target.y, kind: 'leaf', life: 0.7, vx: state.weather.wind * 30, vy: -30 });
    state.message = `Gathered ${KIND_NAME[target.kind]}. ${target.amount > 0 ? 'More here.' : 'This one is spent — it regrows at dawn.'}`;
  }

  function trySwing(state) {
    const p = state.player;
    p.swing = PLAYER.swingSeconds;
    const damage = state.inv.spear ? 55 : 34;
    let hit = false;
    for (const wolf of [...state.enemies]) {
      const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
      if (d < PLAYER.swingReach + WOLF.radius) {
        hurtHowler(state, wolf, damage, p.x, p.y);
        hit = true;
      }
    }
    return hit;
  }

  function tryCraft(state, recipeId) {
    if (!recipeId) return 'Nothing to craft.';
    if (recipeId === 'cook') {
      const fire = nearestFire(state, 230);
      if (!fire || !fire.lit) return 'Cooking needs a lit campfire nearby.';
      if (state.inv.berry <= 0) return 'No berries to cook.';
      payCost(state.inv, 'cook');
      state.inv.cooked += 1;
      fire.fuel = Math.max(0, fire.fuel - 5);
      state.score.crafted += 1;
      state.events.craft = true;
      return 'Cooked a glowberry. +38 hunger when eaten [F].';
    }
    if (!canAfford(state.inv, recipeId)) return 'Not enough resources for that yet.';
    const p = state.player;
    const px = p.x + p.facing * 62;
    const py = p.y + 30;
    if (recipeId === 'spear') {
      payCost(state.inv, 'spear');
      state.inv.spear = 1;
      state.score.crafted += 1;
      state.events.craft = true;
      return 'Ember spear ready — swings hit twice as hard.';
    }
    if (recipeId === 'bandage') {
      payCost(state.inv, 'bandage');
      state.player.hp = Math.min(100, state.player.hp + 25);
      state.score.crafted += 1;
      state.events.craft = true;
      return 'Bandaged the wound. +25 health.';
    }
    if (recipeId === 'axe') {
      if (state.player.hasAxe) return 'Already carrying a stone axe.';
      payCost(state.inv, 'axe');
      state.player.hasAxe = true;
      state.score.crafted += 1;
      state.events.craft = true;
      return 'Stone axe ready — gathering is twice as fast.';
    }
    if (recipeId === 'fire') {
      if (nearestFire(state, 110)) return 'A campfire already burns here.';
      payCost(state.inv, 'fire');
      state.structures.push({ kind: 'fire', x: px, y: py, hp: 100, fuel: FIRE.maxFuel, lit: true, flame: 0 });
    } else if (recipeId === 'fence') {
      payCost(state.inv, 'fence');
      state.structures.push({ kind: 'fence', x: px, y: py, hp: 60, lit: false, fuel: 0, flame: 0 });
    } else if (recipeId === 'torch') {
      payCost(state.inv, 'torch');
      state.structures.push({ kind: 'torch', x: px, y: py, hp: 100, lit: true, fuel: 100, flame: 0 });
    } else if (recipeId === 'snare') {
      payCost(state.inv, 'snare');
      state.structures.push({ kind: 'snare', x: px, y: py, hp: 100, lit: false, fuel: 0, flame: 0, armed: true });
      state.score.crafted += 1;
      state.events.craft = true;
      return 'Snare set — the first foe that steps in is hurt and rooted.';
    }
    state.score.crafted += 1;
    state.events.craft = true;
    return 'Built. The island notices.';
  }

  function step(dt, input) {
    const state = world.state;
    if (state.gameOver) return EVENT_OVER;
    state.events.hurt = false;
    state.events.gather = false;
    state.events.craft = false;
    state.events.snare = false;
    state.events.splash = false;
    state.events.charge = false;
    state.shake = Math.max(0, (state.shake || 0) - dt * 20);
    let events = EVENT_NONE;
    state.elapsed += dt;

    // --- the clock: 7:00 start, a full day every DAY_SECONDS ---
    const dayFloat = state.elapsed / DAY_SECONDS;
    state.clockHours = (7 + dayFloat * 24) % 24;
    const newDay = Math.floor(dayFloat) + 1;
    if (newDay !== state.day) {
      state.day = newDay;
      state.dawnAnnounced = true;
      if (newDay >= 3) {
        // The goal: survive two nights. Dawn of day 3 is victory.
        state.won = true;
        state.gameOver = true;
        state.cause = 'kept the lantern lit through two nights';
        state.message = 'Dawn of day 3. The lantern held — you survived.';
        events |= EVENT_OVER;
      } else {
        events |= EVENT_DAWN;
        state.message = `Dawn of day ${state.day}. Resources regrew. The howlers are gone.`;
      }
      for (const r of state.resources) r.amount = r.maxAmount;
      state.enemies = [];
    }
    state.isNight = state.clockHours >= 19.5 || state.clockHours < 5.5;
    state.isDusk = state.clockHours >= 17.5 && state.clockHours < 19.5;
    // Night falls on a later day: warn the player the pack is worse now.
    if (state.isNight && !state.prevNight && state.day >= 2) {
      state.message = `Night ${state.day} — the pack is bigger, faster, hungrier.`;
    }
    // First light ends the night — and the howlers with it. They are
    // creatures of the dark: they flee at 05:30, not at 07:00, so a wolf
    // that survived the night cannot maul the player in the morning.
    if (!state.isNight && state.prevNight) {
      if (state.enemies.length > 0) state.message = 'Dawn breaks — the howlers melt away.';
      state.enemies = [];
    }
    state.prevNight = state.isNight;

    // --- weather: rain comes and goes, and rain hurts fire and warmth ---
    const w = state.weather;
    w.rainTimer -= dt;
    if (w.rainTimer <= 0) {
      w.rainTimer = random.range(16, 30);
      w.rainTarget = w.rainTarget > 0.3 ? 0 : random.range(0.45, 0.8);
      w.wind = random.range(-0.8, 0.8);
    }
    w.rain += (w.rainTarget - w.rain) * dt * 0.4;

    // --- movement ---
    const p = state.player;
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    p.swing = Math.max(0, p.swing - dt);
    const dx = input.dx || 0;
    const dy = input.dy || 0;
    p.moving = dx !== 0 || dy !== 0;
    // Sprinting: Shift while moving, 45% faster, burning stamina that
    // only comes back when you stop sprinting. Run dry and the legs lock
    // until stamina is back to 25 — no stutter-sprinting.
    const sprinting = !!input.sprint && !p.exhausted && p.stamina > 0 && p.moving;
    const speed = PLAYER.speed * (sprinting ? PLAYER.sprintMultiplier : 1);
    if (sprinting) {
      p.stamina = Math.max(0, p.stamina - NEEDS.staminaDrainSprint * dt);
      if (p.stamina <= 0) p.exhausted = true;
    } else {
      p.stamina = Math.min(PLAYER.maxStamina, p.stamina + NEEDS.staminaRegen * dt);
      if (p.exhausted && p.stamina >= 25) p.exhausted = false;
    }
    if (p.moving) {
      p.x = Math.max(30, Math.min(WORLD.width - 30, p.x + dx * speed * dt));
      p.y = Math.max(30, Math.min(WORLD.height - 30, p.y + dy * speed * dt));
      if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
    }
    // Simple push-out from trees, rocks and fences.
    for (const r of state.resources) {
      if (r.amount <= 0 || (r.kind !== 'tree' && r.kind !== 'rock')) continue;
      const d = Math.hypot(r.x - p.x, r.y - p.y);
      if (d < 44 && d > 0.01) { p.x += ((p.x - r.x) / d) * (44 - d); p.y += ((p.y - r.y) / d) * (44 - d); }
    }

    if (input.gather) tryGather(state, dt);
    else { p.gatherTimer = 0; p.fishTimer = 0; }
    if (input.swing) trySwing(state);
    if (input.craft) state.message = tryCraft(state, input.craft);
    if (input.eat) state.message = state.inv.cooked > 0 ? eatCooked(state) : state.inv.fish > 0 ? eatFish(state) : eatBerry(state);
    if (input.drink) state.message = drinkPond(state);
    if (input.feed) {
      const fire = nearestFire(state, 180);
      if (fire && state.inv.wood > 0) {
        state.inv.wood -= 1;
        fire.fuel = Math.min(FIRE.maxFuel, fire.fuel + FIRE.fuelSeconds);
        fire.lit = true;
        state.message = 'Fed the fire with wood. It burns brighter.';
      } else if (fire) state.message = 'No wood to feed the fire — chop an emberwood tree.';
      else state.message = 'No campfire nearby to feed.';
    }

    // --- fire fuel burns down; rain burns it faster ---
    let nearLitFire = false;
    for (const s of state.structures) {
      s.flame += dt;
      if (s.kind === 'fire') {
        s.fuel -= dt * (1 + w.rain * 1.6);
        if (s.fuel <= 0) { s.fuel = 0; s.lit = false; }
        if (s.lit && Math.hypot(s.x - p.x, s.y - p.y) < FIRE.lightRadius) nearLitFire = true;
        if (s.lit && random.chance(dt * 10)) {
          state.particles.push({ x: s.x + random.range(-8, 8), y: s.y - 6, kind: 'ember', life: random.range(0.6, 1.4), vx: w.wind * 14 + random.range(-6, 6), vy: random.range(-58, -34), size: 2.5 });
        }
      }
      if (s.kind === 'torch' && s.lit && Math.hypot(s.x - p.x, s.y - p.y) < 120) nearLitFire = true;
    }

    // --- hunger, thirst and warmth ---
    p.hunger = Math.max(0, p.hunger - NEEDS.hungerPerSecond * dt - (state.isNight ? NEEDS.hungerNightExtra * dt : 0));
    p.thirst = Math.max(0, p.thirst - NEEDS.thirstPerSecond * dt);
    if (state.isNight) {
      p.warmth = nearLitFire
        ? Math.min(100, p.warmth + NEEDS.warmthRegenByFire * dt)
        : Math.max(0, p.warmth - (NEEDS.warmthDrainNight + w.rain * NEEDS.warmthDrainRain) * dt);
    } else {
      p.warmth = Math.min(100, p.warmth + 2 * dt);
    }
    if (p.hunger <= 0) p.hp -= NEEDS.healthDrainStarving * dt;
    if (p.thirst <= 0) p.hp -= NEEDS.healthDrainThirsty * dt;
    if (p.warmth <= 0) p.hp -= NEEDS.healthDrainFreezing * dt;
    if (p.hunger > 60 && p.thirst > 60 && p.warmth > 60 && p.hp > 0) p.hp = Math.min(100, p.hp + NEEDS.healthRegenFed * dt);

    // --- howlers: spawn at night, hunt, chew fences, fear firelight ---
    // Each night survived, the pack comes bigger and faster: night 2
    // spawns every 5s with up to 7 wolves, night 3 every 4s with 9.
    // Day 2 onward a boar roams the isle by day and night; night 2 adds
    // stalkers that dart in, hit once, and fall back. Caps stay low on
    // purpose: the new foes must make the nights richer, not unwinnable.
    const countKind = (kind) => state.enemies.filter((e) => e.kind === kind).length;
    if (state.day >= 2 && !state.isNight) {
      state.boarTimer -= dt;
      if (state.boarTimer <= 0 && countKind('boar') < 2) {
        spawnBoar(state, random);
        state.boarTimer = 28;
        state.message = 'A boar roots through the brush — it charges in a straight line.';
      }
    }
    if (state.isNight) {
      state.spawnTimer -= dt;
      const maxPack = WOLF.maxPack + (state.day - 1) * 2;
      const interval = Math.max(4, WOLF.spawnIntervalNight - (state.day - 1) * 2);
      if (state.spawnTimer <= 0 && countKind('wolf') < maxPack) {
        spawnHowler(state, random);
        state.spawnTimer = interval;
        if (!state.enemies[0]?.howled) state.message = 'Howling in the dark — stay in the firelight!';
      }
      if (state.day >= 2) {
        state.boarTimer -= dt;
        if (state.boarTimer <= 0 && countKind('boar') < 1) {
          spawnBoar(state, random);
          state.boarTimer = 35;
        }
        state.stalkerTimer -= dt;
        if (state.stalkerTimer <= 0 && countKind('stalker') < 2) {
          spawnStalker(state, random);
          state.stalkerTimer = 13;
          state.message = 'Something fast moves at the edge of the firelight…';
        }
      }
    }
    updateSnares(state, dt);
    updateHowlers(state, dt, random);
    if (state.events.hurt) events |= EVENT_HURT;
    if (state.events.gather) events |= EVENT_GATHER;
    if (state.events.craft) events |= EVENT_CRAFT;

    // --- particles and floating text age out ---
    for (const pt of state.particles) { pt.life -= dt; pt.x += (pt.vx || 0) * dt; pt.y += (pt.vy || 0) * dt; }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const f of state.floaters) { f.life -= dt; f.y -= 22 * dt; }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    // The footer message goes stale: after 8s without news, fall back to
    // a hint for this part of the day, so the bar never reads dead.
    if (state.message !== state.lastMessage) { state.lastMessage = state.message; state.messageTimer = 0; }
    else {
      state.messageTimer += dt;
      if (state.messageTimer > 8 && !state.gameOver && !state.won) {
        state.message = state.isNight ? 'Night — stay in the firelight. Feed the fire [R].' : state.isDusk ? 'Dusk — the howlers come soon. Feed the fire [R].' : 'Day — gather wood and stone. Cook berries at a lit fire [5].';
        state.messageTimer = 0;
      }
    }

    if (p.hp <= 0 && !state.won) {
      p.hp = 0;
      state.gameOver = true;
      state.cause = state.hunger <= 0 ? 'starved as the fire died' : state.thirst <= 0 ? 'died of thirst, the pond so close' : state.warmth <= 0 ? 'froze in the dark' : 'taken by the howlers';
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return world;
}
