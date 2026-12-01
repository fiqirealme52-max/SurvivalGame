// Howlers, boars and stalkers: the night threat, the day-two charger and
// the night-two hit-and-run hunter. They spawn after dusk at the edge of
// the dark, circle just outside firelight, chew spike fences first, and
// only rush the player when the light is weak or the fence is down. A lit
// campfire is a wall they will not cross — until its fuel runs out.
import { WOLF, BOAR, STALKER, SNARE, FIRE, WORLD } from './config.js';

export function createHowler(x, y) {
  return {
    kind: 'wolf', x, y, hp: WOLF.health, state: 'stalk', attackTimer: 0, hurtTimer: 0,
    targetFence: null, howled: false, seed: Math.random(), stalkTime: 0, boldTime: 0, rootTimer: 0,
  };
}

export function createBoar(x, y) {
  return {
    kind: 'boar', x, y, hp: BOAR.health, state: 'hunt', attackTimer: 0, hurtTimer: 0,
    seed: Math.random(), stalkTime: 0, boldTime: 0, rootTimer: 0,
    chargeTimer: 0, chargeDirX: 0, chargeDirY: 1, cooldown: 0, telegraph: 0,
  };
}

export function createStalker(x, y) {
  return {
    kind: 'stalker', x, y, hp: STALKER.health, state: 'hunt', attackTimer: 0, hurtTimer: 0,
    seed: Math.random(), stalkTime: 0, boldTime: 0, rootTimer: 0, retreatTimer: 0,
  };
}

/** Hurt the player once: health, a red damage number, shake and sound flag. */
function damagePlayer(state, enemy, damage) {
  const player = state.player;
  player.hp -= damage;
  player.hurtTimer = 0.9;
  state.events.hurt = true;
  state.shake = Math.max(state.shake || 0, damage >= 14 ? 9 : 7);
  state.floaters.push({ x: player.x, y: player.y - 34, text: `-${damage}`, life: 0.9, color: '#ff5340' });
  for (let i = 0; i < 8; i += 1) {
    state.particles.push({ x: player.x, y: player.y - 10, kind: 'hit', life: 0.5, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 120, size: 3 });
  }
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

/** Spawn one boar at the edge of the player's view, day 2 onward. */
export function spawnBoar(state, random) {
  const angle = random.range(0, Math.PI * 2);
  const dist = random.range(520, 680);
  const x = Math.max(40, Math.min(WORLD.width - 40, state.player.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(WORLD.height - 40, state.player.y + Math.sin(angle) * dist));
  const boar = createBoar(x, y);
  boar.hp = BOAR.health + (state.day - 1) * 10;
  state.enemies.push(boar);
  return true;
}

/** Spawn one stalker at the edge of the player's view, night 2 only. */
export function spawnStalker(state, random) {
  const angle = random.range(0, Math.PI * 2);
  const dist = random.range(560, 720);
  const x = Math.max(40, Math.min(WORLD.width - 40, state.player.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(WORLD.height - 40, state.player.y + Math.sin(angle) * dist));
  state.enemies.push(createStalker(x, y));
  return true;
}

/** A snare fires once: the first foe inside its ring takes damage, is
 * rooted in place, and the trap is spent. */
export function updateSnares(state, dt) {
  void dt;
  for (const snare of state.structures.filter((s) => s.kind === 'snare' && s.armed)) {
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      if (Math.hypot(enemy.x - snare.x, enemy.y - snare.y) < SNARE.triggerRadius) {
        snare.armed = false;
        state.events.snare = true;
        enemy.rootTimer = SNARE.rootSeconds;
        hurtEnemy(state, enemy, SNARE.damage, snare.x, snare.y, true);
        state.floaters.push({ x: snare.x, y: snare.y - 30, text: 'SNARED!', life: 1.1, color: '#d8c25a' });
        for (let i = 0; i < 10; i += 1) {
          state.particles.push({ x: snare.x, y: snare.y - 6, kind: 'hit', life: 0.6, vx: (Math.random() - 0.5) * 200, vy: -Math.random() * 140, size: 3 });
        }
        break;
      }
    }
  }
  state.structures = state.structures.filter((s) => s.kind !== 'snare' || s.armed);
}

function updateBoar(state, boar, dt) {
  const player = state.player;
  boar.cooldown = Math.max(0, boar.cooldown - dt);
  const dPlayer = Math.hypot(player.x - boar.x, player.y - boar.y);
  const dFire = distanceToFire(state, boar.x, boar.y);
  const playerInFire = distanceToFire(state, player.x, player.y) < FIRE.lightRadius * 0.8;
  if (boar.state === 'aim') {
    boar.telegraph -= dt;
    if (boar.telegraph <= 0) {
      const d = Math.max(1, Math.hypot(player.x - boar.x, player.y - boar.y));
      boar.chargeDirX = (player.x - boar.x) / d;
      boar.chargeDirY = (player.y - boar.y) / d;
      boar.state = 'charge';
      boar.chargeTimer = BOAR.chargeSeconds;
      state.events.charge = true;
    }
    return;
  }
  if (boar.state === 'charge') {
    boar.x += boar.chargeDirX * BOAR.chargeSpeed * dt;
    boar.y += boar.chargeDirY * BOAR.chargeSpeed * dt;
    boar.chargeTimer -= dt;
    const fence = nearestFence(state, boar);
    if (fence && Math.hypot(fence.x - boar.x, fence.y - boar.y) < 56) {
      fence.hp -= 26;
      if (fence.hp <= 0) state.structures = state.structures.filter((s) => s !== fence);
      boar.state = 'recover';
      boar.chargeTimer = BOAR.recoverSeconds;
      boar.cooldown = BOAR.cooldownSeconds;
      state.floaters.push({ x: fence.x, y: fence.y - 30, text: '-26 fence', life: 0.8, color: '#ff9a3c' });
      return;
    }
    if (dPlayer < BOAR.radius + 24 && player.hurtTimer <= 0) {
      damagePlayer(state, boar, BOAR.chargeDamage);
      player.x += boar.chargeDirX * 34;
      player.y += boar.chargeDirY * 34;
      boar.state = 'recover';
      boar.chargeTimer = BOAR.recoverSeconds;
      boar.cooldown = BOAR.cooldownSeconds;
      return;
    }
    if (boar.chargeTimer <= 0) {
      boar.state = 'recover';
      boar.chargeTimer = BOAR.recoverSeconds;
      boar.cooldown = BOAR.cooldownSeconds;
    }
    return;
  }
  if (boar.state === 'recover') {
    boar.chargeTimer -= dt;
    if (boar.chargeTimer <= 0) boar.state = 'hunt';
    return;
  }
  // Hunt: circle outside the firelight, charge when the keeper is out in
  // the open and close enough to reach in one rush.
  if (playerInFire && dFire < FIRE.lightRadius) {
    boar.state = 'stalk';
    const tx = boar.x + Math.cos(boar.seed * 6 + state.elapsed * 0.4) * 60;
    const ty = boar.y + Math.sin(boar.seed * 6 + state.elapsed * 0.4) * 60;
    const d = Math.hypot(tx - boar.x, ty - boar.y);
    if (d > 4) { boar.x += ((tx - boar.x) / d) * BOAR.speed * 0.5 * dt; boar.y += ((ty - boar.y) / d) * BOAR.speed * 0.5 * dt; }
    return;
  }
  boar.state = 'hunt';
  if (dPlayer < BOAR.chargeRange && boar.cooldown <= 0) {
    boar.state = 'aim';
    boar.telegraph = BOAR.telegraphSeconds;
    return;
  }
  if (dPlayer > 4) {
    boar.x += ((player.x - boar.x) / dPlayer) * BOAR.speed * dt;
    boar.y += ((player.y - boar.y) / dPlayer) * BOAR.speed * dt;
  }
  if (dPlayer < BOAR.radius + 24 && boar.attackTimer <= 0 && player.hurtTimer <= 0) {
    damagePlayer(state, boar, BOAR.bumpDamage);
    boar.attackTimer = WOLF.attackSeconds;
  }
}

function updateStalker(state, stalker, dt) {
  const player = state.player;
  const dPlayer = Math.hypot(player.x - stalker.x, player.y - stalker.y);
  if (stalker.retreatTimer > 0) {
    stalker.retreatTimer -= dt;
    stalker.state = 'retreat';
    const d = Math.max(1, dPlayer);
    stalker.x += ((stalker.x - player.x) / d) * STALKER.retreatSpeed * dt;
    stalker.y += ((stalker.y - player.y) / d) * STALKER.retreatSpeed * dt;
    return;
  }
  if (dPlayer < STALKER.radius + 24 && stalker.attackTimer <= 0 && player.hurtTimer <= 0) {
    damagePlayer(state, stalker, STALKER.damage);
    stalker.attackTimer = STALKER.attackSeconds;
    stalker.retreatTimer = STALKER.retreatSeconds;
    stalker.state = 'retreat';
    return;
  }
  // A stalker will not step into bright firelight while the keeper stands
  // in it — it circles at the edge and darts in only when the keeper
  // steps out, or the fire dies.
  const playerInFire = distanceToFire(state, player.x, player.y) < FIRE.lightRadius * 0.7;
  const dFire = distanceToFire(state, stalker.x, stalker.y);
  let tx = player.x;
  let ty = player.y;
  if (playerInFire && dFire < FIRE.lightRadius * 0.7) {
    stalker.state = 'stalk';
    tx = stalker.x + Math.cos(stalker.seed * 6 + state.elapsed * 0.6) * 70;
    ty = stalker.y + Math.sin(stalker.seed * 6 + state.elapsed * 0.6) * 70;
  } else {
    stalker.state = 'hunt';
  }
  const d = Math.hypot(tx - stalker.x, ty - stalker.y);
  if (d > 4) {
    const speed = STALKER.speed * (stalker.state === 'stalk' ? 0.5 : 1);
    stalker.x += ((tx - stalker.x) / d) * speed * dt;
    stalker.y += ((ty - stalker.y) / d) * speed * dt;
  }
}

export function updateHowlers(state, dt, random) {
  const player = state.player;
  for (const wolf of state.enemies) {
    if (wolf.hp <= 0) continue;
    wolf.hurtTimer = Math.max(0, wolf.hurtTimer - dt);
    wolf.attackTimer = Math.max(0, wolf.attackTimer - dt);
    // A snared foe is rooted: it cannot move until the snare lets go.
    if (wolf.rootTimer > 0) {
      wolf.rootTimer -= dt;
      continue;
    }
    if (wolf.kind === 'boar') { updateBoar(state, wolf, dt); continue; }
    if (wolf.kind === 'stalker') { updateStalker(state, wolf, dt); continue; }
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
      damagePlayer(state, wolf, WOLF.damage);
      wolf.attackTimer = WOLF.attackSeconds;
    }
  }
  state.enemies = state.enemies.filter((w) => w.hp > 0);
}

export function hurtEnemy(state, wolf, damage, fromX, fromY, noKnockback) {
  wolf.hp -= damage;
  wolf.hurtTimer = 0.25;
  if (!noKnockback) {
    const d = Math.max(1, Math.hypot(wolf.x - fromX, wolf.y - fromY));
    wolf.x += ((wolf.x - fromX) / d) * 46;
    wolf.y += ((wolf.y - fromY) / d) * 46;
  }
  state.floaters.push({ x: wolf.x, y: wolf.y - 30, text: `-${damage}`, life: 0.7, color: '#ffe08a' });
  for (let i = 0; i < 6; i += 1) {
    state.particles.push({ x: wolf.x, y: wolf.y - 8, kind: 'hit', life: 0.45, vx: (Math.random() - 0.5) * 180, vy: -Math.random() * 130, size: 3 });
  }
  if (wolf.hp <= 0) {
    state.score.kills += 1;
    const label = wolf.kind === 'boar' ? 'BOAR DOWN' : wolf.kind === 'stalker' ? 'STALKER DOWN' : 'HOWLER DOWN';
    state.floaters.push({ x: wolf.x, y: wolf.y - 44, text: label, life: 1.2, color: '#7ddb6a' });
    for (let i = 0; i < 12; i += 1) {
      state.particles.push({ x: wolf.x, y: wolf.y, kind: 'poof', life: 0.8, vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 70, size: 6 + Math.random() * 8 });
    }
  }
}

/** Back-compat name: the staff swing and the old tests call it this. */
export function hurtHowler(state, wolf, damage, fromX, fromY) {
  return hurtEnemy(state, wolf, damage, fromX, fromY, false);
}
