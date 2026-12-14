// REEL LEGENDS scene: one raised 3/4 broadcast camera for everything
// (CAMERA-CHARACTER-RESEARCH.md section 3, approved concept-camera-proof).
// Horizon y=264, water is a receding plane, depth scale s(y), Cole foreground
// on the dock corner facing the water, Vex on the far pier facing left and
// actively fishing, Marlowe seated IN his boat mid-distance. Rich village /
// forest / island world lives in the background and frame edges; the center
// water stays calm and blind: ambient shadows are atmosphere only and are
// NEVER labelled — no species text in the scene, ever.
//
// State contract (all optional, defaults keep old worlds working):
//   world.spotId 'sunset'|'misty'|'reef', world.phase, world.colePose,
//   world.vexPose, world.rodBend 0..1, world.lineTo {x,y}|null,
//   world.vexLineTo, world.fightFish {speciesId,mutation,shiny,x,y,leap},
//   world.ambientShadows [{x,y,scale,dir}], world.rain, world.rainbowCast,
//   world.timeOfDay (minutes), world.goldenHour. Legacy world.cast /
//   world.shadows / world.spotIndex / world.clockMin still drive the scene
//   when contract fields are absent.
//
// Draw order: sky -> mountains -> far shore world -> water plane -> moored
// boats -> framing shores/jetty -> Vex pier+Vex+rod -> fish shadows ->
// water tint -> (stage) aim/bobber/fight fish -> boat/Marlowe -> dock ->
// Cole -> rod+line -> particles -> rain -> HUD (elsewhere).
import { VIEW, SPOTS, phaseOf } from './config.js';
import {
  drawCole, drawMarlowe, drawVex, rodPose, vexRodPose, drawFishingRod,
  COLE_FEET, COLE_STAGE_HEIGHT, COLE_HEIGHT, VEX_FEET, VEX_STAGE_HEIGHT,
} from './characters.js';
import { drawFish, drawFishShadow, fishArtFor } from './fish-art.js';

export const HORIZON = 264;
const W = VIEW.width;
const H = VIEW.height;

/** Depth scale at water-plane y: far 0.55x, near 1.0x (long-lens feel). */
export function depthScale(y) {
  return 0.55 + 0.45 * Math.max(0, Math.min(1, (y - HORIZON) / (H - HORIZON)));
}
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function spotIdOf(world, spotIndex) {
  if (world && world.spotId) return world.spotId;
  const spot = SPOTS[spotIndex ?? (world && world.spotIndex) ?? 0];
  return spot ? spot.id : 'sunset';
}
function clockOf(world, clockMin) {
  if (world && typeof world.timeOfDay === 'number') return world.timeOfDay;
  if (typeof clockMin === 'number') return clockMin;
  if (world && typeof world.clockMin === 'number') return world.clockMin;
  return 1085;
}
function goldenOf(world, clockMin) {
  if (world && typeof world.goldenHour === 'boolean') return world.goldenHour;
  if (world && typeof world.golden === 'function') return world.golden();
  return (clockMin >= 360 && clockMin < 400) || (clockMin >= 1080 && clockMin < 1140);
}
const timeOf = (world) => (world && world.time) || 0;

// ---- palettes: same structure per spot, palette/props swap -----------------
const PAL = {
  sunset: {
    dawn: {
      sky: ['#2e3a6e', '#8a5a8e', '#e88ca0', '#ffd9a0'], sun: '#fff0c8',
      mFar: '#6a5a92', mNear: '#4a4478', shore: '#5c5468', shoreTop: '#746a72',
      sand: 'rgba(238,200,150,0.85)', water: ['#f0b48c', '#a87a96', '#54648e', '#2c4470'],
      glint: '255,214,150', tree: '#2e524e',
      walls: ['#c8a88e', '#bfa0b4', '#d0b294', '#c2a49a'], roofs: ['#8a4a42', '#6a4a6e', '#96543e'],
      dockWood: '#92663f', dockDark: '#5c3d28', lit: 0.9,
    },
    day: {
      sky: ['#3a8fd8', '#6ab4e8', '#a8dcf2', '#e2f4fb'], sun: '#fffbe8',
      mFar: '#7fa8c8', mNear: '#4d7a68', shore: '#5f7a62', shoreTop: '#7d9678',
      sand: 'rgba(240,220,170,0.9)', water: ['#a8d8e8', '#5aa8c4', '#2f7ea6', '#1c5a82'],
      glint: '255,255,255', tree: '#2f6a46',
      walls: ['#e8d8bc', '#dcc8c0', '#f0e2c4', '#e2d2b8'], roofs: ['#a8543e', '#7a5a7e', '#b06444'],
      dockWood: '#9a7046', dockDark: '#684a2e', lit: 0.25,
    },
    dusk: { // the approved proof palette, exact
      sky: ['#2b2054', '#7a346e', '#d65c60', '#f89c54'], sun: '#ffcd82',
      mFar: '#604676', mNear: '#463664', shore: '#4c4854', shoreTop: '#605c58',
      sand: 'rgba(226,178,128,0.8)', water: ['#e8805c', '#965f7a', '#4a548c', '#223468'],
      glint: '255,190,110', tree: '#2c4a48',
      walls: ['#c49680', '#ac8c96', '#ccaa82', '#b6948e'], roofs: ['#8c4842', '#684668', '#98543e'],
      dockWood: '#92663f', dockDark: '#583a26', lit: 1,
    },
  },
  misty: {
    dawn: {
      sky: ['#3a5a6e', '#6e8e9a', '#b8ccd0', '#e8e4cc'], sun: '#f4ecd0',
      mFar: '#5a7a82', mNear: '#3c5a5e', shore: '#42565a', shoreTop: '#566a64',
      sand: 'rgba(200,205,185,0.8)', water: ['#c4d4d2', '#7fa0a4', '#4a7284', '#2c4e66'],
      glint: '230,240,235', tree: '#24483e',
      walls: ['#8a6a4e', '#7d6046', '#947452', '#86664a'], roofs: ['#4a3a32', '#3c3436', '#54423a'],
      dockWood: '#7a5c3c', dockDark: '#4e3a26', lit: 0.95,
    },
    day: {
      sky: ['#5a94a8', '#8ab8c0', '#c2dcda', '#eef4ec'], sun: '#fffbe8',
      mFar: '#6e9aa0', mNear: '#46706a', shore: '#4e6e62', shoreTop: '#688472',
      sand: 'rgba(215,220,195,0.85)', water: ['#b8dcd6', '#6fa8a8', '#3f7e8c', '#26586e'],
      glint: '240,250,245', tree: '#2a5c44',
      walls: ['#9a7a56', '#8d6e4e', '#a4825e', '#967452'], roofs: ['#54423a', '#463c3e', '#5e4a40'],
      dockWood: '#86663f', dockDark: '#563e28', lit: 0.3,
    },
    dusk: {
      sky: ['#24384e', '#3f5a6e', '#7a8e94', '#d8b490'], sun: '#f2c890',
      mFar: '#3c5468', mNear: '#2c424e', shore: '#33454c', shoreTop: '#42565a',
      sand: 'rgba(190,185,160,0.75)', water: ['#a8a894', '#5f7e8a', '#38586e', '#1e3a52'],
      glint: '240,205,150', tree: '#1c3a34',
      walls: ['#7d6046', '#70563e', '#86664a', '#785a42'], roofs: ['#3c302c', '#322c30', '#46362e'],
      dockWood: '#6e5234', dockDark: '#463222', lit: 1,
    },
  },
  reef: {
    dawn: {
      sky: ['#3a5a8e', '#7a7ab0', '#e8a8a0', '#ffe0ae'], sun: '#fff0c8',
      mFar: '#6a7aa8', mNear: '#46707a', shore: '#c8b088', shoreTop: '#e0c69c',
      sand: 'rgba(248,228,180,0.95)', water: ['#a8e8de', '#4fc4b4', '#1e96a0', '#126a7e'],
      glint: '255,230,180', tree: '#2a7a4e',
      walls: ['#d8b088', '#cba87e', '#e2ba92', '#d2ac84'], roofs: ['#a8844e', '#96743e', '#b28c54'],
      dockWood: '#9a7046', dockDark: '#684a2e', lit: 0.7,
    },
    day: {
      sky: ['#2f96d8', '#5ec2ee', '#a8e8f4', '#eafbf4'], sun: '#fffbe8',
      mFar: '#6ab0c8', mNear: '#3f8a7a', shore: '#d8bc92', shoreTop: '#ecd2a4',
      sand: 'rgba(250,234,190,0.95)', water: ['#b8f2e4', '#4fd0be', '#18a2ac', '#0e7286'],
      glint: '255,255,255', tree: '#1e8a52',
      walls: ['#e6c096', '#dcb488', '#eecaa0', '#e0b98e'], roofs: ['#b28c54', '#a27c44', '#bc955c'],
      dockWood: '#a2784a', dockDark: '#6e4e30', lit: 0.2,
    },
    dusk: {
      sky: ['#32245e', '#7a3a7e', '#d66a72', '#f8a85e'], sun: '#ffcd82',
      mFar: '#54467e', mNear: '#3a4a6e', shore: '#9a8468', shoreTop: '#b49c78',
      sand: 'rgba(238,205,155,0.9)', water: ['#e8a878', '#7a8aae', '#2a7e96', '#144e6e'],
      glint: '255,195,120', tree: '#1f5c40',
      walls: ['#c4a078', '#b8946e', '#cca884', '#be9a72'], roofs: ['#8a6c3e', '#7a5e34', '#947446'],
      dockWood: '#8a6238', dockDark: '#563c24', lit: 0.95,
    },
  },
};

function scenePalette(spotId, clockMin) {
  const phase = phaseOf(clockMin);
  const pal = { ...(PAL[spotId] || PAL.sunset)[phase], phase, spotId };
  pal.skyTop = pal.sky[0]; pal.skyMid = pal.sky[1]; pal.skyLow = pal.sky[3];
  pal.waterFar = pal.water[0]; pal.waterMid = pal.water[2]; pal.waterNear = pal.water[3];
  return pal;
}
function poly(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath(); ctx.fill();
}
function contactShadow(ctx, x, y, w, alpha = 0.34) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, w / 2);
  g.addColorStop(0, `rgba(12,14,44,${alpha})`);
  g.addColorStop(1, 'rgba(12,14,44,0)');
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, 0.2); ctx.translate(-x, -y);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, w / 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- far-shore building blocks (proof geometry) -----------------------------
function house(ctx, pal, x, base, w, h, seed, style = 'village') {
  const wall = pal.walls[seed % pal.walls.length];
  const roof = pal.roofs[seed % pal.roofs.length];
  if (style === 'hut') { // reef: stilt hut, thatch roof
    ctx.fillStyle = 'rgba(90,64,42,0.9)';
    ctx.fillRect(x + 4, base - 6, 4, 12);
    ctx.fillRect(x + w - 8, base - 6, 4, 12);
    ctx.fillStyle = wall;
    ctx.fillRect(x, base - h, w, h - 4);
    poly(ctx, [[x - 7, base - h], [x + w + 7, base - h], [x + w * 0.5, base - h - w * 0.52]], roof);
    ctx.strokeStyle = 'rgba(90,64,30,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 7 + i * (w + 14) / 4, base - h - 1);
      ctx.lineTo(x + w * 0.5, base - h - w * 0.52 + 2);
      ctx.stroke();
    }
  } else if (style === 'cabin') { // misty: log cabin, steep roof
    ctx.fillStyle = wall;
    ctx.fillRect(x, base - h, w, h);
    ctx.strokeStyle = 'rgba(60,40,24,0.45)';
    ctx.lineWidth = 1.6;
    for (let ly = base - h + 6; ly < base - 3; ly += 7) {
      ctx.beginPath(); ctx.moveTo(x + 1, ly); ctx.lineTo(x + w - 1, ly); ctx.stroke();
    }
    poly(ctx, [[x - 5, base - h], [x + w + 5, base - h], [x + w * 0.5, base - h - w * 0.58]], roof);
  } else { // village house: hip roof, shaded side
    ctx.fillStyle = wall;
    ctx.fillRect(x, base - h, w, h);
    poly(ctx, [[x - 4, base - h], [x + w + 4, base - h],
      [x + w * 0.72, base - h - w * 0.42], [x + w * 0.28, base - h - w * 0.42]], roof);
    poly(ctx, [[x + w * 0.72, base - h - w * 0.42], [x + w + 4, base - h],
      [x + w, base], [x + w * 0.72, base]], 'rgba(0,0,0,0.14)');
    if (hash(seed * 3.1) < 0.6) {
      const cx = x + w * (0.15 + hash(seed * 7.7) * 0.55);
      ctx.fillStyle = '#58424a';
      ctx.fillRect(cx, base - h - w * 0.42 - 7, 5, w * 0.24);
      if (pal.phase !== 'day') { // chimney smoke wisp
        ctx.fillStyle = 'rgba(235,230,240,0.35)';
        ctx.beginPath();
        ctx.ellipse(cx + 6, base - h - w * 0.42 - 16, 7, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.fillStyle = 'rgba(58,42,46,0.95)';
  ctx.fillRect(x + w * 0.42, base - h * 0.42, w * 0.16, h * 0.42);
  for (let i = 0; i < 3; i += 1) {
    const wx = x + 5 + ((i * 17 + seed * 7) % Math.max(10, w - 16));
    const wy = base - h + 8 + ((i * 13 + seed * 5) % Math.max(10, h - 26));
    ctx.fillStyle = `rgba(255,198,96,${pal.lit})`;
    ctx.fillRect(wx, wy, 6, 8);
    if (pal.lit > 0.5) {
      ctx.fillStyle = 'rgba(255,186,96,0.16)';
      ctx.fillRect(wx + 1.5, base + 4, 3, 12 + ((seed + i) % 12));
    }
  }
}
function tree(ctx, pal, x, base, h) {
  ctx.fillStyle = '#46342e';
  ctx.fillRect(x - 2, base - h * 0.35, 4, h * 0.35);
  ctx.fillStyle = pal.tree;
  for (const [dx, dy, r] of [[0, -h * 0.72, h * 0.34], [-h * 0.2, -h * 0.52, h * 0.26],
    [h * 0.2, -h * 0.52, h * 0.26]]) {
    ctx.beginPath(); ctx.arc(x + dx, base + dy, r, 0, Math.PI * 2); ctx.fill();
  }
}
function pine(ctx, pal, x, base, h) {
  ctx.fillStyle = '#3c2c24';
  ctx.fillRect(x - 2, base - h * 0.22, 4, h * 0.22);
  for (let i = 0; i < 3; i += 1) {
    const wdt = h * (0.52 - i * 0.13);
    const yb = base - h * (0.18 + i * 0.26);
    poly(ctx, [[x - wdt / 2, yb], [x + wdt / 2, yb], [x, yb - h * 0.42]], pal.tree);
  }
}
function palm(ctx, pal, x, base, h, lean = 1) {
  ctx.strokeStyle = '#6b4a30';
  ctx.lineWidth = Math.max(3, h * 0.07);
  ctx.lineCap = 'round';
  const tx = x + lean * h * 0.34; const ty = base - h;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + lean * h * 0.08, base - h * 0.55, tx, ty);
  ctx.stroke();
  ctx.strokeStyle = pal.tree;
  ctx.lineWidth = Math.max(2.4, h * 0.05);
  for (let i = 0; i < 6; i += 1) {
    const a = -0.25 - i * 0.46;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(a) * h * 0.34, ty + Math.sin(a) * h * 0.34 - h * 0.1,
      tx + Math.cos(a) * h * 0.56, ty + Math.sin(a) * h * 0.56 + h * 0.16);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath(); ctx.arc(tx - 3, ty + 5, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(tx + 4, ty + 6, 3.4, 0, Math.PI * 2); ctx.fill();
}

// ---- sky, mountains, far-shore world ----------------------------------------
function sunPos(clockMin) {
  const p = clamp((clockMin - 360) / 780, 0, 1);
  return { x: 270 + p * 740, y: 202 - Math.sin(p * Math.PI) * 112, p };
}
function drawSky(ctx, world, pal, clockMin, golden) {
  const t = timeOf(world);
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  grad.addColorStop(0, pal.sky[0]);
  grad.addColorStop(0.45, pal.sky[1]);
  grad.addColorStop(0.78, pal.sky[2]);
  grad.addColorStop(1, pal.sky[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 30);
  const sun = sunPos(clockMin);
  const glowR = golden ? 240 : 170;
  const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, glowR);
  glow.addColorStop(0, `rgba(${pal.glint},${golden ? 0.55 : 0.4})`);
  glow.addColorStop(1, `rgba(${pal.glint},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - glowR, sun.y - glowR, glowR * 2, glowR * 2);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, pal.phase === 'day' ? 30 : 42, 0, Math.PI * 2); ctx.fill();
  // Soft cloud wisps drifting slowly.
  ctx.fillStyle = pal.phase === 'day' ? 'rgba(255,255,255,0.5)' : 'rgba(244,178,186,0.32)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((hash(i * 7 + 1) * 1400 + t * (3 + i * 2)) % 1560) - 140;
    const cy = 66 + i * 42;
    const cw = 150 - i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.4, cy + 6, cw * 0.55, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.42, cy + 5, cw * 0.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds over the bay.
  ctx.strokeStyle = 'rgba(40,34,70,0.75)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const bx = ((hash(i * 13 + 4) * 1300 + t * (9 + i * 3)) % 1420) - 70;
    const by = 92 + hash(i * 7) * 44 + Math.sin(t * 2 + i * 2) * 3;
    const bs = 7 + hash(i * 3) * 4;
    const flap = Math.sin(t * 7 + i * 1.8) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - bs, by + flap);
    ctx.quadraticCurveTo(bx - bs / 2, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + bs / 2, by - 4, bx + bs, by + flap);
    ctx.stroke();
  }
  // Two mountain layers, atmospheric perspective.
  poly(ctx, [[0, HORIZON], [0, 206], [150, 158], [300, 204], [470, 146], [640, 202],
    [820, 154], [990, 206], [1140, 166], [1280, 208], [1280, HORIZON]], pal.mFar);
  poly(ctx, [[0, HORIZON], [0, 232], [190, 196], [380, 230], [580, 192], [790, 228],
    [980, 200], [1280, 234], [1280, HORIZON]], pal.mNear);
  return sun;
}

function lighthouse(ctx, pal, t) {
  const lx = 150;
  const cols = ['#eee8de', '#ce403a', '#eee8de', '#ce403a'];
  cols.forEach((col, i) => {
    const yy = HORIZON - 14 - i * 15;
    ctx.fillStyle = col;
    ctx.fillRect(lx - 9 + i, yy - 15, 18 - i * 2, 15);
  });
  poly(ctx, [[lx - 8, HORIZON - 74], [lx + 8, HORIZON - 74], [lx, HORIZON - 90]], '#282246');
  ctx.fillStyle = '#ffd678';
  ctx.beginPath(); ctx.arc(lx, HORIZON - 68, 4.5, 0, Math.PI * 2); ctx.fill();
  if (pal.phase !== 'day') { // slow rotating beam
    const a = Math.sin(t * 0.35) * 0.5;
    const bx = lx + Math.cos(a) * 190;
    const by = HORIZON - 68 + Math.sin(a) * 46;
    const beam = ctx.createLinearGradient(lx, HORIZON - 68, bx, by);
    beam.addColorStop(0, 'rgba(255,220,140,0.28)');
    beam.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = beam;
    poly(ctx, [[lx, HORIZON - 72], [bx, by - 16], [bx, by + 16], [lx, HORIZON - 64]],
      'rgba(255,220,140,0.10)');
  }
}
function clockTower(ctx, pal, clockMin) {
  const tx = 688; const tb = 290;
  ctx.fillStyle = pal.walls[0];
  ctx.fillRect(tx, tb - 104, 34, 104);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(tx + 24, tb - 104, 10, 104);
  poly(ctx, [[tx - 5, tb - 104], [tx + 39, tb - 104], [tx + 17, tb - 142]], pal.roofs[1]);
  ctx.fillStyle = '#faeed2';
  ctx.beginPath(); ctx.arc(tx + 17, tb - 87, 9, 0, Math.PI * 2); ctx.fill();
  const hourA = ((clockMin / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2;
  const minA = (clockMin % 60) / 60 * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#3c3042';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tx + 17, tb - 87);
  ctx.lineTo(tx + 17 + Math.cos(hourA) * 5, tb - 87 + Math.sin(hourA) * 5);
  ctx.moveTo(tx + 17, tb - 87);
  ctx.lineTo(tx + 17 + Math.cos(minA) * 7.5, tb - 87 + Math.sin(minA) * 7.5);
  ctx.stroke();
  ctx.fillStyle = '#4a363a';
  ctx.fillRect(tx + 12, tb - 34, 10, 34);
  ctx.fillStyle = `rgba(255,198,96,${pal.lit})`;
  ctx.fillRect(tx + 13, tb - 62, 8, 12);
}
function windmill(ctx, pal, t) {
  const wx = 1216; const wb = 288;
  poly(ctx, [[wx - 15, wb], [wx + 15, wb], [wx + 9, wb - 76], [wx - 9, wb - 76]], pal.walls[2]);
  poly(ctx, [[wx - 12, wb - 76], [wx + 12, wb - 76], [wx, wb - 94]], pal.roofs[0]);
  ctx.strokeStyle = '#ece0cc';
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const a = t * 0.22 + i * Math.PI / 2 + 0.44;
    const ex = wx + 40 * Math.cos(a); const ey = wb - 82 + 40 * Math.sin(a);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(wx, wb - 82); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + 12 * Math.cos(a + 1.2), ey + 12 * Math.sin(a + 1.2));
    ctx.stroke();
  }
  ctx.fillStyle = '#5a423c';
  ctx.beginPath(); ctx.arc(wx, wb - 82, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(wx - 5, wb - 26, 10, 26);
}

/** Far shore landmass + the spot's world: village / pine cabins / island huts. */
function drawFarShore(ctx, world, pal, clockMin) {
  const t = timeOf(world);
  const shoreTop = [[0, 252], [160, 242], [340, 250], [540, 240], [740, 248],
    [940, 242], [1120, 250], [1280, 244]];
  const shoreBot = [[1280, 292], [1100, 300], [900, 290], [700, 298],
    [500, 290], [300, 300], [120, 292], [0, 298]];
  poly(ctx, [...shoreTop, ...shoreBot], pal.shore);
  poly(ctx, [...shoreTop, ...shoreTop.slice().reverse().map(([x, y]) => [x, y + 14])], pal.shoreTop);
  ctx.strokeStyle = pal.sand;
  ctx.lineWidth = 4;
  ctx.beginPath();
  shoreBot.slice().reverse().forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();

  if (pal.spotId === 'misty') {
    // Pine forest wall behind a row of log cabins.
    for (let i = 0; i < 26; i += 1) {
      const x = 14 + i * 50 + hash(i * 3.7) * 22;
      pine(ctx, pal, x, 264, 62 + hash(i * 9.1) * 44);
    }
    const cabins = [[70, 66, 46], [300, 74, 52], [540, 68, 48], [790, 76, 54], [1030, 70, 50]];
    cabins.forEach(([x, w, h], i) => house(ctx, pal, x, 292, w, h, 60 + i, 'cabin'));
    for (const [x, h] of [[200, 74], [450, 84], [700, 78], [950, 86], [1180, 80]]) {
      pine(ctx, pal, x, 296, h);
    }
  } else if (pal.spotId === 'reef') {
    // Island huts among palms, no mountains-town landmarks.
    const back = [[60, 52, 36], [260, 58, 40], [470, 54, 38], [700, 60, 42], [930, 56, 39], [1130, 58, 40]];
    back.forEach(([x, w, h], i) => house(ctx, pal, x, 264, w, h, 80 + i, 'hut'));
    const front = [[150, 70, 48], [400, 76, 52], [650, 72, 50], [900, 78, 54], [1120, 72, 50]];
    front.forEach(([x, w, h], i) => house(ctx, pal, x, 292, w, h, 90 + i, 'hut'));
    for (const [x, h, lean] of [[40, 86, 1], [300, 96, -1], [560, 90, 1], [820, 98, -1], [1050, 92, 1], [1240, 88, -1]]) {
      palm(ctx, pal, x, 294, h, lean);
    }
  } else {
    // Sunset Bay village: 16 houses, clock tower, windmill, lighthouse.
    const back = [[36, 46, 34], [120, 40, 30], [238, 52, 38], [330, 42, 32], [452, 54, 40],
      [566, 44, 33], [800, 50, 37], [902, 42, 31], [1046, 52, 38], [1160, 44, 33]];
    back.forEach(([x, w, h], i) => house(ctx, pal, x, 262, w, h, 10 + i));
    for (const [x, h] of [[96, 44], [308, 50], [528, 46], [762, 48], [986, 44], [1214, 50]]) {
      tree(ctx, pal, x, 266, h);
    }
    const front = [[18, 62, 48], [196, 70, 54], [392, 64, 50], [612, 72, 56], [838, 66, 52], [1086, 70, 54]];
    front.forEach(([x, w, h], i) => house(ctx, pal, x, 290, w, h, 40 + i));
    for (const [x, h] of [[104, 56], [290, 62], [486, 58], [716, 60], [936, 56], [1184, 62]]) {
      tree(ctx, pal, x, 294, h);
    }
    clockTower(ctx, pal, clockMin);
    windmill(ctx, pal, t);
    lighthouse(ctx, pal, t);
  }
  // Waterfront path + lamps (all spots: the shore is inhabited).
  ctx.strokeStyle = 'rgba(120,108,104,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 286); ctx.lineTo(1280, 282); ctx.stroke();
  for (const lx of [150, 352, 556, 786, 1002]) {
    ctx.strokeStyle = '#3e3238';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 292); ctx.lineTo(lx, 268); ctx.stroke();
    ctx.fillStyle = `rgba(255,206,110,${0.35 + pal.lit * 0.65})`;
    ctx.beginPath(); ctx.arc(lx, 264, 4.5, 0, Math.PI * 2); ctx.fill();
    if (pal.lit > 0.5) {
      ctx.fillStyle = 'rgba(255,190,100,0.2)';
      ctx.fillRect(lx - 1.5, 296, 3, 16);
    }
  }
}

// ---- water plane --------------------------------------------------------------
function drawWater(ctx, world, pal, sun, golden) {
  const t = timeOf(world);
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.water[0]);
  grad.addColorStop(0.18, pal.water[1]);
  grad.addColorStop(0.45, pal.water[2]);
  grad.addColorStop(1, pal.water[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // Sun glitter column under the sun, stronger at golden hour.
  ctx.lineCap = 'round';
  const glitterN = golden ? 130 : 80;
  for (let i = 0; i < glitterN; i += 1) {
    const y = HORIZON + 8 + hash(i * 3.7) * 350;
    const spread = 26 + (y - HORIZON) * 0.17;
    const tw = hash(i * 9.1 + Math.floor(t * 2.2));
    const x = sun.x + (hash(i * 5.3) - 0.5) * spread * 2;
    const ln = (6 + 26 * depthScale(y)) * (0.5 + tw * 0.8);
    ctx.strokeStyle = `rgba(${pal.glint},${0.14 + tw * (golden ? 0.5 : 0.32)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - ln / 2, y); ctx.lineTo(x + ln / 2, y); ctx.stroke();
  }
  // Ripple dashes: length/spacing scale with depth, calm center.
  for (let i = 0; i < 150; i += 1) {
    const y = HORIZON + 10 + hash(i * 7.3) * (H - HORIZON - 18);
    const x = (hash(i * 11.7) * 1360 + t * (2 + hash(i) * 5)) % 1360 - 40;
    const ln = 34 * depthScale(y) * (0.5 + hash(i * 4.1) * 0.7);
    const centerCalm = 1 - 0.45 * Math.exp(-(((x - 700) / 330) ** 2 + ((y - 540) / 190) ** 2));
    const a = (0.08 + 0.2 * depthScale(y)) * centerCalm;
    ctx.strokeStyle = `rgba(210,228,250,${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - ln / 2, y); ctx.lineTo(x + ln / 2, y); ctx.stroke();
  }
  if (pal.spotId === 'reef') { // coral heads under the shallows
    const corals = ['rgba(255,122,89,0.4)', 'rgba(239,71,111,0.36)', 'rgba(255,183,3,0.36)'];
    for (let i = 0; i < 7; i += 1) {
      const cx = 540 + hash(i * 17.3) * 660;
      const cy = 520 + hash(i * 23.9) * 230;
      ctx.fillStyle = corals[i % corals.length];
      for (let b = 0; b < 4; b += 1) {
        ctx.beginPath();
        ctx.ellipse(cx + (b - 1.5) * 17, cy - (b % 2) * 9, 11, 15, (b - 1.5) * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (pal.spotId === 'misty') { // lily pads
    for (let i = 0; i < 6; i += 1) {
      const lx = 560 + hash(i * 19.7) * 620;
      const ly = 540 + hash(i * 29.3) * 200;
      const r = 13 + hash(i * 3.1) * 14;
      ctx.fillStyle = 'rgba(46,110,66,0.55)';
      ctx.beginPath(); ctx.ellipse(lx, ly, r, r * 0.4, 0, 0.3, Math.PI * 2 - 0.3); ctx.fill();
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(244,180,200,0.9)';
        ctx.beginPath(); ctx.arc(lx + r * 0.3, ly - 3, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function mooredBoat(ctx, cx, cy, sc, sail, hull = '#78523c') {
  contactShadow(ctx, cx, cy + 16 * sc, 92 * sc, 0.22);
  poly(ctx, [[cx - 34 * sc, cy], [cx + 38 * sc, cy],
    [cx + 26 * sc, cy + 13 * sc], [cx - 22 * sc, cy + 13 * sc]], hull);
  ctx.strokeStyle = '#c49668';
  ctx.lineWidth = Math.max(2, 3 * sc);
  ctx.beginPath(); ctx.moveTo(cx - 34 * sc, cy); ctx.lineTo(cx + 38 * sc, cy); ctx.stroke();
  if (sail) {
    ctx.strokeStyle = '#54403a';
    ctx.lineWidth = Math.max(2, 3 * sc);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 52 * sc); ctx.stroke();
    poly(ctx, [[cx + 3 * sc, cy - 50 * sc], [cx + 3 * sc, cy - 6 * sc],
      [cx + 26 * sc, cy - 6 * sc]], 'rgba(238,226,206,0.94)');
  }
  ctx.strokeStyle = 'rgba(205,226,250,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx, cy + 17 * sc, 42 * sc, 5 * sc, 0, 0, Math.PI * 2); ctx.stroke();
}

function lanternPost(ctx, pal, x, base, h) {
  if (pal.lit > 0.4) {
    const g = ctx.createRadialGradient(x, base - h, 4, x, base - h, 52);
    g.addColorStop(0, 'rgba(255,190,100,0.4)');
    g.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 54, base - h - 54, 108, 108);
  }
  ctx.fillStyle = '#40302c';
  ctx.fillRect(x - 3, base - h, 6, h);
  ctx.fillRect(x - 9, base - h - 16, 18, 20);
  ctx.fillStyle = `rgba(255,204,110,${0.4 + pal.lit * 0.6})`;
  ctx.fillRect(x - 6, base - h - 13, 12, 14);
  poly(ctx, [[x - 11, base - h - 16], [x + 11, base - h - 16], [x, base - h - 26]], '#342a30');
}

/** Framing shores at the frame edges + right jetty with crates/barrels. */
function drawFramingShores(ctx, world, pal) {
  const rock = pal.spotId === 'reef' ? '#c9b18c' : '#545058';
  const rockTop = pal.spotId === 'reef' ? '#e2cda2' : '#68645e';
  // Left spit.
  poly(ctx, [[0, 352], [150, 380], [196, 442], [120, 500], [0, 512]], rock);
  poly(ctx, [[0, 352], [150, 380], [196, 442], [150, 446], [60, 402], [0, 392]], rockTop);
  ctx.strokeStyle = pal.sand;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(196, 442); ctx.lineTo(120, 500); ctx.lineTo(0, 512); ctx.stroke();
  // Right shore behind Vex's pier.
  poly(ctx, [[1280, 372], [1172, 404], [1148, 478], [1210, 548], [1280, 560]], rock);
  poly(ctx, [[1280, 372], [1172, 404], [1148, 478], [1196, 470], [1240, 420], [1280, 414]], rockTop);
  ctx.beginPath(); ctx.moveTo(1148, 478); ctx.lineTo(1210, 548); ctx.lineTo(1280, 560); ctx.stroke();
  if (pal.spotId === 'misty') {
    pine(ctx, pal, 52, 410, 92); pine(ctx, pal, 116, 432, 74);
    pine(ctx, pal, 1238, 456, 96); pine(ctx, pal, 1194, 494, 72);
  } else if (pal.spotId === 'reef') {
    palm(ctx, pal, 48, 412, 92, 1); palm(ctx, pal, 118, 438, 74, -1);
    palm(ctx, pal, 1242, 462, 96, -1); palm(ctx, pal, 1198, 498, 70, 1);
  } else {
    tree(ctx, pal, 52, 402, 74); tree(ctx, pal, 112, 424, 60);
    tree(ctx, pal, 1236, 448, 78); tree(ctx, pal, 1196, 486, 58);
  }
  for (const [rx, ry, rr] of [[168, 458, 20], [128, 492, 15], [36, 492, 17]]) {
    ctx.fillStyle = rockTop;
    ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Right jetty + crates + barrels + lantern.
  poly(ctx, [[1152, 512], [1280, 492], [1280, 522], [1168, 544]], '#74523a');
  ctx.strokeStyle = '#563c2a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(1176 + i * 28, 540 - i * 5);
    ctx.lineTo(1184 + i * 28, 512 - i * 5);
    ctx.stroke();
  }
  contactShadow(ctx, 1232, 518, 90, 0.25);
  for (const [cx, cy, cs] of [[1218, 486, 26], [1248, 478, 22], [1232, 462, 20]]) {
    ctx.fillStyle = '#966c46';
    ctx.fillRect(cx, cy, cs, cs);
    ctx.strokeStyle = '#60422a';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cs, cs);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + cs, cy + cs); ctx.stroke();
  }
  for (const [bx, by] of [[1196, 492], [1268, 500]]) {
    ctx.fillStyle = '#8c603e';
    ctx.fillRect(bx - 11, by, 22, 24);
    ctx.fillStyle = '#a8764c';
    ctx.beginPath(); ctx.ellipse(bx, by, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#70502f';
    ctx.beginPath(); ctx.ellipse(bx, by + 24, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#503824';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx - 11, by + 8); ctx.lineTo(bx + 11, by + 8); ctx.stroke();
  }
  lanternPost(ctx, pal, 1180, 516, 62);
  // Buoys + mooring posts at the edges of the play water.
  for (const [bx, by, bs] of [[640, 398, 7], [1196, 636, 10], [96, 586, 9]]) {
    poly(ctx, [[bx - bs, by], [bx + bs, by], [bx, by - bs * 1.7]], '#d65442');
    ctx.strokeStyle = 'rgba(210,228,250,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(bx, by + 1, bs * 2.2, 4, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const [px, py] of [[206, 402], [1168, 520]]) {
    ctx.fillStyle = '#52402e';
    ctx.fillRect(px - 5, py - 34, 10, 50);
    ctx.fillStyle = '#7e5c3e';
    ctx.beginPath(); ctx.ellipse(px, py - 34, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(200,220,245,0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(px, py + 17, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

// ---- Vex on the far pier, actively fishing ----------------------------------
function drawBobber(ctx, x, y, s = 1, rainbow = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 6, 15, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f4f1ea';
  ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill();
  if (rainbow) {
    const cols = ['#ff5a4e', '#ff9a3d', '#ffd23a', '#58c94e', '#3aa8e8'];
    cols.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, Math.PI + i * Math.PI / 5, Math.PI + (i + 1) * Math.PI / 5);
      ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    });
  } else {
    ctx.fillStyle = '#e84a3a';
    ctx.beginPath(); ctx.arc(0, 0, 8.5, Math.PI, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,30,30,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#2c3542';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -15); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(0, -17, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawVexPier(ctx, world, pal) {
  const phase = world && world.phase;
  if (phase && phase !== 'play' && phase !== 'catch' && phase !== 'shop') return;
  const t = timeOf(world);
  contactShadow(ctx, 1030, 434, 215, 0.3);
  for (const px of [955, 1105]) {
    ctx.fillStyle = '#4a3428';
    ctx.fillRect(px - 5, 408, 10, 44);
    ctx.strokeStyle = 'rgba(200,220,245,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(px, 451, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
  }
  poly(ctx, [[952, 402], [1110, 402], [1136, 430], [928, 430]], pal.dockWood);
  poly(ctx, [[928, 430], [1136, 430], [1136, 442], [928, 442]], pal.dockDark);
  ctx.strokeStyle = 'rgba(70,46,28,0.6)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i += 1) {
    const x = 940 + i * 36;
    ctx.beginPath(); ctx.moveTo(x, 404); ctx.lineTo(x - 8, 430); ctx.stroke();
  }
  const mood = (world && world.vexPose) || 'fishing';
  const fishing = !['win', 'lose'].includes(mood);
  drawVex(ctx, VEX_FEET.x, VEX_FEET.y, VEX_STAGE_HEIGHT / 430, fishing ? 'fishing' : mood);
  if (!fishing) return;
  // His bobber: contract vexLineTo, else his marked shadow, else proof spot.
  const marked = world && Array.isArray(world.shadows)
    ? world.shadows.find((sh) => sh.vexMark > 0) : null;
  const bob = (world && world.vexLineTo)
    || (marked ? { x: marked.x, y: marked.y } : null)
    || { x: 860, y: 462 + Math.sin(t * 1.8) * 2.5 };
  const pose = vexRodPose(world);
  drawFishingRod(ctx, pose, { bobber: bob, scale: 0.62, time: t });
  drawBobber(ctx, bob.x, bob.y, 0.8);
  // Ripple rings at his bobber.
  for (let i = 0; i < 2; i += 1) {
    const rp = (t * 0.5 + i / 2) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.4 - rp * 0.34})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bob.x, bob.y + 5, 14 + rp * 40, 4.5 + rp * 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---- fish shadows: gliding, depth-scaled, never labelled ---------------------
function ambientDefault(t) {
  const lanes = [
    { y: 468, len: 118, dir: 1, speed: 17, off: 0.13 },
    { y: 552, len: 152, dir: -1, speed: 13, off: 0.57 },
    { y: 636, len: 104, dir: 1, speed: 21, off: 0.82 },
    { y: 706, len: 172, dir: -1, speed: 11, off: 0.34 },
  ];
  return lanes.map((l) => {
    const span = 1560;
    let x = (l.off * span + t * l.speed * l.dir) % span;
    if (x < 0) x += span;
    return {
      x: x - 140, y: l.y + Math.sin(t * 0.7 + l.off * 9) * 7,
      scale: l.len / 130, dir: l.dir, length: l.len, ambient: true,
    };
  });
}

function drawShadows(ctx, world, pal) {
  const t = timeOf(world);
  const phase = world && world.phase;
  const show = !phase || ['play', 'catch', 'shop', 'title'].includes(phase);
  if (!show) return;
  const detail = goldenOf(world, clockOf(world)) ? 2
    : (world && world.gear ? world.gear.sonar || 0 : 0);
  // Ambient unlabeled shadows first (fainter, behind the real ones).
  const ambient = (world && world.ambientShadows) || ambientDefault(t);
  const realShadows = (world && world.shadows) || [];
  for (const a of ambient) {
    if (!a || typeof a.x !== 'number') continue;
    // Mechanics maps ambientShadows from the real shadows: never double-draw.
    if (realShadows.some((sh) => Math.abs(sh.x - a.x) < 3 && Math.abs(sh.y - a.y) < 3)) continue;
    const len = (a.length || 130 * (a.scale || 1)) * depthScale(a.y) / 0.82;
    drawFishShadow(ctx, a.x, a.y, len, a.dir || 1, t * 2.4 + a.x * 0.01, {
      species: a.speciesId || a.species || null,
      mutation: a.mutation, shiny: a.shiny, detail: 0, alpha: 0.3,
      angle: (a.dir || 1) * 0.05,
    });
  }
  const shadows = (world && world.shadows) || [];
  const fighting = world && world.cast
    && ['fight', 'lift'].includes(world.cast.state);
  for (const s of shadows) {
    const persp = depthScale(s.y) / 0.82;
    const cap = 150;
    const len = Math.min((s.length || 90) * persp, cap * persp);
    const dx = clamp(s.x, 470 + len * 0.3, 1256 - len * 0.3);
    const dy = clamp(s.y, 368 + len * 0.12, 726 - len * 0.12);
    s._draw = { x: dx, y: dy, len };
    const fish = s.fish || {};
    drawFishShadow(ctx, dx, dy, len, s.dir || 1, s.wobble ?? t * 2.6, {
      species: s.species || fish.species || null, detail,
      mutation: s.mutation || fish.mutation, shiny: s.shiny || fish.shiny,
      alpha: fighting ? 0.3 : 0.42,
    });
    // Interest: a thin arc filling over the fish. No text, ever.
    if (s.interest > 0.03 && ['follow', 'hooked'].includes(s.state)) {
      ctx.strokeStyle = s.interest >= 0.99 ? '#ffd23a' : 'rgba(120,230,140,0.9)';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(dx, dy, len * 0.54, len * 0.17, 0,
        -Math.PI / 2, -Math.PI / 2 + s.interest * Math.PI * 2);
      ctx.stroke();
    }
    // Vex's mark: one small purple diamond + closing ring. Still no label.
    if (s.vexMark > 0) {
      const my = dy - len * 0.24 - 16 + Math.sin(t * 4) * 2;
      ctx.fillStyle = '#c77dff';
      ctx.beginPath();
      ctx.moveTo(dx, my - 9); ctx.lineTo(dx + 7.5, my); ctx.lineTo(dx, my + 9); ctx.lineTo(dx - 7.5, my);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(199,125,255,0.8)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(dx, dy, len * 0.54, len * 0.18, 0,
        -Math.PI / 2, -Math.PI / 2 + clamp(s.vexMark / 6, 0, 1) * Math.PI * 2);
      ctx.stroke();
    }
  }
  // Translucent water tint over the shadows: they sit UNDER the surface.
  const tint = ctx.createLinearGradient(0, HORIZON, 0, H);
  tint.addColorStop(0, 'rgba(120,180,210,0.08)');
  tint.addColorStop(1, 'rgba(16,52,78,0.16)');
  ctx.fillStyle = tint;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
}

/** Sky, far-shore world, water plane, framing, Vex pier, cruising shadows. */
export function drawBackdrop(ctx, world, spotIndex, clockMin) {
  const spotId = spotIdOf(world, spotIndex);
  const clock = clockOf(world, clockMin);
  const pal = scenePalette(spotId, clock);
  const golden = goldenOf(world, clock);
  const t = timeOf(world);
  const sun = drawSky(ctx, world, pal, clock, golden);
  drawWater(ctx, world, pal, sun, golden);
  drawFarShore(ctx, world, pal, clock);
  // Moored boats: sailboats on the bay/reef, plain rowboats on the lake.
  const sail = spotId !== 'misty';
  mooredBoat(ctx, 318, 316 + Math.sin(t * 1.1) * 1.6, 0.8, sail);
  mooredBoat(ctx, 918, 310 + Math.sin(t * 0.9 + 2) * 1.6, 0.7, sail, '#60586e');
  drawFramingShores(ctx, world, pal);
  mooredBoat(ctx, 238, 512 + Math.sin(t * 1.2 + 1) * 2, 1.1, sail);
  if (spotId === 'misty') {
    // Reed beds: the snag structure (mechanics positions when available).
    const spot = SPOTS.find((sp) => sp.id === 'misty');
    const reeds = (spot && spot.reeds) || [];
    for (const r of reeds) {
      ctx.fillStyle = 'rgba(34,84,52,0.3)';
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(46,110,66,0.85)';
      ctx.lineCap = 'round';
      for (let i = 0; i < 9; i += 1) {
        const rx = r.x + (hash(r.x + i * 7) - 0.5) * r.rx * 1.6;
        const ry = r.y + (hash(r.y + i * 11) - 0.5) * r.ry * 1.4;
        const rh = 24 + hash(i * 3 + r.x) * 24;
        const bend = Math.sin(t * 1.4 + i + r.x) * 3.4;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rx, ry + 7);
        ctx.quadraticCurveTo(rx + bend, ry - rh * 0.6, rx + bend * 1.7, ry - rh);
        ctx.stroke();
      }
    }
    // Fog bands drifting low over the water.
    for (let i = 0; i < 3; i += 1) {
      const fy = 356 + i * 118;
      const fx = ((hash(i * 41) * 1200 + t * (5 + i * 3)) % 1560) - 140;
      ctx.save();
      ctx.translate(fx, fy); ctx.scale(1, 0.16); ctx.translate(-fx, -fy);
      const fog = ctx.createRadialGradient(fx, fy, 10, fx, fy, 360);
      fog.addColorStop(0, 'rgba(238,244,248,0.3)');
      fog.addColorStop(1, 'rgba(238,244,248,0)');
      ctx.fillStyle = fog;
      ctx.fillRect(fx - 370, fy - 370, 740, 740);
      ctx.restore();
    }
  }
  // Wind (Sunset) / current (Reef) streaks: the lure moves.
  const spot = SPOTS.find((sp) => sp.id === spotId);
  if (spot && (spot.wind || spot.current)) {
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const wy = 470 + i * 84;
      if (spot.wind) {
        const wx = ((hash(i * 13) * 760 + t * 74) % 860) + 420;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 38, wy - 3); ctx.stroke();
      } else {
        const cx = 1240 - ((hash(i * 17) * 700 + t * 40) % 760);
        ctx.beginPath();
        ctx.moveTo(cx, wy);
        ctx.quadraticCurveTo(cx - 22, wy + 7, cx - 44, wy + 12);
        ctx.stroke();
      }
    }
  }
  // Bubble ring: cast into it and the fish are already feeding.
  if (world && world.bubble && world.phase === 'play') {
    const b = world.bubble;
    for (let i = 0; i < 2; i += 1) {
      const p = ((t * 0.7 + i / 2) % 1);
      ctx.strokeStyle = `rgba(255,255,255,${0.65 - p * 0.5})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 12 + p * 40, 4 + p * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  drawVexPier(ctx, world, pal);
  drawShadows(ctx, world, pal);
  if (golden) { // warm golden-hour wash over the whole world
    const wash = ctx.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, 'rgba(255,170,80,0.10)');
    wash.addColorStop(1, 'rgba(255,140,60,0.05)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, H);
  }
  return pal;
}

// ---- foreground dock corner (proof boards) -----------------------------------
export function drawDock(ctx, world, pal) {
  const p = pal || scenePalette(spotIdOf(world), clockOf(world));
  const dockTop = [[0, 578], [318, 648], [452, 800], [0, 800]];
  const VP = { x: 640, y: HORIZON };
  // Water-side edge face (thickness) first.
  poly(ctx, [[318, 648], [452, 800], [482, 800], [348, 662]], p.dockDark);
  ctx.strokeStyle = 'rgba(52,34,22,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(348, 662); ctx.lineTo(482, 800); ctx.stroke();
  // Deck boards running away from camera toward the vanishing area.
  ctx.save();
  ctx.beginPath();
  dockTop.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = p.dockWood;
  ctx.fillRect(0, 540, 560, 260);
  const bounds = [-560, -360, -170, -70, 55, 180, 305, 430, 555];
  const tones = ['#92663f', '#986c44', '#8e623d', '#966942', '#8c603c', '#9a6e46', '#90643f', '#976b43'];
  const boardEdge = (fx, y) => fx + (VP.x - fx) * ((800 - y) / (800 - VP.y));
  for (let i = 0; i < bounds.length - 1; i += 1) {
    const x0 = bounds[i]; const x1 = bounds[i + 1];
    poly(ctx, [[boardEdge(x0, 540), 540], [boardEdge(x1, 540), 540], [x1, 800], [x0, 800]],
      tones[i % tones.length]);
    const gx = x0 + (x1 - x0) * (0.35 + 0.13 * i);
    ctx.strokeStyle = 'rgba(112,76,48,0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(boardEdge(gx, 560), 560); ctx.lineTo(gx, 800); ctx.stroke();
    const jy = 640 + ((i * 53) % 130);
    ctx.strokeStyle = 'rgba(96,64,40,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(boardEdge(x0, jy), jy); ctx.lineTo(boardEdge(x1, jy), jy); ctx.stroke();
  }
  for (const fx of bounds.slice(1, -1)) {
    ctx.strokeStyle = 'rgba(70,46,28,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(boardEdge(fx, 540), 540); ctx.lineTo(fx, 800); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,175,120,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(boardEdge(fx, 540) + 3, 540); ctx.lineTo(fx + 3, 800); ctx.stroke();
  }
  const shade = ctx.createLinearGradient(0, 560, 0, 800);
  shade.addColorStop(0, 'rgba(255,190,130,0.12)');
  shade.addColorStop(1, 'rgba(60,36,30,0.14)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 540, 560, 260);
  ctx.restore();
  ctx.strokeStyle = '#ce9e68';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(318, 648); ctx.lineTo(452, 800); ctx.stroke();
  ctx.strokeStyle = 'rgba(196,148,96,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 578); ctx.lineTo(318, 648); ctx.stroke();
  for (const [px, py] of [[336, 660], [458, 788]]) {
    ctx.fillStyle = '#4c3426';
    ctx.fillRect(px - 7, py, 14, 40);
    ctx.fillStyle = '#78563a';
    ctx.beginPath(); ctx.ellipse(px, py, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(200,220,245,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(px, py + 40, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
  }
  lanternPost(ctx, p, 66, 664, 86);
  // Reeds at the dock base corner (foreground framing, off the play water).
  const t = timeOf(world);
  for (let i = 0; i < 7; i += 1) {
    const rx = 438 + i * 7;
    const sway = ((i % 3) - 1) * 7 + Math.sin(t * 1.3 + i) * 2;
    const top = 800 - 52 - ((i * 13) % 34);
    ctx.strokeStyle = '#34604e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(rx, 800); ctx.lineTo(rx + sway, top); ctx.stroke();
    ctx.fillStyle = '#785c3c';
    ctx.beginPath(); ctx.ellipse(rx + sway, top - 8, 4, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- Marlowe IN his boat, mid-distance (proof hull geometry) -----------------
export function drawBoat(ctx, world, pal) {
  const t = timeOf(world);
  const bob = Math.sin(t * 1.1) * 2.2;
  const BCX = 468; const BWL = 398 + bob; const BK = 0.6;
  const B = (x, y) => [BCX + (x - 905) * BK, BWL + (y - 704) * BK];
  const BP = (pts) => pts.map(([x, y]) => B(x, y));
  const bez = (p0, p1, p2, n = 24) => {
    const pts = [];
    for (let i = 0; i <= n; i += 1) {
      const u = i / n; const v = 1 - u;
      pts.push([v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0],
        v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]]);
    }
    return pts;
  };
  const line = (pts, stroke, width) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };
  contactShadow(ctx, BCX, BWL + 2, 340 * BK, 0.36);
  const backRim = BP(bez([748, 624], [905, 600], [1078, 618]));
  const frontRim = BP(bez([748, 624], [905, 664], [1078, 618]));
  // Interior opening + inner back wall + benches BEHIND him.
  poly(ctx, [...backRim, ...frontRim.slice().reverse()], '#42301e');
  poly(ctx, [...backRim, ...BP(bez([1078, 618], [905, 618], [748, 624]))], '#5c3e28');
  line(backRim, '#9e6c44', 4);
  for (const [bx0, bx1] of [[766, 840], [966, 1042]]) {
    poly(ctx, BP([[bx0, 628], [bx1, 622], [bx1 + 3, 636], [bx0 + 3, 642]]), '#ac7a4e');
    poly(ctx, BP([[bx0 + 3, 642], [bx1 + 3, 636], [bx1 + 3, 646], [bx0 + 3, 652]]), '#704a2e');
  }
  const [rcx, rcy] = B(798, 630);
  ctx.strokeStyle = '#ceb284';
  ctx.lineWidth = 2;
  for (const rr of [13, 9, 5]) {
    ctx.beginPath();
    ctx.ellipse(rcx, rcy, rr * BK, rr * BK * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Marlowe seated, waist at the gunwale; hull front occludes his legs.
  const [feetX, feetY] = B(902, 708);
  const clipY = B(0, 662)[1];
  ctx.save();
  ctx.beginPath();
  ctx.rect(BCX - 190, BWL - 190, 380, clipY - (BWL - 190));
  ctx.clip();
  drawMarlowe(ctx, world, feetX, feetY - 18, (238 * BK) / 288, { clipBottomY: clipY });
  ctx.restore();
  // Hull front panel over his hips/legs.
  const hull = [...frontRim, ...BP(bez([1078, 618], [1072, 668], [1006, 702])),
    ...BP(bez([1006, 702], [905, 714], [806, 704])),
    ...BP(bez([806, 704], [758, 672], [748, 624]))];
  poly(ctx, hull, '#855636');
  for (const [dy, a] of [[16, 0.5], [32, 0.42], [47, 0.34]]) {
    const seam = BP(bez([762, 630], [905, 668], [1064, 626])
      .map(([x, y]) => [x + (905 - x) * dy * 0.0016, y + dy]));
    line(seam, `rgba(96,60,36,${a})`, 2);
  }
  poly(ctx, BP([[748, 624], [786, 634], [792, 700], [806, 704], [758, 672]]),
    'rgba(104,66,40,0.65)');
  line(BP(bez([1046, 626], [1066, 664], [1012, 698])), 'rgba(196,142,90,0.7)', 3);
  line(frontRim, '#b68050', 5);
  line(frontRim.map(([x, y]) => [x, y - 2]), '#deac70', 2);
  ctx.strokeStyle = 'rgba(205,226,250,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(BCX, BWL + 4, 180 * BK, 15 * BK, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// ---- splash + surfacing fight fish --------------------------------------------
function splash(ctx, x, y, t, power, seed) {
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(x, y + 3, 38 * power, 8.5 * power, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(x, y + 5, 58 * power, 12 * power, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (let i = 0; i < 14; i += 1) {
    const a = hash(seed + i * 3.3) * Math.PI;
    const life = (t * 1.6 + hash(seed + i * 7.9)) % 1;
    const vx = Math.cos(a) * (30 + hash(seed + i) * 74) * power;
    const vy = -(70 + hash(seed + i * 1.7) * 130) * power;
    const px = x + vx * life * 0.6;
    const py = y + vy * life * 0.6 + 300 * life * life * 0.6;
    ctx.globalAlpha = 1 - life * 0.7;
    ctx.beginPath();
    ctx.ellipse(px, py, 2.2 + hash(seed + i * 2.2) * 2.6, 3.4 + hash(seed + i * 4.1) * 4,
      vx * 0.004, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Fight fish clipped at its local waterline: bright above, dim below. */
function drawSurfacingFish(ctx, world, fp, len, angle, fishOpts) {
  const t = timeOf(world);
  const waterY = fp.y + 16;
  const fishY = waterY - len * 0.09;
  ctx.save();
  ctx.beginPath(); ctx.rect(fp.x - len, waterY, len * 2, len); ctx.clip();
  ctx.globalAlpha = 0.38;
  drawFish(ctx, fishOpts.species, fp.x, fishY, len,
    { angle, flip: true, thrash: t * 2.4, mutation: fishOpts.mutation, shiny: fishOpts.shiny });
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.rect(fp.x - len, fishY - len, len * 2, waterY - (fishY - len)); ctx.clip();
  drawFish(ctx, fishOpts.species, fp.x, fishY, len,
    { angle, flip: true, thrash: t * 2.4, mutation: fishOpts.mutation, shiny: fishOpts.shiny });
  ctx.restore();
  splash(ctx, fp.x, waterY, t, 0.85, 13);
}

function drawRain(ctx, world) {
  const t = timeOf(world);
  ctx.fillStyle = 'rgba(30,44,66,0.16)';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(205,228,250,0.5)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 150; i += 1) {
    const speed = 620 + hash(i * 3.1) * 260;
    const x = (hash(i * 7.7) * 1420 + t * 130) % 1420 - 70;
    const y = (hash(i * 11.3) * 860 + t * speed) % 860 - 30;
    const ln = 13 + hash(i * 5.9) * 12;
    ctx.globalAlpha = 0.25 + hash(i * 2.3) * 0.45;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - ln * 0.22, y + ln);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Rain rings stippling the water plane.
  for (let i = 0; i < 26; i += 1) {
    const x = hash(i * 13.7) * W;
    const y = HORIZON + 40 + hash(i * 17.9) * (H - HORIZON - 60);
    const p = (t * 1.8 + hash(i * 4.7)) % 1;
    ctx.strokeStyle = `rgba(220,238,252,${0.4 - p * 0.34})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + p * 13 * depthScale(y), (3 + p * 13 * depthScale(y)) * 0.3,
      0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Aim, bobber/fish, boat, dock, Cole, rod+line, particles, rain. */
export function drawStage(ctx, world, pal) {
  const p = pal || scenePalette(spotIdOf(world), clockOf(world));
  const t = timeOf(world);
  const c = (world && world.cast) || { state: 'idle' };
  const phase = (world && world.phase) || 'play';
  const rainbow = Boolean(world && (world.rainbowCast || c.rainbow));

  // Aim ring on the chosen water (no text label: the ring is the read).
  if (phase === 'play' && (c.state === 'idle' || c.state === 'charging')
    && !world.lineTo && !world.fightFish) {
    const aim = c.state === 'charging' && world.projectedLanding
      ? world.projectedLanding() : (c.aimPoint || { x: 762, y: 588 });
    const pulse = 1 + Math.sin(t * 4.4) * 0.07;
    ctx.strokeStyle = 'rgba(255,215,106,0.95)';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.ellipse(aim.x, aim.y, 40 * pulse, 12.5 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,106,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(aim.x, aim.y, 58 * pulse, 18 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(aim.x, aim.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  for (const pulse of (world && world.pulses) || []) {
    const pp = pulse.t / 0.55;
    ctx.strokeStyle = `rgba(255,240,200,${0.7 - pp * 0.6})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(pulse.x, pulse.y, 10 + pp * pulse.radius, (10 + pp * pulse.radius) * 0.34,
      0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Resolve the line end + fight fish from the contract, else legacy cast.
  let lineEnd = (world && world.lineTo) || null;
  let bobberAt = null;
  const contractFish = (world && world.fightFish) || null;
  if (contractFish) {
    const fp = {
      x: clamp(contractFish.x ?? 760, 560, 1024),
      y: clamp(contractFish.y ?? 560, 404, 660),
    };
    const species = fishArtFor(contractFish.speciesId || contractFish.species);
    const len = contractFish.length || 168;
    const leapP = typeof contractFish.leap === 'number' ? contractFish.leap : 0;
    if (leapP > 0.02 && leapP < 0.98) {
      const ang = -0.8 + leapP * 1.6;
      splash(ctx, fp.x, Math.min(700, fp.y + Math.sin(leapP * Math.PI) * 104), t, 1, 9);
      drawFish(ctx, species, fp.x, fp.y, len, {
        angle: ang, flip: true, thrash: t * 2.6,
        mutation: contractFish.mutation, shiny: contractFish.shiny,
      });
      lineEnd = lineEnd || {
        x: fp.x - Math.cos(ang) * len * 0.44, y: fp.y - Math.sin(ang) * len * 0.44,
      };
    } else if (c.fight && (c.fight.meter ?? 0.7) <= 0.62 && c.state === 'fight') {
      // Deep fight: shadow under the tint plus a dorsal fin knifing up.
      drawFishShadow(ctx, fp.x, fp.y + 14, len * 0.92, -1, t * 2.2, {
        species, detail: 2, alpha: 0.6,
        mutation: contractFish.mutation, shiny: contractFish.shiny,
      });
      ctx.fillStyle = 'rgba(16,42,58,0.85)';
      ctx.beginPath();
      ctx.moveTo(fp.x + 4, fp.y + 2);
      ctx.quadraticCurveTo(fp.x - 14, fp.y - 30, fp.x - 38, fp.y + 2);
      ctx.closePath(); ctx.fill();
      splash(ctx, fp.x - 16, fp.y + 6, t, 0.5, 31);
      lineEnd = lineEnd || { x: fp.x - len * 0.38, y: fp.y + 2 };
    } else {
      drawSurfacingFish(ctx, world, fp, len, Math.sin(t * 5.2) * 0.18 - 0.1,
        { species, mutation: contractFish.mutation, shiny: contractFish.shiny });
      lineEnd = lineEnd || { x: fp.x - len * 0.42, y: fp.y - 4 };
    }
  } else if (c.state === 'flying') {
    const pp = c.flyT ?? 0.5;
    const from = c.flyFrom || { x: 648, y: 452 };
    const to = c.flyTo || { x: 762, y: 588 };
    bobberAt = {
      x: from.x + (to.x - from.x) * pp,
      y: from.y + (to.y - from.y) * pp - Math.sin(pp * Math.PI) * 140,
    };
    lineEnd = lineEnd || bobberAt;
    drawBobber(ctx, bobberAt.x, bobberAt.y, 0.9, rainbow);
  } else if (['work', 'nibble', 'bite', 'snag'].includes(c.state) && c.lure) {
    let dip = Math.sin(t * 2.2) * 2.6;
    if (c.state === 'nibble' && c.nibble && c.nibble.dipT > 0) dip += 4;
    if (c.state === 'bite') dip += 12;
    if (c.state === 'work' && c.sinkT > 0) dip += 5;
    const y = c.lure.y + dip;
    bobberAt = { x: c.lure.x, y };
    lineEnd = lineEnd || { x: c.lure.x, y: y - 14 };
    const rate = c.state === 'nibble' ? 1.15 : 0.5;
    for (let i = 0; i < 2; i += 1) {
      const rp = (t * rate + i / 2) % 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.5 - rp * 0.42})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(c.lure.x, c.lure.y + 5, 14 + rp * 46, 4.5 + rp * 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (c.state === 'bite') {
      splash(ctx, c.lure.x, c.lure.y, t, 0.75, 5);
      ctx.font = '900 42px "Arial Black", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(40,22,6,0.92)';
      ctx.strokeText('!', c.lure.x, c.lure.y - 38);
      ctx.fillStyle = '#ffd23a';
      ctx.fillText('!', c.lure.x, c.lure.y - 38);
    }
    if (c.state === 'snag') {
      ctx.strokeStyle = 'rgba(46,110,66,0.95)';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i += 1) {
        const rx = c.lure.x + (i - 2) * 12;
        ctx.beginPath();
        ctx.moveTo(rx, c.lure.y + 9);
        ctx.quadraticCurveTo(rx + Math.sin(t * 9 + i) * 5, c.lure.y - 22,
          rx + Math.sin(t * 9 + i) * 9, c.lure.y - 44);
        ctx.stroke();
      }
    }
    drawBobber(ctx, c.lure.x, y, 1, rainbow);
  } else if (['fight', 'lift'].includes(c.state) && c.fight) {
    const raw = world.fishPoint ? world.fishPoint() : { x: 760, y: 560 };
    const fish = c.fight.fish || {};
    const len = Math.min(198, 86 + (fish.cm || 60) * 0.82);
    const fp = {
      x: clamp(raw.x, 600, 1024), y: clamp(raw.y, 404, 652),
      airborne: raw.airborne, jumpP: raw.jumpP ?? 0.5,
    };
    const fishOpts = {
      species: fish.species || fish.speciesId,
      mutation: fish.mutation, shiny: fish.shiny,
    };
    if (c.fight.surge && c.fight.surge.golden && c.fight.surge.phase !== 'none') {
      const glow = ctx.createRadialGradient(fp.x, fp.y, 6, fp.x, fp.y, 130);
      glow.addColorStop(0, 'rgba(255,205,60,0.45)');
      glow.addColorStop(1, 'rgba(255,205,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fp.x - 130, fp.y - 130, 260, 260);
    }
    if (fp.airborne) {
      const baseY = c.state === 'lift' ? fp.y + 52 : fp.y + Math.sin(fp.jumpP * Math.PI) * 104;
      const ang = c.state === 'lift' ? -0.35 + Math.sin(t * 6) * 0.2 : -0.8 + fp.jumpP * 1.6;
      splash(ctx, fp.x, Math.min(700, baseY), t, 1, 9);
      drawFish(ctx, fishOpts.species, fp.x, fp.y, len, {
        angle: ang, flip: true, thrash: t * 2.6,
        mutation: fishOpts.mutation, shiny: fishOpts.shiny,
      });
      lineEnd = lineEnd || {
        x: fp.x - Math.cos(ang) * len * 0.44, y: fp.y - Math.sin(ang) * len * 0.44,
      };
    } else if ((c.fight.meter ?? 0.7) > 0.62) {
      drawSurfacingFish(ctx, world, fp, len, Math.sin(t * 5.2) * 0.18 - 0.1, fishOpts);
      lineEnd = lineEnd || { x: fp.x - len * 0.42, y: fp.y - 4 };
    } else {
      // Deep fight: shadow under the tint plus a dorsal fin knifing up.
      drawFishShadow(ctx, fp.x, fp.y + 14, len * 0.92, -1, t * 2.2, {
        species: fishOpts.species, detail: 2, alpha: 0.6,
        mutation: fishOpts.mutation, shiny: fishOpts.shiny,
      });
      ctx.fillStyle = 'rgba(16,42,58,0.85)';
      ctx.beginPath();
      ctx.moveTo(fp.x + 4, fp.y + 2);
      ctx.quadraticCurveTo(fp.x - 14, fp.y - 30, fp.x - 38, fp.y + 2);
      ctx.closePath(); ctx.fill();
      splash(ctx, fp.x - 16, fp.y + 6, t, 0.5, 31);
      lineEnd = lineEnd || { x: fp.x - len * 0.38, y: fp.y + 2 };
    }
  } else if (lineEnd && phase === 'play') {
    bobberAt = lineEnd;
    drawBobber(ctx, lineEnd.x, lineEnd.y, 1, rainbow);
  }

  // Boat, dock, Cole — foreground, drawn over anything in the water.
  drawBoat(ctx, world, p);
  drawDock(ctx, world, p);
  drawCole(ctx, world, COLE_FEET.x, COLE_FEET.y, COLE_STAGE_HEIGHT / COLE_HEIGHT);

  // Rod + line (skipped while celebrating the catch).
  if (phase !== 'catch') {
    const pose = rodPose(world);
    const snap = c.fight ? c.fight.snap || 0 : 0;
    const warning = c.fight && c.fight.warning && Math.sin(t * 16) > 0;
    drawFishingRod(ctx, pose, {
      bobber: phase === 'play' ? lineEnd : null,
      scale: 1,
      bend: Math.max(pose.bend, snap),
      lineColor: warning ? 'rgba(255,60,40,0.98)'
        : snap > 0.38 ? 'rgba(255,140,70,0.95)' : 'rgba(244,250,255,0.92)',
      rainbow,
      time: t,
    });
  }

  // World particles: splash drops, rings, catch sparkles.
  for (const pt of (world && world.particles) || []) {
    const lifeP = pt.life / pt.dur;
    if (pt.kind === 'drop') {
      ctx.fillStyle = `rgba(235,248,255,${0.95 - lifeP * 0.7})`;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.size * 0.7, pt.size * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'ring') {
      ctx.strokeStyle = `rgba(255,255,255,${0.6 - lifeP * 0.55})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y + 4, pt.size + lifeP * pt.grow, (pt.size + lifeP * pt.grow) * 0.3,
        0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'spark') {
      ctx.fillStyle = `rgba(255,215,106,${1 - lifeP})`;
      const r = pt.size * (1 - lifeP * 0.5);
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y - r * 2);
      ctx.lineTo(pt.x + r * 0.6, pt.y - r * 0.6);
      ctx.lineTo(pt.x + r * 2, pt.y);
      ctx.lineTo(pt.x + r * 0.6, pt.y + r * 0.6);
      ctx.lineTo(pt.x, pt.y + r * 2);
      ctx.lineTo(pt.x - r * 0.6, pt.y + r * 0.6);
      ctx.lineTo(pt.x - r * 2, pt.y);
      ctx.lineTo(pt.x - r * 0.6, pt.y - r * 0.6);
      ctx.closePath(); ctx.fill();
    }
  }
  if (world && (world.rain || world.weather === 'rain')) drawRain(ctx, world);
}
