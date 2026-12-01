// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the island. ?shot=start|cover|day|night|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER, EVENT_DAWN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '1', 10) || 1;
  } catch {
    return 1;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best day then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  // Debug handle for automated playtests: the same state the renderer
  // draws, so a real keyboard can be driven against the real game.
  window.__emberfall = { get state() { return world.state; }, get screen() { return screen; } };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce(`Playing. Day 1. Gather before dusk.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.day > best) {
      best = world.state.day;
      saveBest(best);
    }
    announce(world.state.won ? 'You survived. The lantern held.' : `The ember fades on day ${world.state.day}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions.confirm && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions.pause && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if ((actions.pause || actions.confirm) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return actions;
    return actions;
  }

  function step(actions) {
    const before = world.state.score;
    const events = world.step(STEP, {
      dx: actions ? actions.dx : 0,
      dy: actions ? actions.dy : 0,
      gather: actions ? actions.gather : false,
      swing: actions ? actions.swing : false,
      eat: actions ? actions.eat : false,
      feed: actions ? actions.feed : false,
      drink: actions ? actions.drink : false,
      sprint: actions ? actions.sprint : false,
      craft: actions ? actions.craft : null,
    });
    if (events & EVENT_OVER) endGame();
    else if (world.state.events.hurt) audio.playHurt();
    else if (world.state.events.gather) audio.playGather();
    else if (world.state.events.craft) audio.playCraft();
    if (world.state.events.snare) audio.playSnare();
    if (world.state.events.splash) audio.playSplash();
    if (world.state.events.charge) audio.playCharge();
    if (events & EVENT_DAWN) audio.playDawn();
    void before;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = handleActions();
    const dir = input.direction();
    const merged = screen === SCREEN_PLAY ? { ...actions, dx: dir.dx, dy: dir.dy, gather: actions.gather || input.gatherHeld(), sprint: input.sprintHeld() } : actions;
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step(merged);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    audio.tickMelody(1 / 60, screen === SCREEN_PLAY);
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberfall Isle. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
