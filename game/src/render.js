// Everything the player sees: the island, the day-night light, the fire
// glow, the wolves, and a HUD drawn in the same art as the world — health,
// hunger and warmth bars, the inventory, the craft list and the clock.
import { VIEW, WORLD, PALETTE, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) { return a + (b - a) * t; }
function parseColor(c) {
  if (c.startsWith('#')) return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  return c.match(/\d+/g).map(Number);
}
function mixColor(c1, c2, t) {
  const a = parseColor(c1);
  const b = parseColor(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}
function hash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/** 0 = deep night, 1 = full day, from the clock hour. */
export function daylightFactor(clockHours) {
  if (clockHours >= 6 && clockHours < 17) return 1;
  if (clockHours >= 17 && clockHours < 19.5) return lerp(1, 0.32, (clockHours - 17) / 2.5);
  if (clockHours >= 19.5 || clockHours < 5) return 0.12;
  if (clockHours >= 5 && clockHours < 6) return lerp(0.12, 1, clockHours - 5);
  return 1;
}

export function clockLabel(clockHours) {
  const h = Math.floor(clockHours);
  const m = Math.floor((clockHours - h) * 60);
  const name = clockHours >= 5 && clockHours < 12 ? 'MORNING' : clockHours >= 12 && clockHours < 17.5 ? 'DAY' : clockHours >= 17.5 && clockHours < 19.5 ? 'DUSK' : clockHours >= 19.5 || clockHours < 5 ? 'NIGHT' : 'DAWN';
  return { text: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, name };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let camera = { x: 0, y: 0 };

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.strokeStyle = '#c9a35a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
  }

  function bar(x, y, w, h, value, color, label, icon) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, (w * value) / 100), h);
    ctx.strokeStyle = 'rgba(244,234,210,0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${icon} ${label}`, x + 6, y + h / 2);
    ctx.textAlign = 'right';
    ctx.fillText(String(Math.round(value)), x + w - 6, y + h / 2);
    ctx.textAlign = 'left';
  }

  function drawGround(state, daylight) {
    const grass = mixColor(PALETTE.grassNight, mixColor(PALETTE.grassDusk, PALETTE.grassDay, daylight), daylight);
    ctx.fillStyle = grass;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Dirt patches and grass tufts, fixed by index so they never jump.
    for (let i = 0; i < 60; i += 1) {
      const x = hash(i) * WORLD.width - camera.x;
      const y = hash(i + 500) * WORLD.height - camera.y;
      if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(120,90,50,0.28)' : 'rgba(40,70,35,0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y, 26 + hash(i + 9) * 30, 14 + hash(i + 21) * 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The still pond, south-west of the clearing.
    const pondX = 420 - camera.x;
    const pondY = 1150 - camera.y;
    ctx.fillStyle = mixColor('#1d3a44', PALETTE.pond, daylight);
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, 150, 80, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,240,255,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Wildflowers and fallen ember leaves, fixed by index.
    for (let i = 0; i < 46; i += 1) {
      const fx = hash(i + 200) * WORLD.width - camera.x;
      const fy = hash(i + 800) * WORLD.height - camera.y;
      if (fx < 0 || fx > VIEW.width || fy < 0 || fy > VIEW.height) continue;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(240,230,180,0.85)' : i % 3 === 1 ? 'rgba(182,120,232,0.85)' : 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 26; i += 1) {
      const lx = hash(i + 350) * WORLD.width - camera.x;
      const ly = hash(i + 950) * WORLD.height - camera.y;
      if (lx < 0 || lx > VIEW.width || ly < 0 || ly > VIEW.height) continue;
      ctx.fillStyle = 'rgba(224,120,48,0.5)';
      ctx.beginPath(); ctx.ellipse(lx, ly, 5, 2.5, hash(i) * 3, 0, Math.PI * 2); ctx.fill();
    }
    // Island edge: darker scrub at the borders.
    ctx.strokeStyle = 'rgba(20,30,25,0.6)';
    ctx.lineWidth = 26;
    ctx.strokeRect(13 - camera.x, 13 - camera.y, WORLD.width - 26, WORLD.height - 26);
  }

  function drawResource(r) {
    const x = r.x - camera.x;
    const y = r.y - camera.y;
    if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) return;
    const spent = r.amount <= 0;
    ctx.globalAlpha = spent ? 0.45 : 1;
    if (r.kind === 'tree') {
      // Two kinds of emberwood: round crowns and layered pines, mixed by
      // position so the island does not look stamped out.
      const pine = ((r.x * 7 + r.y * 13) % 2 + 2) % 2 === 0;
      if (pine) {
        ctx.fillStyle = '#6a4a2a';
        ctx.fillRect(x - 4, y - 4, 8, 24);
        const layers = [['#c85a20', -34, 22], ['#e07830', -20, 18], ['#f2a541', -8, 13]];
        for (const [col, ty, hw] of layers) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(x - hw, y + ty + 14); ctx.lineTo(x, y + ty - 10); ctx.lineTo(x + hw, y + ty + 14); ctx.closePath(); ctx.fill();
        }
      } else {
        ctx.fillStyle = '#6a4a2a';
        ctx.fillRect(x - 5, y - 6, 10, 26);
        ctx.fillStyle = PALETTE.emberTree;
        ctx.beginPath(); ctx.arc(x, y - 26, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.emberLeaf;
        ctx.beginPath(); ctx.arc(x - 12, y - 34, 14, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 13, y - 32, 12, 0, Math.PI * 2); ctx.fill();
      }
    } else if (r.kind === 'rock') {
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 12); ctx.lineTo(x - 12, y - 18); ctx.lineTo(x + 14, y - 20); ctx.lineTo(x + 26, y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b9bec6';
      ctx.beginPath(); ctx.moveTo(x - 12, y - 18); ctx.lineTo(x + 14, y - 20); ctx.lineTo(x + 4, y - 2); ctx.closePath(); ctx.fill();
    } else if (r.kind === 'bush') {
      ctx.fillStyle = '#2f5d33';
      ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 16, y + 6, 14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 16, y + 6, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.berry;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath(); ctx.arc(x - 14 + i * 7, y - 6 + ((i % 2) * 10), 4.5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.strokeStyle = PALETTE.fibre;
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath(); ctx.moveTo(x + i * 7, y + 8); ctx.quadraticCurveTo(x + i * 8, y - 8, x + i * 10, y - 16 - Math.abs(i) * -2); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    if (!spent && r.amount < r.maxAmount) {
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${r.amount}/${r.maxAmount}`, x, y + 30);
      ctx.textAlign = 'left';
    }
  }

  function drawStructure(s, state) {
    const x = s.x - camera.x;
    const y = s.y - camera.y;
    if (s.kind === 'fire') {
      ctx.fillStyle = '#7d7f85';
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * 26, y + Math.sin(a) * 12, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#5a3a20';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 16, y + 8); ctx.lineTo(x + 16, y - 6); ctx.moveTo(x + 16, y + 8); ctx.lineTo(x - 16, y - 6); ctx.stroke();
      if (s.lit) drawFlame(x, y - 8, 1, s.flame);
      else {
        ctx.fillStyle = '#cfc4ae';
        ctx.font = `bold 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('OUT — feed [R]', x, y - 34);
        ctx.textAlign = 'left';
      }
      // Fuel gauge under the fire.
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 24, y + 22, 48, 6);
      ctx.fillStyle = s.lit ? '#ff9a3c' : '#888';
      ctx.fillRect(x - 24, y + 22, 48 * (s.fuel / 100), 6);
    } else if (s.kind === 'fence') {
      ctx.fillStyle = '#8a6238';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 18 - 7, y + 14); ctx.lineTo(x + i * 18, y - 22); ctx.lineTo(x + i * 18 + 7, y + 14); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#6a4a2a';
      ctx.fillRect(x - 28, y - 2, 56, 5);
    } else if (s.kind === 'torch') {
      ctx.fillStyle = '#6a4a2a';
      ctx.fillRect(x - 3, y - 18, 6, 30);
      drawFlame(x, y - 22, 0.55, s.flame);
    } else if (s.kind === 'snare') {
      // A fibre loop pinned flat, with a trip-stick — armed until it fires.
      ctx.strokeStyle = PALETTE.snare;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y, 20, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, 12, 6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#8a6238';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 20, y - 8); ctx.lineTo(x - 26, y - 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 20, y - 8); ctx.lineTo(x + 26, y - 18); ctx.stroke();
    } else if (s.kind === 'ruin') {
      // Broken pillars and a chest: the one cache on the isle.
      ctx.fillStyle = PALETTE.ruinStone;
      ctx.fillRect(x - 44, y - 34, 12, 46);
      ctx.fillRect(x + 32, y - 26, 12, 38);
      ctx.fillStyle = '#6a6f77';
      ctx.beginPath(); ctx.moveTo(x - 52, y - 34); ctx.lineTo(x - 32, y - 34); ctx.lineTo(x - 42, y - 48); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3a20';
      ctx.fillRect(x - 18, y - 6, 36, 20);
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(x - 18, y - 14, 36, 10);
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(x - 3, y - 12, 6, 6);
      if (!s.looted) {
        ctx.fillStyle = 'rgba(255,210,122,0.5)';
        ctx.beginPath(); ctx.arc(x, y - 4, 26 + Math.sin(state.elapsed * 3) * 3, 0, Math.PI * 2); ctx.fill();
        // The hint only when it fits: the tally panel covers the top
        // right, so a ruin parked there showed a clipped "OLD".
        if (x < 910 && y > 70) {
          ctx.fillStyle = '#ffd27a';
          ctx.font = `bold 12px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText('OLD CACHE — hold [E]', x, y - 52);
          ctx.textAlign = 'left';
        }
      }
    }
  }

  function drawFlame(x, y, scale, t) {
    const flick = Math.sin(t * 9) * 3 + Math.sin(t * 23) * 1.5;
    ctx.fillStyle = PALETTE.fireEdge;
    ctx.beginPath();
    ctx.moveTo(x - 14 * scale, y + 8 * scale);
    ctx.quadraticCurveTo(x - 10 * scale, y - 18 * scale + flick, x, y - 30 * scale + flick);
    ctx.quadraticCurveTo(x + 10 * scale, y - 18 * scale + flick, x + 14 * scale, y + 8 * scale);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.moveTo(x - 7 * scale, y + 6 * scale);
    ctx.quadraticCurveTo(x - 5 * scale, y - 10 * scale + flick, x, y - 18 * scale + flick);
    ctx.quadraticCurveTo(x + 5 * scale, y - 10 * scale + flick, x + 7 * scale, y + 6 * scale);
    ctx.closePath(); ctx.fill();
  }

  function drawPlayer(state, daylight) {
    const p = state.player;
    const x = p.x - camera.x;
    const y = p.y - camera.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.28, 1.28);
    ctx.translate(-x, -y);
    const bob = p.moving ? Math.sin(state.elapsed * 12) * 2 : 0;
    // Lantern glow, always — the keeper is never fully dark.
    const glow = ctx.createRadialGradient(x, y, 6, x, y, 90);
    glow.addColorStop(0, 'rgba(255,210,122,0.5)');
    glow.addColorStop(1, 'rgba(255,210,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 90, 0, Math.PI * 2); ctx.fill();
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 20, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Cloak.
    ctx.fillStyle = p.hurtTimer > 0 && Math.floor(state.elapsed * 12) % 2 === 0 ? '#ff6a5a' : PALETTE.playerCloak;
    ctx.beginPath();
    ctx.moveTo(x, y - 24 + bob);
    ctx.quadraticCurveTo(x + 16, y - 6, x + 14, y + 18);
    ctx.quadraticCurveTo(x, y + 24, x - 14, y + 18);
    ctx.quadraticCurveTo(x - 16, y - 6, x, y - 24 + bob);
    ctx.fill();
    // Hood + face.
    ctx.fillStyle = '#2a6f5e';
    ctx.beginPath(); ctx.arc(x, y - 18 + bob, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath(); ctx.arc(x + p.facing * 3, y - 16 + bob, 7, 0, Math.PI * 2); ctx.fill();
    // Lantern in hand.
    const lx = x + p.facing * 20;
    ctx.strokeStyle = '#8a6238';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + p.facing * 10, y + 2); ctx.lineTo(lx, y + 6); ctx.stroke();
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath(); ctx.arc(lx, y + 10, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6238';
    ctx.strokeRect(lx - 6, y + 4, 12, 12);
    // Staff swing.
    if (p.swing > 0) {
      const prog = 1 - p.swing / 0.32;
      const ang = -1.2 + prog * 2.4;
      ctx.strokeStyle = '#e8d9a0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * 52 * p.facing, y + Math.sin(ang) * 52);
      ctx.stroke();
    }
    // Gather progress ring. Capped at one full turn: while fishing the
    // timer runs to 2.5s and an uncapped ring would spin five times.
    if (p.gatherTimer > 0) {
      ctx.strokeStyle = '#ffe08a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y - 36, 12, -Math.PI / 2, -Math.PI / 2 + (Math.min(p.gatherTimer, 0.5) / 0.5) * Math.PI * 2); ctx.stroke();
    }
    // Fishing: a bobber on the water between the keeper and the pond,
    // with a ripple that grows while the fish circles it.
    if (p.fishTimer > 0) {
      const pondX = 420 - camera.x;
      const pondY = 1150 - camera.y;
      const d = Math.max(1, Math.hypot(pondX - x, pondY - y));
      const bx = x + ((pondX - x) / d) * 46;
      const by = y + ((pondY - y) / d) * 46;
      const ph = (p.fishTimer % 0.6) / 0.6;
      ctx.strokeStyle = `rgba(180,220,255,${0.7 * (1 - ph)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by, 6 + ph * 18, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ff5340';
      ctx.beginPath(); ctx.arc(bx, by - 4, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(bx, by - 6, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('WREN', x, y - 42);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawWolf(w, state) {
    const x = w.x - camera.x;
    const y = w.y - camera.y;
    if (x < -90 || x > VIEW.width + 90 || y < -90 || y > VIEW.height + 90) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.2, 1.2);
    ctx.translate(-x, -y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 14, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = w.hurtTimer > 0 ? '#7a5a6a' : PALETTE.wolf;
    ctx.beginPath(); ctx.ellipse(x, y, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
    // Head, ears, snout — facing the player.
    const dir = state.player.x >= w.x ? 1 : -1;
    ctx.beginPath(); ctx.arc(x + dir * 22, y - 6, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + dir * 16, y - 14); ctx.lineTo(x + dir * 20, y - 26); ctx.lineTo(x + dir * 26, y - 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#333743';
    ctx.beginPath(); ctx.ellipse(x + dir * 32, y - 2, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Red eyes — the first thing you see in the dark.
    ctx.fillStyle = PALETTE.wolfEye;
    ctx.beginPath(); ctx.arc(x + dir * 24, y - 9, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + dir * 18, y - 9, 3.2, 0, Math.PI * 2); ctx.fill();
    if (w.state === 'chew') {
      ctx.fillStyle = '#fff';
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - 34);
      ctx.textAlign = 'left';
    }
    if (w.hp < 70) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 20, y - 44, 40, 5);
      ctx.fillStyle = PALETTE.danger;
      ctx.fillRect(x - 20, y - 44, 40 * (w.hp / 70), 5);
    }
    ctx.restore();
  }

  function drawBoar(w, state) {
    const x = w.x - camera.x;
    const y = w.y - camera.y;
    if (x < -90 || x > VIEW.width + 90 || y < -90 || y > VIEW.height + 90) return;
    const shakeX = w.state === 'aim' ? (Math.random() - 0.5) * 4 : 0;
    ctx.save();
    ctx.translate(x + shakeX, y);
    ctx.scale(1.2, 1.2);
    ctx.translate(-x, -y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 16, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Bristled back, bulky body.
    ctx.fillStyle = w.hurtTimer > 0 ? '#8a6a5a' : PALETTE.boar;
    ctx.beginPath(); ctx.ellipse(x, y, 30, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.boarBristle;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath(); ctx.moveTo(x + i * 10 - 4, y - 12); ctx.lineTo(x + i * 10, y - 24); ctx.lineTo(x + i * 10 + 4, y - 12); ctx.closePath(); ctx.fill();
    }
    const dir = state.player.x >= w.x ? 1 : -1;
    ctx.fillStyle = w.hurtTimer > 0 ? '#8a6a5a' : PALETTE.boar;
    ctx.beginPath(); ctx.arc(x + dir * 26, y - 4, 13, 0, Math.PI * 2); ctx.fill();
    // Snout + tusks.
    ctx.fillStyle = '#4a2f1c';
    ctx.beginPath(); ctx.ellipse(x + dir * 38, y, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.boarTusk;
    ctx.beginPath(); ctx.moveTo(x + dir * 34, y + 4); ctx.lineTo(x + dir * 40, y - 8); ctx.lineTo(x + dir * 44, y + 2); ctx.closePath(); ctx.fill();
    // Eyes: red while it aims, pale otherwise.
    ctx.fillStyle = w.state === 'aim' ? '#ff5340' : '#ffd27a';
    ctx.beginPath(); ctx.arc(x + dir * 28, y - 9, 3.4, 0, Math.PI * 2); ctx.fill();
    if (w.state === 'aim') {
      ctx.fillStyle = '#ff5340';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - 38);
      ctx.textAlign = 'left';
    }
    if (w.hp < 120 + (state.day - 1) * 10) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 24, y - 48, 48, 5);
      ctx.fillStyle = PALETTE.danger;
      ctx.fillRect(x - 24, y - 48, 48 * (w.hp / (120 + (state.day - 1) * 10)), 5);
    }
    ctx.restore();
  }

  function drawStalker(w, state) {
    const x = w.x - camera.x;
    const y = w.y - camera.y;
    if (x < -90 || x > VIEW.width + 90 || y < -90 || y > VIEW.height + 90) return;
    const lean = w.state === 'retreat' ? -0.25 : 0.25;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.15, 1.15);
    ctx.translate(-x, -y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 14, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Slim hooded figure, leaning into the run.
    ctx.fillStyle = w.hurtTimer > 0 ? '#6a5a7a' : PALETTE.stalker;
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.quadraticCurveTo(x + 14 + lean * 20, y - 4, x + 10 + lean * 16, y + 16);
    ctx.quadraticCurveTo(x, y + 20, x - 10 + lean * 16, y + 16);
    ctx.quadraticCurveTo(x - 14 + lean * 20, y - 4, x, y - 26);
    ctx.fill();
    const dir = state.player.x >= w.x ? 1 : -1;
    ctx.fillStyle = '#3a3049';
    ctx.beginPath(); ctx.arc(x + dir * 3, y - 20, 9, 0, Math.PI * 2); ctx.fill();
    // Pale green eyes — the only bright thing on it.
    ctx.fillStyle = PALETTE.stalkerEye;
    ctx.beginPath(); ctx.arc(x + dir * 6, y - 21, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + dir * 0, y - 21, 3.4, 0, Math.PI * 2); ctx.fill();
    if (w.hp < 45) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 16, y - 40, 32, 5);
      ctx.fillStyle = PALETTE.danger;
      ctx.fillRect(x - 16, y - 40, 32 * (w.hp / 45), 5);
    }
    ctx.restore();
  }

  function drawEnemy(w, state) {
    if (w.kind === 'boar') return drawBoar(w, state);
    if (w.kind === 'stalker') return drawStalker(w, state);
    return drawWolf(w, state);
  }

  function drawNight(state, daylight) {
    const darkness = 1 - daylight;
    if (darkness <= 0.02) return;
    // Dusk tint, then night dark.
    ctx.fillStyle = state.isDusk ? `rgba(255,110,40,${0.16 * darkness})` : `rgba(8,12,34,${0.62 * darkness})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Firelight and lantern light punch holes in the dark.
    ctx.globalCompositeOperation = 'lighter';
    const lights = [];
    for (const s of state.structures) {
      if (s.kind === 'fire' && s.lit) lights.push({ x: s.x - camera.x, y: s.y - camera.y, r: 210 });
      if (s.kind === 'torch' && s.lit) lights.push({ x: s.x - camera.x, y: s.y - camera.y, r: 110 });
    }
    lights.push({ x: state.player.x - camera.x, y: state.player.y - camera.y, r: 120 });
    for (const l of lights) {
      const g = ctx.createRadialGradient(l.x, l.y, 8, l.x, l.y, l.r);
      g.addColorStop(0, 'rgba(255,170,70,0.34)');
      g.addColorStop(1, 'rgba(255,170,70,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // Low sun rays through the canopy at dusk.
    if (state.isDusk) {
      ctx.save();
      ctx.translate(VIEW.width / 2, 0);
      ctx.rotate(0.35);
      ctx.fillStyle = `rgba(255,190,110,${0.06 * darkness + 0.03})`;
      for (let i = -3; i <= 3; i += 1) ctx.fillRect(i * 190 - 40, -80, 70, VIEW.height + 160);
      ctx.restore();
    }
    // Stars, the moon, and a thin fog that drifts with the wind.
    if (state.isNight) {
      const moonX = VIEW.width - 380;
      const moonY = 88;
      const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 70);
      halo.addColorStop(0, 'rgba(232,228,200,0.35)');
      halo.addColorStop(1, 'rgba(232,228,200,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(moonX, moonY, 70, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.moon;
      ctx.beginPath(); ctx.arc(moonX, moonY, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(180,175,150,0.5)';
      ctx.beginPath(); ctx.arc(moonX - 8, moonY - 4, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(moonX + 7, moonY + 8, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 40; i += 1) {
        const sx = hash(i + 900) * VIEW.width;
        const sy = hash(i + 300) * 220;
        ctx.fillRect(sx, sy, 2, 2);
      }
      // Fireflies drift over the grass after dark.
      for (let i = 0; i < 24; i += 1) {
        const fx = (hash(i + 400) * VIEW.width + Math.sin(state.elapsed * 0.3 + i * 1.7) * 24 + VIEW.width) % VIEW.width;
        const fy = hash(i + 600) * 520 + Math.cos(state.elapsed * 0.23 + i) * 12;
        const glow = 0.35 + 0.35 * Math.sin(state.elapsed * 2 + i * 2.1);
        ctx.fillStyle = `rgba(190,255,140,${Math.max(0.08, glow)})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      // Thin fog: slow pale bands sliding with the wind, barely there.
      for (let i = 0; i < 3; i += 1) {
        const fogX = ((hash(i + 1200) * VIEW.width + state.elapsed * (8 + i * 4) * (state.weather.wind >= 0 ? 1 : -1)) % (VIEW.width + 400)) - 200;
        const fogY = 180 + i * 180 + Math.sin(state.elapsed * 0.2 + i * 2) * 20;
        ctx.fillStyle = 'rgba(200,210,230,0.05)';
        ctx.beginPath(); ctx.ellipse(fogX, fogY, 320, 34, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawRain(state) {
    if (state.weather.rain < 0.05) return;
    ctx.strokeStyle = `rgba(180,200,230,${0.35 * state.weather.rain})`;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 60; i += 1) {
      const x = (hash(i + 700) * VIEW.width + state.elapsed * 60 * state.weather.wind) % VIEW.width;
      const y = (hash(i + 100) * VIEW.height + state.elapsed * 520) % VIEW.height;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 16); ctx.stroke();
    }
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      const x = pt.x - camera.x;
      const y = pt.y - camera.y;
      const size = pt.size || 3;
      if (pt.kind === 'poof') {
        ctx.fillStyle = `rgba(200,195,185,${Math.max(0, Math.min(0.7, pt.life))})`;
        ctx.beginPath(); ctx.arc(x, y, size * (1.6 - pt.life * 0.8), 0, Math.PI * 2); ctx.fill();
      } else if (pt.kind === 'hit') {
        ctx.fillStyle = `rgba(255,220,120,${Math.max(0, Math.min(1, pt.life * 2))})`;
        ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
      } else if (pt.kind === 'splash') {
        ctx.fillStyle = `rgba(120,200,255,${Math.max(0, Math.min(1, pt.life * 2))})`;
        ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = pt.kind === 'ember' ? 'rgba(255,150,50,0.9)' : 'rgba(220,200,120,0.8)';
        ctx.beginPath(); ctx.arc(x, y, pt.kind === 'ember' ? 2.5 : 3.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const f of state.floaters) {
      ctx.fillStyle = f.color;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.fillText(f.text, f.x - camera.x, f.y - camera.y);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
  }

  // A soft vignette, so the frame reads as finished and the eye lands
  // in the middle of the island instead of the corners.
  function drawVignette(state) {
    const g = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, state.isNight ? 'rgba(0,0,0,0.34)' : 'rgba(20,16,8,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawThreatArrows(state) {
    for (const w of state.enemies) {
      const sx = w.x - camera.x;
      const sy = w.y - camera.y;
      if (sx > -20 && sx < VIEW.width + 20 && sy > -20 && sy < VIEW.height + 20) continue;
      const cx = Math.max(30, Math.min(VIEW.width - 30, sx));
      const cy = Math.max(40, Math.min(VIEW.height - 80, sy));
      ctx.fillStyle = PALETTE.danger;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12); ctx.lineTo(cx + 10, cy + 8); ctx.lineTo(cx - 10, cy + 8); ctx.closePath(); ctx.fill();
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(w.kind === 'boar' ? 'BOAR' : w.kind === 'stalker' ? 'STALKER' : 'HOWLER', cx, cy - 20);
      ctx.textAlign = 'left';
    }
  }

  // Small recognisable icons for the inventory slots, so a slot reads as
  // wood or berry at a glance instead of a coloured square.
  function drawInvIcon(key, cx, cy) {
    if (key === 'wood') {
      ctx.fillStyle = '#a8763e';
      ctx.fillRect(cx - 9, cy - 5, 18, 10);
      ctx.strokeStyle = '#6a4a2a';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx - 9, cy); ctx.lineTo(cx + 9, cy); ctx.stroke();
    } else if (key === 'stone') {
      ctx.fillStyle = '#9aa0a8';
      ctx.beginPath(); ctx.moveTo(cx - 9, cy + 7); ctx.lineTo(cx - 3, cy - 8); ctx.lineTo(cx + 9, cy + 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9ced4';
      ctx.beginPath(); ctx.moveTo(cx - 3, cy - 8); ctx.lineTo(cx + 3, cy - 8); ctx.lineTo(cx, cy + 2); ctx.closePath(); ctx.fill();
    } else if (key === 'berry') {
      ctx.fillStyle = '#b678e8';
      ctx.beginPath(); ctx.arc(cx - 5, cy + 3, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 5, cy + 3, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy - 5, 5, 0, Math.PI * 2); ctx.fill();
    } else if (key === 'fibre') {
      ctx.strokeStyle = '#d8c25a';
      ctx.lineWidth = 2.5;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath(); ctx.moveTo(cx + i * 6, cy + 8); ctx.quadraticCurveTo(cx + i * 7, cy - 2, cx + i * 8, cy - 8); ctx.stroke();
      }
    } else if (key === 'cooked') {
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath(); ctx.arc(cx, cy + 2, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f4ead2';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 3, cy - 6); ctx.quadraticCurveTo(cx - 5, cy - 10, cx - 2, cy - 12); ctx.stroke();
    } else if (key === 'fish') {
      ctx.fillStyle = '#4fc3f7';
      ctx.beginPath(); ctx.ellipse(cx, cy, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 9, cy); ctx.lineTo(cx + 15, cy - 5); ctx.lineTo(cx + 15, cy + 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0b2a3a';
      ctx.beginPath(); ctx.arc(cx - 5, cy - 1, 1.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#e8d9a0';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 8, cy + 8); ctx.lineTo(cx + 8, cy - 8); ctx.stroke();
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath(); ctx.moveTo(cx + 8, cy - 8); ctx.lineTo(cx + 12, cy - 2); ctx.lineTo(cx + 4, cy - 2); ctx.closePath(); ctx.fill();
    }
  }

  function drawHud(state, best) {
    const p = state.player;
    const clock = clockLabel(state.clockHours);
    // Top-left: day, clock, weather.
    panel(14, 12, 296, 92);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`DAY ${state.day} — ${clock.name}`, 26, 36);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText(`${clock.text}  •  ${state.isNight ? '☾ night' : state.isDusk ? '☀ dusk' : '☀ day'}  •  ${state.weather.rain > 0.3 ? 'rain' : 'clear'}`, 26, 60);
    ctx.fillText('EMBERFALL ISLE', 26, 84);
    // Sun/moon dial.
    const dialX = 282;
    const dialY = 58;
    ctx.strokeStyle = PALETTE.hudMuted;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(dialX, dialY, 22, 0, Math.PI * 2); ctx.stroke();
    const ang = ((state.clockHours - 6) / 24) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = state.isNight ? '#e8e4c8' : '#ffd27a';
    ctx.beginPath(); ctx.arc(dialX + Math.cos(ang) * 22, dialY + Math.sin(ang) * 22, 7, 0, Math.PI * 2); ctx.fill();

    // Vital bars, left.
    panel(14, 112, 296, 178);
    bar(26, 124, 272, 22, p.hp, '#e5534b', 'HEALTH', '♥');
    bar(26, 152, 272, 22, p.hunger, '#f2a541', 'HUNGER', '🍖');
    bar(26, 180, 272, 22, p.thirst, '#4fc3f7', 'THIRST', '💧');
    bar(26, 208, 272, 22, p.warmth, '#ff6b35', 'WARMTH', '🔥');
    bar(26, 236, 272, 22, p.stamina, '#7ddb6a', 'STAMINA', '⚡');
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(p.hunger <= 0 ? 'Starving! Eat a berry [F].' : p.thirst <= 0 ? 'Thirsty! Drink at the pond [Q].' : p.warmth <= 0 ? 'Freezing! Get to the fire.' : 'Fed and warm — health slowly returns.', 26, 276);

    // Objective: the game has a goal, not just a longer life.
    panel(14, 298, 296, 52);
    ctx.fillStyle = '#ffd27a';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('GOAL — survive 2 nights', 26, 318);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`Dawn of day 3 is victory · night ${Math.min(state.day, 2)} of 2`, 26, 338);

    // Minimap: the whole isle, the fire, and the red dots coming for you.
    panel(1130, 132, 136, 92);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillText('MAP', 1138, 146);
    const mmx = 1152;
    const mmy = 156;
    const mms = 0.04;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(mmx, mmy, 92, 60);
    ctx.fillStyle = 'rgba(63,125,140,0.8)';
    ctx.beginPath(); ctx.ellipse(mmx + 420 * mms, mmy + 1150 * mms, 6, 3.2, 0.3, 0, Math.PI * 2); ctx.fill();
    for (const s of state.structures) {
      ctx.fillStyle = s.kind === 'fire' ? '#ff9a3c' : '#a8763e';
      ctx.fillRect(mmx + s.x * mms - 2, mmy + s.y * mms - 2, 4, 4);
    }
    for (const w of state.enemies) {
      ctx.fillStyle = PALETTE.danger;
      ctx.beginPath(); ctx.arc(mmx + w.x * mms, mmy + w.y * mms, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(mmx + p.x * mms, mmy + p.y * mms, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,210,0.8)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mmx + camera.x * mms, mmy + camera.y * mms, VIEW.width * mms, VIEW.height * mms);

    // Top-right: run tally, plus the fire — its fuel is the difference
    // between a night survived and a night that kills you, and a fire
    // built yesterday burns out during today, so its state is always
    // on screen, not something you discover at dusk.
    panel(1010, 12, 256, 116);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`Gathered ${state.score.gathered}  •  Crafted ${state.score.crafted}`, 1022, 36);
    ctx.fillText(`Foes down ${state.score.kills}`, 1022, 60);
    const fire = state.structures.find((s) => s.kind === 'fire');
    if (!fire) {
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText('🔥 No campfire — build one [1]', 1022, 84);
    } else if (!fire.lit) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText('🔥 FIRE IS OUT — feed it [R]', 1022, 84);
    } else {
      ctx.fillStyle = fire.fuel > 45 ? PALETTE.good : fire.fuel > 15 ? '#f2a541' : PALETTE.danger;
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText(`🔥 Fire fuel ${Math.round(fire.fuel)}`, 1022, 84);
    }
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`Best: survived to day ${best}`, 1022, 108);

    // Threat banner.
    if (state.enemies.length > 0) {
      panel(470, 12, 340, 40);
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 17px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`⚠ ${state.enemies.length} FOE${state.enemies.length > 1 ? 'S' : ''} NEAR — STAY IN THE FIRELIGHT`, 640, 38);
      ctx.textAlign = 'left';
    }

    // Inventory, bottom-left.
    const slots = [
      { key: 'wood', label: 'WOOD', count: state.inv.wood, color: '#a8763e' },
      { key: 'stone', label: 'STONE', count: state.inv.stone, color: '#9aa0a8' },
      { key: 'berry', label: 'BERRY', count: state.inv.berry, color: '#b678e8' },
      { key: 'fibre', label: 'FIBRE', count: state.inv.fibre, color: '#d8c25a' },
      { key: 'cooked', label: 'COOKED', count: state.inv.cooked, color: '#ff9a3c' },
      { key: 'fish', label: 'FISH', count: state.inv.fish, color: '#4fc3f7' },
      { key: 'spear', label: 'SPEAR', count: state.inv.spear, color: '#e8d9a0' },
    ];
    panel(14, 596, 452, 110);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('INVENTORY', 26, 616);
    slots.forEach((s, i) => {
      const x = 26 + i * 60;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x, 626, 54, 54);
      ctx.strokeStyle = s.count > 0 ? '#c9a35a' : 'rgba(200,180,140,0.35)';
      ctx.strokeRect(x, 626, 54, 54);
      drawInvIcon(s.key, x + 27, 653);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `bold 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(s.count), x + 27, 672);
      ctx.font = `10px ${FONT}`;
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.fillText(s.label, x + 27, 694);
      ctx.textAlign = 'left';
    });

    // Craft list, bottom-right.
    const crafts = [
      { key: '1', name: 'Campfire', cost: '3 wood + 2 stone', ok: state.inv.wood >= 3 && state.inv.stone >= 2 },
      { key: '2', name: 'Spike fence', cost: '4 wood + 1 fibre', ok: state.inv.wood >= 4 && state.inv.fibre >= 1 },
      { key: '3', name: 'Torch post', cost: '1 wood + 1 fibre', ok: state.inv.wood >= 1 && state.inv.fibre >= 1 },
      { key: '4', name: 'Ember spear', cost: '2 wood + 1 stone + 1 fibre', ok: state.inv.wood >= 2 && state.inv.stone >= 1 && state.inv.fibre >= 1 && !state.inv.spear },
      { key: '5', name: 'Cook berry', cost: '1 berry at a lit fire', ok: state.inv.berry >= 1 },
      { key: '6', name: 'Bandage', cost: '1 fibre — heals 25', ok: state.inv.fibre >= 1 },
      { key: '7', name: 'Stone axe', cost: '2 wood + 2 stone', ok: state.inv.wood >= 2 && state.inv.stone >= 2 && !state.player.hasAxe },
      { key: '8', name: 'Snare trap', cost: '1 wood + 2 fibre', ok: state.inv.wood >= 1 && state.inv.fibre >= 2 },
    ];
    panel(880, 452, 386, 252);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('CRAFT  —  spend one resource to save another', 894, 474);
    crafts.forEach((c, i) => {
      const y = 496 + i * 28;
      ctx.fillStyle = c.ok ? PALETTE.good : PALETTE.hudMuted;
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText(`[${c.key}] ${c.name}`, 894, y);
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = `13px ${FONT}`;
      ctx.fillText(c.cost, 1060, y);
    });

    // Message + controls, bottom-centre.
    ctx.fillStyle = 'rgba(16,24,30,0.75)';
    ctx.fillRect(478, 668, 388, 38);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.message, 672, 682);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText('WASD move • E gather • SPACE swing • SHIFT sprint • F eat • Q drink', 672, 699);
    ctx.textAlign = 'left';
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(10,16,26,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd27a';
    ctx.font = `bold 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('EMBERFALL ISLE', 640, 220);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `22px ${FONT}`;
    ctx.fillText('Keep the lantern lit. Gather, build, and survive the howlers.', 640, 262);
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText('WASD move  •  E gather wood, stone, berries, fibre — or fish at the pond', 640, 320);
    ctx.fillText('SPACE swing your staff  •  SHIFT sprint  •  F eat  •  Q drink at the pond  •  R feed the fire  •  P pause', 640, 348);
    ctx.fillText('1–8 craft, cook & snare — boars charge by day, stalkers hunt by night.', 640, 376);
    ctx.fillText('By day, gather. At dusk, build. At night, stay in the firelight —', 640, 398);
    ctx.fillText('wood burned for warmth cannot become a fence.', 640, 424);
    ctx.fillStyle = '#ffd27a';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('Goal: survive two nights — dawn of day 3 is victory.', 640, 448);
    ctx.fillStyle = '#ffd27a';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('Press SPACE or click to begin', 640, 480);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText(`Best run: survived to day ${best}`, 640, 516);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(10,10,18,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (state.won) {
      ctx.fillStyle = PALETTE.good;
      ctx.font = `bold 56px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('THE LANTERN HELD', 640, 250);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `22px ${FONT}`;
      ctx.fillText('Wren kept the lantern lit through two nights.', 640, 296);
    } else {
      ctx.fillStyle = '#ff8a6a';
      ctx.font = `bold 56px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('THE EMBER FADES', 640, 250);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `22px ${FONT}`;
      ctx.fillText(`Wren ${state.cause} on day ${state.day}.`, 640, 296);
    }
    ctx.font = `18px ${FONT}`;
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText(`Gathered ${state.score.gathered}  •  Crafted ${state.score.crafted}  •  Foes down ${state.score.kills}`, 640, 340);
    ctx.fillStyle = '#ffd27a';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press SPACE to try again', 640, 400);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    const ox = (canvas.width - VIEW.width * scale) / 2;
    const oy = (canvas.height - VIEW.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    // Screen shake: a hurt keeper feels the hit for a fraction of a second.
    const sh = state.shake || 0;
    if (sh > 0.2) ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);

    camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, state.player.x - VIEW.width / 2));
    camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, state.player.y - VIEW.height / 2));
    const daylight = daylightFactor(state.clockHours);

    drawGround(state, daylight);
    for (const r of state.resources) drawResource(r);
    for (const s of state.structures) drawStructure(s, state);
    for (const w of state.enemies) drawEnemy(w, state);
    drawParticles(state);
    drawNight(state, daylight);
    drawRain(state);
    drawVignette(state);
    // The keeper is drawn after the night dark, so the lantern keeper
    // stays readable in the dark instead of drowning in her own firelight.
    drawPlayer(state, daylight);
    drawThreatArrows(state);
    drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10,16,26,0.6)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `bold 44px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', 640, 340);
      ctx.font = `18px ${FONT}`;
      ctx.fillText('Press P to keep surviving', 640, 380);
      ctx.textAlign = 'left';
    } else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
