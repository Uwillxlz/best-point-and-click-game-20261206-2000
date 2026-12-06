// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Everything is drawn in code — layered
// gradients, textured shapes, a warm dusk palette — so the game needs no image files. One
// memorable scene: Gull Rock lighthouse at dusk, Mara the apprentice and old Bram, with a
// glowing lamp room, a locked door, a signpost key and an oil can by the crates.
import { DIALOGUE, FIELD, FONT, HOTSPOTS, INVENTORY, MARA, PALETTE, SLOT, UI_FONT } from './config.js';
import { objectiveText } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

const SLOT_X = { key: 250, oil: 420 };

/** Fixed stars, from a hash of their index, so the sky is the same every frame. */
const STARS = [];
for (let i = 0; i < 70; i += 1) {
  STARS.push({ x: (i * 173 + 41) % FIELD.width, y: (i * 97 + 13) % 210, r: 0.6 + ((i * 7) % 10) / 9 });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    view.ratio = ratio;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    view.x = (window.innerWidth - FIELD.width * view.scale) / 2;
    view.y = (window.innerHeight - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font || FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font || FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  // ---- the painted scene ----

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, 460);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.45, PALETTE.skyMid);
    g.addColorStop(0.8, PALETTE.skyLow);
    g.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, 470);
    // Stars, fading in as the sky darkens toward the top.
    ctx.fillStyle = '#fdf6e3';
    for (const s of STARS) {
      ctx.globalAlpha = 0.35 + 0.45 * (1 - s.y / 220);
      ctx.fillRect(s.x, s.y, s.r * 2, s.r * 2);
    }
    ctx.globalAlpha = 1;
    // Low sun, half-sunk behind the sea.
    const sun = ctx.createRadialGradient(1060, 420, 8, 1060, 420, 150);
    sun.addColorStop(0, 'rgba(255, 226, 160, 0.95)');
    sun.addColorStop(0.35, 'rgba(247, 178, 103, 0.55)');
    sun.addColorStop(1, 'rgba(247, 178, 103, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(880, 240, 360, 360);
    ctx.fillStyle = '#ffe2a0';
    ctx.beginPath();
    ctx.arc(1060, 420, 34, 0, Math.PI * 2);
    ctx.fill();
    // Slow clouds, drifting with time.
    ctx.fillStyle = 'rgba(253, 246, 227, 0.16)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 330 + state.time * 6) % (FIELD.width + 360)) - 180;
      const cy = 90 + i * 52;
      ellipse(ctx, cx, cy, 120, 16);
      ellipse(ctx, cx + 70, cy + 8, 90, 13);
    }
    // Gulls crossing the dusk.
    ctx.strokeStyle = 'rgba(40, 28, 52, 0.85)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      const gx = ((i * 420 + state.time * 22) % (FIELD.width + 200)) - 100;
      const gy = 150 + i * 46 + Math.sin(state.time * 1.4 + i * 2) * 8;
      ctx.beginPath();
      ctx.moveTo(gx - 12, gy);
      ctx.quadraticCurveTo(gx - 4, gy - 8, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 8, gx + 12, gy);
      ctx.stroke();
    }
  }

  function drawSea(state) {
    const g = ctx.createLinearGradient(0, 430, 0, 540);
    g.addColorStop(0, PALETTE.sea);
    g.addColorStop(1, PALETTE.seaDark);
    ctx.fillStyle = g;
    ctx.fillRect(0, 430, FIELD.width, 110);
    // Shimmer strokes catching the sunset.
    ctx.fillStyle = 'rgba(247, 178, 103, 0.35)';
    for (let i = 0; i < 26; i += 1) {
      const y = 438 + i * 4;
      const w = 30 + ((i * 37) % 90);
      const x = ((i * 211 + state.time * 14) % (FIELD.width + 120)) - 60;
      ctx.fillRect(x, y, w, 2);
    }
  }

  function drawCliff(state) {
    // Rolling headland the lighthouse stands on.
    ctx.fillStyle = PALETTE.cliff;
    ctx.beginPath();
    ctx.moveTo(0, 540);
    ctx.quadraticCurveTo(320, 500, 640, 528);
    ctx.quadraticCurveTo(960, 556, 1280, 520);
    ctx.lineTo(1280, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.cliffDark;
    ctx.beginPath();
    ctx.moveTo(0, 580);
    ctx.quadraticCurveTo(400, 556, 800, 582);
    ctx.quadraticCurveTo(1080, 600, 1280, 572);
    ctx.lineTo(1280, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();
    // Grass tufts and a worn dirt path to the door.
    ctx.strokeStyle = PALETTE.grass;
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 67 + 23) % FIELD.width;
      const gy = 548 + ((i * 29) % 70);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 4, gy - 12);
      ctx.moveTo(gx + 3, gy);
      ctx.lineTo(gx + 6, gy - 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#a98f68';
    ctx.beginPath();
    ctx.moveTo(560, 640);
    ctx.quadraticCurveTo(600, 600, 640, 596);
    ctx.quadraticCurveTo(680, 600, 720, 640);
    ctx.closePath();
    ctx.fill();
  }

  function drawLighthouse(state) {
    const x = 640;
    // Tower: white with two warm red bands, tapering toward the lamp room.
    ctx.fillStyle = PALETTE.lighthouseWhite;
    ctx.beginPath();
    ctx.moveTo(x - 58, 600);
    ctx.lineTo(x - 44, 182);
    ctx.lineTo(x + 44, 182);
    ctx.lineTo(x + 58, 600);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.lighthouseRed;
    ctx.beginPath();
    ctx.moveTo(x - 52, 470);
    ctx.lineTo(x - 48, 400);
    ctx.lineTo(x + 48, 400);
    ctx.lineTo(x + 52, 470);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 47, 300);
    ctx.lineTo(x - 44, 240);
    ctx.lineTo(x + 44, 240);
    ctx.lineTo(x + 47, 300);
    ctx.closePath();
    ctx.fill();
    // Weathering: soft vertical streaks.
    ctx.fillStyle = 'rgba(90, 60, 40, 0.12)';
    for (let i = 0; i < 8; i += 1) {
      const sx = x - 50 + i * 14;
      ctx.fillRect(sx, 200 + ((i * 53) % 120), 4, 90 + ((i * 31) % 120));
    }
    // Gallery railing and lamp room.
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(x - 52, 168, 104, 14);
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 48 + i * 16, 168);
      ctx.lineTo(x - 48 + i * 16, 150);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - 48, 150);
    ctx.lineTo(x + 48, 150);
    ctx.stroke();
    // Lamp glass: dark while unlit, warm gold once the lamp burns.
    const glow = state.lampLit ? '#ffe9a8' : '#2b2350';
    const glass = ctx.createLinearGradient(x - 40, 64, x + 40, 64);
    glass.addColorStop(0, glow);
    glass.addColorStop(1, state.lampLit ? '#f7b267' : '#3d3358');
    ctx.fillStyle = glass;
    ctx.fillRect(x - 40, 70, 80, 82);
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 40, 70, 80, 82);
    ctx.beginPath();
    ctx.moveTo(x - 12, 70);
    ctx.lineTo(x - 12, 152);
    ctx.moveTo(x + 12, 70);
    ctx.lineTo(x + 12, 152);
    ctx.stroke();
    // Roof cap.
    ctx.fillStyle = PALETTE.lighthouseRed;
    ctx.beginPath();
    ctx.moveTo(x - 48, 70);
    ctx.lineTo(x, 34);
    ctx.lineTo(x + 48, 70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x, 30, 6, 0, Math.PI * 2);
    ctx.fill();
    if (state.lampLit) {
      const halo = ctx.createRadialGradient(x, 111, 10, x, 111, 130);
      halo.addColorStop(0, 'rgba(255, 233, 168, 0.85)');
      halo.addColorStop(1, 'rgba(255, 233, 168, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(x - 140, -30, 280, 280);
    }
    // The door: arched, brass-knobbed; open shows warm light from the stairwell.
    if (state.doorOpen) {
      ctx.fillStyle = '#f7b267';
      ctx.fillRect(596, 420, 88, 172);
      ctx.fillStyle = '#3a2a1c';
      ctx.fillRect(596, 420, 88, 172);
      ctx.fillStyle = '#f7b267';
      ctx.fillRect(604, 428, 72, 164);
    } else {
      ctx.fillStyle = '#4a3220';
      ctx.beginPath();
      ctx.moveTo(596, 592);
      ctx.lineTo(596, 440);
      ctx.quadraticCurveTo(640, 396, 684, 440);
      ctx.lineTo(684, 592);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2e1f12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(640, 420);
      ctx.lineTo(640, 592);
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(668, 512, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLampBeam(state) {
    if (!state.lampLit) return;
    const x = 640;
    const y = 111;
    // A slow sweeping beam, plus a soft wash over the sea.
    const angle = Math.sin(state.time * 0.5) * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, 620, 0);
    beam.addColorStop(0, 'rgba(255, 233, 168, 0.55)');
    beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(620, -70);
    ctx.lineTo(620, 70);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 233, 168, 0.10)';
    ctx.fillRect(0, 430, FIELD.width, 110);
  }

  function drawSignpost(state) {
    // Wooden post with a painted board; the brass key hangs from a nail while unclaimed.
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(282, 424, 14, 176);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(236, 424, 106, 44);
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 2;
    ctx.strokeRect(236, 424, 106, 44);
    text('GULL ROCK', 289, 452, 17, '#fdf6e3', 'center', UI_FONT);
    if (!state.hasKey) {
      const sway = Math.sin(state.time * 1.2) * 0.06;
      ctx.save();
      ctx.translate(289, 468);
      ctx.rotate(sway);
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 18, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 27);
      ctx.lineTo(0, 46);
      ctx.moveTo(0, 38);
      ctx.lineTo(8, 38);
      ctx.moveTo(0, 46);
      ctx.lineTo(8, 46);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCrates(state) {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(108, 552, 64, 48);
    ctx.fillRect(172, 540, 64, 60);
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 2;
    ctx.strokeRect(108, 552, 64, 48);
    ctx.strokeRect(172, 540, 64, 60);
    ctx.beginPath();
    ctx.moveTo(108, 552);
    ctx.lineTo(172, 600);
    ctx.moveTo(172, 540);
    ctx.lineTo(236, 600);
    ctx.stroke();
    if (!state.hasOil) {
      // The oil can: a squat red can with a spout, glinting in the dusk.
      ctx.fillStyle = '#b23a2e';
      roundRect(ctx, 182, 500, 42, 40, 6);
      ctx.fill();
      ctx.fillStyle = '#7d271e';
      ctx.fillRect(196, 488, 14, 14);
      ctx.strokeStyle = '#7d271e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(224, 508);
      ctx.lineTo(240, 494);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 233, 168, 0.8)';
      ctx.fillRect(190, 510, 6, 20);
    }
  }

  function drawBram(state) {
    // Old Bram: mustard coat, white beard, flat cap, leaning on his cane by the door.
    const x = 870;
    const y = FIELD.groundY;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ellipse(ctx, x, y + 2, 46, 8);
    ctx.strokeStyle = '#5d4030';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 44, y - 96);
    ctx.lineTo(x + 50, y);
    ctx.stroke();
    // Coat.
    ctx.fillStyle = PALETTE.bramCoat;
    ctx.beginPath();
    ctx.moveTo(x - 26, y);
    ctx.lineTo(x - 20, y - 96);
    ctx.quadraticCurveTo(x, y - 108, x + 20, y - 96);
    ctx.lineTo(x + 26, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(x - 20, y - 100, 40, 8);
    // Head, beard, cap.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(x, y - 122, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6ead8';
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 118);
    ctx.quadraticCurveTo(x, y - 84, x + 18, y - 118);
    ctx.quadraticCurveTo(x + 10, y - 104, x, y - 106);
    ctx.quadraticCurveTo(x - 10, y - 104, x - 18, y - 118);
    ctx.fill();
    ctx.fillStyle = '#4a3220';
    ctx.beginPath();
    ctx.arc(x, y - 138, 21, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 24, y - 140, 48, 6);
    // Eyes and a warm smile.
    ctx.fillStyle = '#2b2350';
    ctx.fillRect(x - 9, y - 126, 3, 3);
    ctx.fillRect(x + 6, y - 126, 3, 3);
    ctx.strokeStyle = '#2b2350';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 112, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  function drawMara(state) {
    // Mara: teal cloak, dark hair in a bun, a little lantern swinging at her side.
    const mara = state.mara;
    const x = mara.x;
    const y = FIELD.groundY;
    const bob = mara.walking ? Math.abs(Math.sin(mara.bob)) * 4 : Math.sin(state.time * 2) * 1.5;
    const lean = mara.walking ? Math.sign(mara.targetX - mara.x) * 4 : 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ellipse(ctx, x, y + 2, 34, 7);
    // Cloak.
    ctx.fillStyle = PALETTE.maraCloak;
    ctx.beginPath();
    ctx.moveTo(x - 20 + lean, y - bob);
    ctx.lineTo(x - 14 + lean, y - 84 - bob);
    ctx.quadraticCurveTo(x + lean, y - 94 - bob, x + 14 + lean, y - 84 - bob);
    ctx.lineTo(x + 20 + lean, y - bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(x - 14 + lean, y - 88 - bob, 28, 5);
    // Head and hair.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(x + lean, y - 104 - bob, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.maraHair;
    ctx.beginPath();
    ctx.arc(x + lean, y - 110 - bob, 16, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + lean, y - 122 - bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2350';
    ctx.fillRect(x + lean - 6, y - 106 - bob, 3, 3);
    ctx.fillRect(x + lean + 4, y - 106 - bob, 3, 3);
    // Lantern, swinging gently as she walks.
    const swing = mara.walking ? Math.sin(mara.bob) * 6 : Math.sin(state.time * 1.6) * 3;
    const lx = x + 24 + lean + swing;
    const ly = y - 52 - bob;
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 16 + lean, y - 70 - bob);
    ctx.lineTo(lx, ly - 8);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
    glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 26, ly - 26, 52, 52);
    ctx.fillStyle = '#f7b267';
    ctx.beginPath();
    ctx.arc(lx, ly, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFireflies(state) {
    ctx.fillStyle = '#ffe9a8';
    for (const f of state.fireflies) {
      const fx = f.x + Math.sin(state.time * f.speed + f.phase) * 14;
      const fy = f.y + Math.cos(state.time * f.speed * 0.8 + f.phase) * 10;
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(state.time * 1.5 + f.phase));
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---- interaction chrome ----

  function drawHotspots(state, hoverId) {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 3);
    for (const spot of HOTSPOTS) {
      if (spot.id === 'key' && state.hasKey) continue;
      if (spot.id === 'oil' && state.hasOil) continue;
      if (spot.id === 'door' && state.doorOpen) continue;
      const cx = spot.x + spot.width / 2;
      const cy = spot.y + spot.height / 2;
      const r = 26 + pulse * 4;
      const hovered = hoverId === spot.id;
      ctx.strokeStyle = hovered ? '#ffe9a8' : PALETTE.gold;
      ctx.lineWidth = hovered ? 4 : 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = hovered ? '#ffe9a8' : PALETTE.gold;
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      // Label tag above the hotspot itself, clear of the characters standing below it.
      ctx.font = `600 15px ${UI_FONT}`;
      const w = ctx.measureText(spot.label).width + 18;
      const tx = Math.max(8, Math.min(FIELD.width - w - 8, cx - w / 2));
      const ty = Math.max(48, spot.y - 30);
      ctx.fillStyle = 'rgba(24, 18, 38, 0.88)';
      roundRect(ctx, tx, ty, w, 24, 12);
      ctx.fill();
      ctx.strokeStyle = hovered ? '#ffe9a8' : PALETTE.gold;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spot.label, tx + w / 2, ty + 13);
      ctx.textBaseline = 'alphabetic';
    }
  }

  function drawItemIcon(kind, x, y) {
    if (kind === 'key') {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + 16, y + 14, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 24);
      ctx.lineTo(x + 16, y + 44);
      ctx.moveTo(x + 16, y + 36);
      ctx.lineTo(x + 26, y + 36);
      ctx.moveTo(x + 16, y + 44);
      ctx.lineTo(x + 26, y + 44);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#b23a2e';
      roundRect(ctx, x + 8, y + 14, 34, 30, 5);
      ctx.fill();
      ctx.fillStyle = '#7d271e';
      ctx.fillRect(x + 20, y + 6, 10, 10);
      ctx.strokeStyle = '#7d271e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 42, y + 20);
      ctx.lineTo(x + 54, y + 10);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 233, 168, 0.8)';
      ctx.fillRect(x + 14, y + 20, 5, 16);
    }
  }

  function drawInventory(state) {
    ctx.fillStyle = '#241a12';
    ctx.fillRect(INVENTORY.x, INVENTORY.y, INVENTORY.width, INVENTORY.height);
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(INVENTORY.x, INVENTORY.y, INVENTORY.width, 3);
    text('SATCHEL', 24, INVENTORY.y + 48, 18, PALETTE.muted, 'left', UI_FONT);
    const entries = [
      { id: 'key', owns: state.hasKey, used: state.keyUsed },
      { id: 'oil', owns: state.hasOil, used: state.oilUsed },
    ];
    for (const entry of entries) {
      const sx = SLOT_X[entry.id];
      const sy = INVENTORY.y + 11;
      const selected = state.selected === entry.id;
      ctx.fillStyle = selected ? 'rgba(242, 201, 76, 0.25)' : 'rgba(253, 246, 227, 0.07)';
      roundRect(ctx, sx, sy, SLOT.width, SLOT.height, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? '#ffe9a8' : PALETTE.gold;
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      if (entry.owns) {
        ctx.globalAlpha = entry.used ? 0.45 : 1;
        drawItemIcon(entry.id, sx + 8, sy + 4);
        ctx.globalAlpha = 1;
        text(entry.id === 'key' ? 'Brass key' : 'Oil can', sx + 66, sy + 26, 16, PALETTE.text, 'left', UI_FONT);
        text(entry.used ? 'used ✓' : 'click, then a hotspot', sx + 66, sy + 46, 12, entry.used ? '#9ec49a' : PALETTE.muted, 'left', UI_FONT);
      } else {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(201, 184, 163, 0.5)';
        ctx.lineWidth = 1.5;
        roundRect(ctx, sx + 8, sy + 8, 42, 42, 6);
        ctx.stroke();
        ctx.setLineDash([]);
        text(entry.id === 'key' ? 'Brass key — ?' : 'Oil can — ?', sx + 58, sy + 36, 15, PALETTE.muted, 'left', UI_FONT);
      }
    }
    // The running hint, right of the slots.
    if (state.message) {
      ctx.font = `italic 17px ${FONT}`;
      const mw = ctx.measureText(state.message).width;
      const mx = Math.min(1240 - mw, 620);
      ctx.fillStyle = 'rgba(24, 18, 38, 0.85)';
      roundRect(ctx, mx - 14, INVENTORY.y + 14, mw + 28, 52, 10);
      ctx.fill();
      text(state.message, mx, INVENTORY.y + 47, 17, PALETTE.goldSoft, 'left', FONT);
    } else {
      text('Click a glowing hotspot — Mara walks over and acts.', 620, INVENTORY.y + 48, 16, PALETTE.muted, 'left', UI_FONT);
    }
  }

  function drawDialogue(state) {
    const d = state.dialogue;
    if (!d) return;
    const line = d.lines[d.index];
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.width, DIALOGUE.height, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Speaker portrait: a simple round face, gold for Bram, teal for Mara.
    const px = DIALOGUE.x + 52;
    const py = DIALOGUE.y + 52;
    ctx.fillStyle = line.speaker === 'Mara' ? PALETTE.maraCloak : PALETTE.bramCoat;
    ctx.beginPath();
    ctx.arc(px, py, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(px, py, 18, 0, Math.PI * 2);
    ctx.fill();
    if (line.speaker === 'Old Bram') {
      ctx.fillStyle = '#f6ead8';
      ctx.beginPath();
      ctx.moveTo(px - 15, py + 4);
      ctx.quadraticCurveTo(px, py + 26, px + 15, py + 4);
      ctx.fill();
      ctx.fillStyle = '#4a3220';
      ctx.beginPath();
      ctx.arc(px, py - 12, 18, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.maraHair;
      ctx.beginPath();
      ctx.arc(px, py - 8, 18, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py - 20, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    text(line.speaker, DIALOGUE.x + 100, DIALOGUE.y + 40, 20, PALETTE.goldSoft, 'left', UI_FONT);
    // The text stays in the panel's left two-thirds: Mara and Bram stand in front of the
    // panel's right side when they talk, and their figures must never cover the words.
    ctx.font = `21px ${FONT}`;
    const lines = wrapText(ctx, line.text, 480);
    lines.forEach((l, i) => {
      text(l, DIALOGUE.x + 100, DIALOGUE.y + 76 + i * 30, 21, PALETTE.text, 'left', FONT);
    });
    text(d.index + 1 < d.lines.length ? 'Click to continue ▸' : 'Click to close ▸', DIALOGUE.x + DIALOGUE.width - 24, DIALOGUE.y + DIALOGUE.height - 18, 15, PALETTE.goldSoft, 'right', UI_FONT);
  }

  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(24, 18, 38, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, 44);
    text(`✦  ${objectiveText(state)}`, 20, 29, 18, PALETTE.text, 'left', UI_FONT);
    text('GULL ROCK  ·  dusk', FIELD.width - 20, 29, 16, PALETTE.muted, 'right', UI_FONT);
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(24, 18, 38, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('THE LAST LIGHT', FIELD.width / 2, 250, 64, PALETTE.text, 'center', FONT);
    text('of Gull Rock', FIELD.width / 2, 312, 44, PALETTE.goldSoft, 'center', FONT);
    text('A point-and-click tale in one dusk: help Mara relight the lighthouse', FIELD.width / 2, 368, 21, PALETTE.muted, 'center', UI_FONT);
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 2.4);
    ctx.globalAlpha = pulse;
    text('— Click anywhere to begin —', FIELD.width / 2, 440, 22, PALETTE.goldSoft, 'center', UI_FONT);
    ctx.globalAlpha = 1;
    text('Talk · Take · Use — three hotspots, two keepsakes, one lamp to light', FIELD.width / 2, 500, 17, PALETTE.text, 'center', UI_FONT);
  }

  function drawWin(state) {
    ctx.fillStyle = 'rgba(24, 18, 38, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const panelW = 640;
    const panelH = 300;
    const px = (FIELD.width - panelW) / 2;
    const py = 170;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, px, py, panelW, panelH, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    text('✦  THE LIGHT IS LIT  ✦', FIELD.width / 2, py + 72, 40, PALETTE.goldSoft, 'center', FONT);
    text('The beam sweeps the sea again. Ships find the shore,', FIELD.width / 2, py + 128, 20, PALETTE.text, 'center', UI_FONT);
    text('and Gull Rock keeps its promise — because of you.', FIELD.width / 2, py + 158, 20, PALETTE.text, 'center', UI_FONT);
    const minutes = Math.floor(state.wonAt / 60);
    const seconds = Math.floor(state.wonAt % 60);
    text(`Lit in ${minutes}:${String(seconds).padStart(2, '0')}  ·  ${state.clicks} clicks`, FIELD.width / 2, py + 208, 18, PALETTE.muted, 'center', UI_FONT);
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 2.4);
    ctx.globalAlpha = pulse;
    text('Click to play again', FIELD.width / 2, py + 258, 20, PALETTE.goldSoft, 'center', UI_FONT);
    ctx.globalAlpha = 1;
  }

  function drawRipples(state) {
    for (const r of state.ripples) {
      const t = r.age / r.life;
      ctx.strokeStyle = `rgba(255, 233, 168, ${1 - t})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 6 + t * 34, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawSparkles(state) {
    for (const p of state.sparkles) {
      const t = 1 - p.age / p.life;
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + t * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** Paint one frame: the scene, then the HUD, dialogue and inventory for the screen. */
  function draw(state, screen, hoverId) {
    const ratio = view.ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#1b1426';
    ctx.fillRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    ctx.setTransform(ratio * view.scale, 0, 0, ratio * view.scale, ratio * view.x, ratio * view.y);
    drawSky(state);
    drawSea(state);
    drawCliff(state);
    drawSignpost(state);
    drawCrates(state);
    drawLighthouse(state);
    drawLampBeam(state);
    drawFireflies(state);
    if (screen === SCREEN_PLAY) {
      // The dialogue panel goes down first and the two characters stand in front of it,
      // so a talk never hides the people talking.
      drawHotspots(state, hoverId);
      drawTopBar(state);
      drawDialogue(state);
      drawBram(state);
      drawMara(state);
      drawRipples(state);
      drawSparkles(state);
      drawInventory(state);
    } else if (screen === SCREEN_TITLE) {
      drawBram(state);
      drawMara(state);
      drawTopBar(state);
      drawTitle(state);
    } else if (screen === SCREEN_WIN) {
      drawBram(state);
      drawMara(state);
      drawRipples(state);
      drawSparkles(state);
      drawTopBar(state);
      drawInventory(state);
      drawWin(state);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
