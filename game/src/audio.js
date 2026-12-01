// All sound is synthesised with WebAudio — no audio files, no network.
// Short chirps and thuds for pickups, hits and crafting, plus a slow
// two-note lantern melody that only plays while the game is running.
const NOTE = { C4: 261.6, E4: 329.6, G4: 392.0, A4: 440.0, D4: 293.7, F4: 349.2 };

export function createAudio() {
  let context = null;
  let melodyTimer = 0;
  let melodyStep = 0;
  const MELODY = [NOTE.E4, NOTE.G4, NOTE.A4, NOTE.G4, NOTE.E4, NOTE.D4, NOTE.C4, NOTE.D4];

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, type, gain) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function playGather() { tone(660, 0.12, 'sine', 0.12); tone(990, 0.1, 'sine', 0.07); }
  function playChop() { tone(180, 0.09, 'square', 0.1); tone(90, 0.12, 'triangle', 0.12); }
  function playCraft() { tone(392, 0.14, 'triangle', 0.12); tone(523, 0.18, 'triangle', 0.1); }
  function playHurt() { tone(140, 0.22, 'sawtooth', 0.14); }
  function playHit() { tone(220, 0.08, 'square', 0.1); }
  function playEat() { tone(520, 0.1, 'sine', 0.1); tone(780, 0.12, 'sine', 0.08); }
  function playHowl() { tone(311, 0.7, 'sine', 0.06); tone(466, 0.7, 'sine', 0.04); }
  function playSnare() { tone(880, 0.06, 'square', 0.1); tone(180, 0.12, 'triangle', 0.12); }
  function playSplash() { tone(420, 0.12, 'sine', 0.08); tone(640, 0.1, 'sine', 0.06); }
  function playCharge() { tone(90, 0.3, 'sawtooth', 0.12); tone(130, 0.2, 'square', 0.07); }
  function playStalker() { tone(740, 0.25, 'sine', 0.05); tone(988, 0.3, 'sine', 0.04); }
  function playDawn() { tone(523, 0.3, 'triangle', 0.09); tone(659, 0.4, 'triangle', 0.09); }

  // One soft melody note every couple of seconds while playing.
  function tickMelody(dt, playing) {
    if (!playing || !context) return;
    melodyTimer -= dt;
    if (melodyTimer > 0) return;
    melodyTimer = 2.4;
    tone(MELODY[melodyStep % MELODY.length], 1.1, 'sine', 0.035);
    melodyStep += 1;
  }

  return { unlock, playGather, playChop, playCraft, playHurt, playHit, playEat, playHowl, playDawn, playSnare, playSplash, playCharge, playStalker, tickMelody };
}
