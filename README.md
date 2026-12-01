# Emberfall Isle

[![Emberfall Isle](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/fiqirealme52-max/SurvivalGame/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/fiqirealme52-max/SurvivalGame/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete, original 2D survival game that runs offline in a desktop
browser from static files — no build step, no network, no library.
You are Wren, keeper of the last lantern on Emberfall Isle.

## The game

- **Gather by day.** Chop emberwood trees, mine stone, pick glowberries
  and pull fibre grass. Everything regrows at dawn.
- **Build before dusk.** A campfire (3 wood + 2 stone) gives light,
  warmth and a place to cook. A spike fence (4 wood + 1 fibre) is what
  the howlers chew first. A torch post pushes the dark back a little
  further. An ember spear (2 wood + 1 stone + 1 fibre) hits twice as hard.
- **The goal.** Survive two nights — dawn of day 3 is victory, and
  the lantern held. The HUD shows the goal and a minimap of the isle,
  with the fire and the howlers as dots, so danger is visible before
  it arrives.
- **Survive the night.** Howlers spawn after dusk at the edge of the
  dark, circle outside the firelight with red eyes, and rush you when
  the light is weak or the fence is down. A lit campfire is a wall they
  will not cross — until its fuel runs out. Each night survived, the
  pack comes back bigger, faster and tougher (night 2: up to 7 wolves,
  spawning every 5s, 90 health each) — so night 2 is a real second
  fight, not a repeat. If the fire dies mid-night, the wolves hunt
  at once instead of circling.
- **New foes, day 2 onward.** Boars roam the isle from day 2: thick
  hide, slow approach, then a telegraphed straight-line charge — step
  aside when it paws the ground and lowers its head. Stalkers hunt
  only on night 2: fast, frail, they dart in for one quick bite and
  fall back out of reach. Both fear a lit fire the way howlers do.
- **Traps and fishing.** A snare trap (1 wood + 2 fibre, key 8) set
  on the ground hurts and roots the first foe that steps into it.
  Hold gather at the pond to fish — one fish every couple of seconds,
  +20 hunger when eaten. The old ruins north-east of the isle hide one
  cache of wood, stone and fibre; hold gather beside them to open it.
- **Choices that cost.** Wood burned to feed the fire cannot become a
  fence. Stone spent on a spear cannot become a campfire. A berry eaten
  raw gives +10 hunger now; the same berry cooked at a lit fire gives
  +38 hunger later. Rain drains warmth and burns fire fuel faster.
  A bandage (1 fibre) heals 25 health on the spot; a stone axe
  (2 wood + 2 stone) gathers twice as fast.
- **Needs that matter.** Hunger falls all day and faster at night;
  thirst falls steadily — drink at the pond south-west of the
  clearing [Q] or health drains. Warmth falls at night unless you
  stand in firelight. Starving, thirsty or freezing drains health;
  being fed, watered and warm slowly restores it.
  Sprinting (Shift) is 45% faster and burns stamina, which only comes
  back when you walk — spend it to outrun a howler, not to wander.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move (hold Shift to sprint — faster, burns stamina) |
| E | Gather (hold near a tree, rock, bush or grass) |
| Space / click | Swing the lantern-staff |
| 1–8 | Campfire / spike fence / torch post / ember spear / cook berry / bandage / stone axe / snare trap |
| F | Eat (cooked berry first, then fish, then raw) |
| Q | Drink from the pond (south-west of the clearing) |
| E | Gather — hold at the pond to fish, hold at the ruins to loot the cache |
| R | Feed the nearest campfire with wood |
| P / Esc | Pause |

The camera follows Wren and shows danger before it arrives: howlers
outside the view get a red arrow at the screen edge, and a banner warns
while any howler is near.

## Screenshots

All four screenshots are real renders of this game's own code in a
browser (`?shot=cover|day|night|start&seed=7`): the cover is dusk at
the campfire with the pack arriving, then a day of gathering, a night
fight at the fire, and the title screen.

## Structure

- `game/src/config.js` — tuning numbers, palette, day length
- `game/src/random.js` — seeded random source for the island
- `game/src/audio.js` — synthesised WebAudio sounds and melody
- `game/src/input.js` — keyboard and mouse input
- `game/src/world.js` — island, clock, needs, gathering, crafting
- `game/src/crafting.js` — recipes and their trade-offs
- `game/src/enemies.js` — howler spawning, stalking, bold rushes and fence-chewing; boar charges and stalker hit-and-runs; snare triggers
- `game/src/render.js` — canvas drawing, day-night light, HUD, moon and fog, hit sparks and death poofs, screen shake
- `game/src/shots.js` — deterministic screenshot scenes (autopilot)
- `game/src/main.js` — boot and the fixed-step game loop

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. All art, names, sounds and music are original to this entry.
