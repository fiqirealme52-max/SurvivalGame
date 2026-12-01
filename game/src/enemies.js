// Howlers: the night threat. They spawn after dusk at the edge of the
// dark, circle just outside firelight, chew spike fences first, and only
// rush the player when the light is weak or the fence is down. A lit
// campfire is a wall they will not cross — until its fuel runs out.
import { WOLF, FIRE, WORLD } from './config.js';

export function createHowler(x, y) {
  return {
    x, y, hp: WOLF.health, state: 'stalk', attackTimer: 0, hurtTimer: 0,
    targetFence: null, howled: false, seed: Math.random(), stalkTime: 0, boldTime: 0,
  };
}

function distanceToFire(state, x, y) {
  let best = Infinity;
  for (const s of state.structures) {
    if (s.kind !== 'fire' || !s.lit) continue;
    best = Math.min(best, Math.hypot(s.x - x, s.y - y));
  }
  return best;
}

function nearestFence(state, wolf) {
  let best = null;
  let bestD = Infinity;
  for (const s of state.structures) {
    if (s.kind !== 'fence') continue;
    const d = Math.hypot(s.x - wolf.x, s.y - wolf.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return bestD < 320 ? best : null;
}

/** Spawn one howler just outside the player's view, at night only. */
export function spawnHowler(state, random) {
  const angle = random.range(0, Math.PI * 2);
  const dist = random.range(560, 720);
  const x = Math.max(40, Math.min(WORLD.width - 40, state.player.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(WORLD.height - 40, state.player.y + Math.sin(angle) * dist));
  const wolf = createHowler(x, y);
  // Night 2 (and later): the pack comes tougher — 20 more health per
  // night survived, so the spear no longer drops them in two swings.
  wolf.hp = WOLF.health + (state.day - 1) * 20;
  state.enemies.push(wolf);
  return true;
}

export function updateHowlers(state, dt, random) {
  const player = state.player;
  for (const wolf of state.enemies) {
    wolf.hurtTimer = Math.max(0, wolf.hurtTimer - dt);
    wolf.attackTimer = Math.max(0, wolf.attackTimer - dt);
    const dPlayer = Math.hypot(player.x - wolf.x, player.y - wolf.y);
    const dFire = distanceToFire(state, wolf.x, wolf.y);
    const fence = nearestFence(state, wolf);

    // A howler will not step into bright firelight while a fence stands
    // between it and the player — it chews the fence instead. But a wolf
    // that has circled the fire for a while gets bold and rushes the
    // player anyway, so standing in the firelight is never safe forever.
    let tx = player.x;
    let ty = player.y;
    if (fence && dFire > FIRE.lightRadius * 0.55) { tx = fence.x; ty = fence.y; wolf.state = 'chew'; }
    else if (dFire < FIRE.lightRadius * 0.7 && dPlayer > 130) { wolf.state = 'stalk'; tx = wolf.x + Math.cos(wolf.seed * 6 + state.elapsed * 0.4) * 60; ty = wolf.y + Math.sin(wolf.seed * 6 + state.elapsed * 0.4) * 60; }
    else { wolf.state = 'hunt'; }
    if (wolf.state === 'stalk') wolf.stalkTime += dt;
    else wolf.stalkTime = 0;
    if (wolf.boldTime > 0) {
      wolf.boldTime -= dt;
      wolf.state = 'hunt';
      tx = player.x;
      ty = player.y;
    } else if (wolf.stalkTime > 6) {
      wolf.boldTime = 4;
      wolf.stalkTime = 0;
      wolf.state = 'hunt';
      tx = player.x;
      ty = player.y;
    }

    const d = Math.hypot(tx - wolf.x, ty - wolf.y);
    if (d > 4) {
      const speed = (state.isNight ? WOLF.speedNight : WOLF.speed) * (wolf.state === 'stalk' ? 0.45 : 1);
      wolf.x += ((tx - wolf.x) / d) * speed * dt;
      wolf.y += ((ty - wolf.y) / d) * speed * dt;
    }

    if (fence && wolf.state === 'chew' && Math.hypot(fence.x - wolf.x, fence.y - wolf.y) < 52 && wolf.attackTimer <= 0) {
      fence.hp -= 14;
      wolf.attackTimer = WOLF.attackSeconds;
      if (fence.hp <= 0) state.structures = state.structures.filter((s) => s !== fence);
    }
    if (dPlayer < WOLF.radius + 24 && wolf.attackTimer <= 0 && player.hurtTimer <= 0) {
      player.hp -= WOLF.damage;
      player.hurtTimer = 0.9;
      wolf.attackTimer = WOLF.attackSeconds;
      state.events.hurt = true;
      state.floaters.push({ x: player.x, y: player.y - 34, text: `-${WOLF.damage}`, life: 0.9, color: '#ff5340' });
    }
  }
  state.enemies = state.enemies.filter((w) => w.hp > 0);
}

export function hurtHowler(state, wolf, damage, fromX, fromY) {
  wolf.hp -= damage;
  wolf.hurtTimer = 0.25;
  const d = Math.max(1, Math.hypot(wolf.x - fromX, wolf.y - fromY));
  wolf.x += ((wolf.x - fromX) / d) * 46;
  wolf.y += ((wolf.y - fromY) / d) * 46;
  state.floaters.push({ x: wolf.x, y: wolf.y - 30, text: `-${damage}`, life: 0.7, color: '#ffe08a' });
  if (wolf.hp <= 0) {
    state.score.kills += 1;
    state.floaters.push({ x: wolf.x, y: wolf.y - 44, text: 'HOWLER DOWN', life: 1.2, color: '#7ddb6a' });
  }
}
