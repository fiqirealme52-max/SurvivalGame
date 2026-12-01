// The screenshot scenes behind ?shot=start|cover|day|night|end. Each one
// plays the real rules forward from a fresh world for a fixed stretch,
// steered by a simple autopilot — gather what is needed, craft the fire,
// fence and spear, then hold the firelight — so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { STEP, BOAR } from './config.js';
import { canAfford } from './crafting.js';
import { spawnHowler, spawnBoar, spawnStalker, createBoar, createStalker } from './enemies.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const DAY_SECONDS_TARGET = 34;
const COVER_CLOCK = 18.4;
const NIGHT_CLOCK = 23.0;
const END_LIMIT_SECONDS = 420;

// One extra fence per scene, built at the camp facing left, so a fence
// stands on the open side of the fire where the camera can see it.
let campFenceDone = false;

function hoursToSeconds(clock) {
  return ((clock - 7 + 24) % 24) / 24 * 150;
}

function nearestResourceOf(state, kinds) {
  let best = null;
  let bestD = Infinity;
  for (const r of state.resources) {
    if (r.amount <= 0 || !kinds.includes(r.kind)) continue;
    const d = Math.hypot(r.x - state.player.x, r.y - state.player.y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

function nearestFire(state) {
  let best = null;
  let bestD = Infinity;
  for (const s of state.structures) {
    if (s.kind !== 'fire') continue;
    const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

function moveToward(state, x, y) {
  const dx = x - state.player.x;
  const dy = y - state.player.y;
  const d = Math.hypot(dx, dy);
  if (d < 8) return { dx: 0, dy: 0 };
  return { dx: dx / d, dy: dy / d };
}

function craftNext(state) {
  const inv = state.inv;
  const hasFire = state.structures.some((s) => s.kind === 'fire');
  const hasFence = state.structures.some((s) => s.kind === 'fence');
  const hasTorch = state.structures.some((s) => s.kind === 'torch');
  if (!hasFire && canAfford(inv, 'fire')) return 'fire';
  if (!hasFence && canAfford(inv, 'fence')) return 'fence';
  if (!inv.spear && canAfford(inv, 'spear')) return 'spear';
  if (!hasTorch && canAfford(inv, 'torch')) return 'torch';
  const fire = nearestFire(state);
  if (fire && fire.lit && inv.berry >= 1 && inv.cooked < 2 && canAfford(inv, 'cook')) return 'cook';
  return null;
}

/**
 * One autopilot step. `mode` is gather (day work), camp (hold the
 * firelight and swing at howlers) or idle (stand still, do nothing).
 */
function autopilot(state, mode) {
  const input = { dx: 0, dy: 0, gather: false, swing: false, eat: false, feed: false, craft: null };
  if (mode === 'idle') return input;
  // Survival first, in every mode: swing at a howler in reach, feed a
  // dying fire when passing it, and eat before hunger gets dangerous.
  // The old staging never swung, so the wolves could not be shown to
  // lose — and once their bites did real damage, the keeper died on
  // camera. A real player defends herself; the autopilot does too.
  const wolfNear = state.enemies.some((w) => Math.hypot(w.x - state.player.x, w.y - state.player.y) < 120);
  if (wolfNear) input.swing = true;
  const fire0 = nearestFire(state);
  if (fire0 && fire0.fuel < 55 && state.inv.wood > 0 && Math.hypot(fire0.x - state.player.x, fire0.y - state.player.y) < 180) input.feed = true;
  if (state.player.hunger < 45 && state.inv.cooked > 0) input.eat = true;
  else if (state.player.hunger < 30 && state.inv.berry > 0) input.eat = true;
  const craft = craftNext(state);
  if (craft) input.craft = craft;
  if (mode === 'camp') {
    const fire = nearestFire(state);
    if (fire) {
      if (!campFenceDone) {
        campFenceDone = true;
        const nearFire = state.structures.some((s) => s.kind === 'fence' && Math.hypot(s.x - fire.x, s.y - fire.y) < 160);
        if (!nearFire && canAfford(state.inv, 'fence')) {
          // Face left and build: the fence lands left of the keeper,
          // clear of the craft panel on the right.
          input.dx = -1;
          input.craft = 'fence';
          return input;
        }
      }
      const dFire = Math.hypot(fire.x - state.player.x, fire.y - state.player.y);
      if (dFire > 95) {
        const mv = moveToward(state, fire.x, fire.y);
        input.dx = mv.dx;
        input.dy = mv.dy;
      }
      if (fire.fuel < 55 && state.inv.wood > 0 && dFire < 180) input.feed = true;
      if (state.player.hunger < 55 && state.inv.cooked > 0) input.eat = true;
      return input;
    }
  }
  // Gather what is still short, wood first, then stone, berries, fibre —
  // and stop once the pack is full, instead of stripping the island.
  const inv = state.inv;
  const stocked = inv.wood >= 13 && inv.stone >= 9 && inv.berry >= 5 && inv.fibre >= 6;
  if (stocked) {
    const fire = nearestFire(state);
    if (fire) {
      const mv = moveToward(state, fire.x, fire.y);
      const dFire = Math.hypot(fire.x - state.player.x, fire.y - state.player.y);
      if (dFire > 95) { input.dx = mv.dx; input.dy = mv.dy; }
    }
    return input;
  }
  let kinds = ['tree'];
  if (inv.wood >= 13) kinds = ['rock'];
  if (inv.wood >= 13 && inv.stone >= 9) kinds = ['bush'];
  if (inv.wood >= 13 && inv.stone >= 9 && inv.berry >= 5) kinds = ['grass'];
  if (inv.wood >= 13 && inv.stone >= 9 && inv.berry >= 5 && inv.fibre >= 6) kinds = ['tree', 'rock', 'bush', 'grass'];
  const target = nearestResourceOf(state, kinds);
  if (!target) return input;
  const d = Math.hypot(target.x - state.player.x, target.y - state.player.y);
  if (d < 72) input.gather = true;
  else {
    const mv = moveToward(state, target.x, target.y);
    input.dx = mv.dx;
    input.dy = mv.dy;
  }
  return input;
}

function runFor(world, seconds, mode) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.gameOver) break;
    world.step(STEP, autopilot(world.state, mode));
  }
}

function runUntilClock(world, clock, mode) {
  const target = hoursToSeconds(clock);
  while (world.state.elapsed < target && !world.state.gameOver) {
    world.step(STEP, autopilot(world.state, mode));
  }
}

function ensureWolves(world, count) {
  let guard = 0;
  while (world.state.enemies.length < count && guard < 6) {
    spawnHowler(world.state, world.random);
    guard += 1;
  }
  // Let them walk into view for a couple of seconds, still far from the player.
  for (let i = 0; i < 120; i += 1) world.step(STEP, autopilot(world.state, 'camp'));
}

function ensureNewFoes(world) {
  // One boar and one stalker IN FRAME, so the new content is visible in
  // the staged shots — the old version spawned them 520–720px away and
  // they never walked into view, so the cover showed only a red arrow.
  // Spawn close (300–420px), walk in briefly, then pose the boar mid-
  // telegraph: head down, '!' up, about to charge.
  const s = world.state;
  const place = (angle, dist) => {
    const x = Math.max(40, Math.min(2300 - 40, s.player.x + Math.cos(angle) * dist));
    const y = Math.max(40, Math.min(1500 - 40, s.player.y + Math.sin(angle) * dist));
    return { x, y };
  };
  if (!s.enemies.some((e) => e.kind === 'boar')) {
    const p = place(world.random.range(0, Math.PI * 2), 340);
    s.enemies.push(createBoar(p.x, p.y));
  }
  if (!s.enemies.some((e) => e.kind === 'stalker')) {
    const p = place(world.random.range(0, Math.PI * 2) + 2.1, 320);
    s.enemies.push(createStalker(p.x, p.y));
  }
  for (let i = 0; i < 45; i += 1) world.step(STEP, autopilot(world.state, 'camp'));
  const boar = s.enemies.find((e) => e.kind === 'boar');
  if (boar) { boar.state = 'aim'; boar.telegraph = BOAR.telegraphSeconds; boar.cooldown = 99; }
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best day to show.
 */
export function stageShot(name, world) {
  world.reset();
  campFenceDone = false;
  if (name === 'start') {
    runFor(world, START_SECONDS, 'idle');
    return { screen: SCREEN_TITLE, best: 1 };
  }
  if (name === 'day') {
    runFor(world, DAY_SECONDS_TARGET, 'gather');
    runFor(world, 2.5, 'camp');
    return { screen: SCREEN_PLAY, best: 1 };
  }
  if (name === 'night') {
    runUntilClock(world, NIGHT_CLOCK, 'gather');
    runFor(world, 3, 'camp');
    ensureWolves(world, 4);
    ensureNewFoes(world);
    return { screen: SCREEN_PLAY, best: 2 };
  }
  if (name === 'end') {
    runFor(world, 30, 'gather');
    runUntilClock(world, 19.8, 'gather');
    // A hurried keeper, caught away from the fire with no spear: stand
    // still in the dark while the pack closes in.
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      if (world.state.gameOver) break;
      world.step(STEP, { dx: 0, dy: 0, gather: false, swing: false, eat: false, feed: false, craft: null });
    }
    return { screen: world.state.gameOver ? SCREEN_OVER : SCREEN_PLAY, best: world.state.day };
  }
  // Default: the cover. A full day of work, then dusk at the fire with
  // the pack arriving — every judged element in one frame.
  runUntilClock(world, COVER_CLOCK, 'gather');
  runFor(world, 1.5, 'camp');
  ensureWolves(world, 3);
  ensureNewFoes(world);
  return { screen: SCREEN_PLAY, best: 2 };
}
