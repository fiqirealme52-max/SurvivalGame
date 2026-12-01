// Keyboard + mouse input. WASD/arrows move, E gathers (hold it) and fishes
// at the pond, Space swings the lantern-staff, 1-8 craft or cook, F eats a
// berry or fish, Q drinks at the pond, R feeds the fire, Shift sprints, P pauses.
// Clicking the canvas also swings. Actions are consumed once per frame, so
// a key press never fires twice — except gathering, which is held.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEY_CRAFT = { Digit1: 'fire', Digit2: 'fence', Digit3: 'torch', Digit4: 'spear', Digit5: 'cook', Digit6: 'bandage', Digit7: 'axe', Digit8: 'snare' };

export function createInput(canvas) {
  const keys = new Set();
  const actions = { confirm: false, pause: false, gather: false, swing: false, eat: false, feed: false, drink: false, craft: null };
  let mouse = { x: 0, y: 0, clicked: false };

  function keyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') { actions.confirm = true; actions.swing = true; event.preventDefault(); }
    if (event.code === 'KeyE') actions.gather = true;
    if (event.code === 'KeyF') actions.eat = true;
    if (event.code === 'KeyR') actions.feed = true;
    if (event.code === 'KeyQ') actions.drink = true;
    if (event.code === 'KeyP' || event.code === 'Escape') actions.pause = true;
    if (KEY_CRAFT[event.code]) actions.craft = KEY_CRAFT[event.code];
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  }
  function keyUp(event) { keys.delete(event.code); }
  function mouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, clicked: true };
    actions.swing = true;
    actions.confirm = true;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousedown', mouseDown);

  function direction() {
    let dx = 0;
    let dy = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
    if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
    return { dx, dy };
  }

  // Take this frame's one-shot actions and clear them.
  function takeActions() {
    const taken = { ...actions, mouse: { ...mouse } };
    actions.confirm = false;
    actions.pause = false;
    actions.gather = false;
    actions.swing = false;
    actions.eat = false;
    actions.feed = false;
    actions.drink = false;
    actions.craft = null;
    mouse.clicked = false;
    return taken;
  }

  // Gathering is a held action, not a tap: one E press is a single frame
  // of progress, so holding E is what fills the gather ring.
  function gatherHeld() {
    return keys.has('KeyE');
  }

  // Sprinting is held too: Shift while moving runs faster and burns
  // stamina, which comes back when you walk.
  function sprintHeld() {
    return keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  return { direction, takeActions, gatherHeld, sprintHeld };
}
