// The stars of Reel Legends, drawn big and blocky: COLE the young angler in his
// backwards cap and teal jacket, VEX the rival in sunglasses and a purple hoodie,
// and CAPTAIN MARLOWE with his white beard and tackle apron. Chunky toy-block
// figures — beveled blocks, layered outfits, expressive faces — kept neat with one
// outline weight and a shared palette. Also the rod pose every other module
// agrees on, so hands, rod and line always line up.
import { STAGE } from './world.js';
import { drawFish } from './fish-art.js';
import { SPECIES } from './species.js';
import { SPRITE_DATA, SPRITE_ANCHORS } from '../vendor/sprites-data.min.js';

const OUTLINE = 'rgba(18,26,36,0.62)';

// ---- Sprite layer -----------------------------------------------------------
// Rendered character sprites ship as data URIs in game/vendor/sprites-data.min.js
// with anchors giving hand/feet points as fractions of the image. When a
// sprite is present it replaces the canvas figure (rod and line stay canvas,
// drawn from the hand anchor); when absent or still loading, the canvas
// drawing below is the fallback, so the game plays either way.
const SPRITE_NAMES = [
  'cole-idle', 'cole-cast', 'cole-reel', 'cole-celebrate',
  'vex-idle', 'vex-win', 'vex-lose', 'marlowe-boat', 'marlowe-shop',
];
const sprites = {};
let spriteAnchors = SPRITE_ANCHORS;
if (typeof Image !== 'undefined') {
  for (const name of SPRITE_NAMES) {
    const img = new Image();
    img.onload = () => { sprites[name] = img; };
    img.onerror = () => { delete sprites[name]; };
    img.src = SPRITE_DATA[name];
  }
}

export function spriteReady(name) {
  return Boolean(sprites[name] && sprites[name].naturalWidth > 0);
}

// Visible-character height as a fraction of the 640px sprite canvas, per
// pose (measured from the rendered alpha bbox). `height` everywhere below
// means on-screen visible px, so poses never pop in size when they swap.
// One value per character (body height, arms-down pose): every pose was
// rendered from the same camera, so a fixed scale keeps the body the same
// size and raised arms simply reach higher.
const SPRITE_BBOX_H = {
  'cole-idle': 0.673, 'cole-cast': 0.673, 'cole-reel': 0.673, 'cole-celebrate': 0.673,
  'vex-idle': 0.666, 'vex-win': 0.666, 'vex-lose': 0.666,
  'marlowe-boat': 0.672, 'marlowe-shop': 0.672,
};

function spriteBox(name, x, y, height) {
  const img = sprites[name];
  const anchor = spriteAnchors[name] || { hand: [0.5, 0.45], feet: [0.5, 1] };
  const feet = anchor.feet || [0.5, 1];
  const hand = anchor.hand || [0.5, 0.45];
  const bboxPx = (SPRITE_BBOX_H[name] || 0.8) * img.naturalHeight;
  const scale = height / bboxPx;
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  const dx = x - feet[0] * w;
  const dy = y - feet[1] * h;
  const point = (a) => (a ? { x: dx + a[0] * w, y: dy + a[1] * h } : null);
  return {
    img, dx, dy, w, h,
    handPoint: point(hand),
    handLeftPoint: point(anchor.hand_left),
    rodTipPoint: point(anchor.rod_tip),
  };
}

/** Any named anchor ('hand'|'hand_left'|'rod_tip'|'feet') in screen px. */
export function spriteAnchorPoint(name, x, y, height, key = 'hand') {
  if (!spriteReady(name)) return null;
  const box = spriteBox(name, x, y, height);
  if (key === 'hand') return box.handPoint;
  if (key === 'hand_left') return box.handLeftPoint;
  if (key === 'rod_tip') return box.rodTipPoint;
  if (key === 'feet') return { x, y };
  return null;
}

/** Draw a sprite scaled so the character is `height` px, feet anchor at (x, y). */
export function drawSpriteFigure(ctx, name, x, y, height, opts = {}) {
  if (!spriteReady(name)) return null;
  const {
    alpha = 1, rot = 0, squash = 1, shadow = true, clipBottomY = null, flip = false,
  } = opts;
  const box = spriteBox(name, x, y, height);
  ctx.save();
  if (shadow) {
    // Soft contact shadow hugging the feet, offset lower-left (sun upper-right).
    const sg = ctx.createRadialGradient(x - height * 0.04, y + 4, 2, x - height * 0.04, y + 4, height * 0.3);
    sg.addColorStop(0, 'rgba(12,14,40,0.38)');
    sg.addColorStop(1, 'rgba(12,14,40,0)');
    ctx.fillStyle = sg;
    ctx.save();
    ctx.translate(x - height * 0.04, y + 4);
    ctx.scale(1, 0.16);
    ctx.translate(-(x - height * 0.04), -(y + 4));
    ctx.beginPath(); ctx.arc(x - height * 0.04, y + 4, height * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (clipBottomY !== null) {
    ctx.beginPath();
    ctx.rect(box.dx - 4, box.dy - 4, box.w + 8, clipBottomY - box.dy + 4);
    ctx.clip();
  }
  // Rotate/squash around the feet anchor so leans and breathing stay planted.
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(flip ? -1 : 1, squash);
  ctx.translate(-x, -y);
  ctx.globalAlpha = alpha;
  ctx.drawImage(box.img, box.dx, box.dy, box.w, box.h);
  ctx.restore();
  return box.handPoint;
}

// Cole's on-stage height. v2 drew him 408px tall and he swallowed the dock;
// 252px keeps him the focal figure without covering the water.
export const COLE_HEIGHT = 252;
export const COLE_STAGE_HEIGHT = 300; // proof composition, feet (300, 712)
export const COLE_FEET = { x: 300, y: 712 };
export const VEX_FEET = { x: 1030, y: 400 };
export const VEX_STAGE_HEIGHT = 190;

/** Hand anchor in screen px for a sprite placed at feet (x, y), or null. */
export function spriteHand(name, x, y, height) {
  if (!spriteReady(name)) return null;
  return spriteBox(name, x, y, height).handPoint;
}

/** Which Cole pose the current cast state calls for. */
export function colePoseName(world) {
  if (world && world.colePose) {
    const p = String(world.colePose);
    if (p.startsWith('cole-')) return p;
    if (['idle', 'cast', 'reel', 'celebrate'].includes(p)) return `cole-${p}`;
    if (p === 'charging') return 'cole-cast';
    if (p === 'lift') return 'cole-reel';
  }
  const c = (world && world.cast) || { state: 'idle' };
  if (world.phase === 'catch') return 'cole-celebrate';
  if (c.state === 'charging' || c.state === 'flying') return 'cole-cast';
  if (c.state === 'fight' || c.state === 'lift') return 'cole-reel';
  return 'cole-idle';
}


/**
 * Where Cole's rod is right now: butt behind the fist, grip in the fist,
 * bent tip and curve control. Angle/bend follow the cast state; the state
 * contract fields (world.rodBend 0..1, world.lineTo) override when present.
 */
export function rodPose(world) {
  const c = (world && world.cast) || { state: 'idle' };
  const hand = spriteHand(colePoseName(world), COLE_FEET.x, COLE_FEET.y, COLE_STAGE_HEIGHT)
    || { x: COLE_FEET.x + 112, y: COLE_FEET.y - 132 };
  let angle = -0.52; // radians from +x, negative is up (proof idle geometry)
  let bend = 0.06;
  if (world && world.phase === 'title') angle = -0.85;
  else if (c.state === 'charging') {
    const power = c.power ?? (world && world.castPower) ?? 0;
    angle = -0.52 - power * 1.25; bend = 0.08 + power * 0.3;
  } else if (c.state === 'flying') {
    const swing = c.swing ?? 0.5;
    angle = -1.55 + swing * 1.15; bend = 0.06 + Math.sin(Math.min(1, swing) * Math.PI) * 0.38;
  } else if (['work', 'nibble', 'bite', 'snag'].includes(c.state)) angle = -0.6;
  else if (c.state === 'lift') { angle = -1.0; bend = 0.45; }
  else if (c.state === 'fight') {
    const f = c.fight || {};
    const load = 0.25 + (f.snap || 0) * 0.55 + (f.surge && f.surge.phase === 'active' ? 0.3 : 0);
    angle = -0.58 - load * 0.22 + (f.lean || 0) * 0.09;
    bend = 0.14 + load * 0.55;
  }
  if (world && typeof world.rodBend === 'number') bend = Math.max(0, Math.min(1, world.rodBend));
  const len = 372;
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  // Cork handle sits in the fist: butt trails ~58px behind the grip hand.
  const butt = { x: hand.x - dir.x * 58, y: hand.y - dir.y * 58 };
  const straightTip = { x: butt.x + dir.x * len, y: butt.y + dir.y * len };
  // The tip deflects toward the line end as the blank loads up.
  let tip = straightTip;
  const lineTo = (world && world.lineTo)
    || (c.state === 'fight' && world && world.fishPoint ? world.fishPoint() : null)
    || (world && world.fightFish ? { x: world.fightFish.x, y: world.fightFish.y } : null);
  if (lineTo && bend > 0.1) {
    tip = {
      x: straightTip.x + (lineTo.x - straightTip.x) * bend * 0.3,
      y: straightTip.y + (lineTo.y - straightTip.y) * bend * 0.3 + bend * 42,
    };
  }
  const mid = { x: butt.x + dir.x * len * 0.55, y: butt.y + dir.y * len * 0.55 };
  const control = {
    x: mid.x + (tip.x - straightTip.x) * 0.25,
    y: mid.y + (tip.y - straightTip.y) * 0.25 - bend * 26,
  };
  return { butt, grip: hand, grips: [hand], tip, control, angle, bend, hand };
}

/** Vex's rod pose on the far pier (proof geometry), facing image-left. */
export function vexRodPose(world) {
  const bob = Math.sin(((world && world.time) || 0) * 1.3) * 3;
  const butt = { x: 1026, y: 396 + bob * 0.4 };
  const tip = { x: 916, y: 254 + bob };
  const grips = [{ x: 1005, y: 370 + bob * 0.5 }, { x: 968, y: 327 + bob * 0.7 }];
  const bend = world && typeof world.vexRodBend === 'number'
    ? world.vexRodBend : 0.16 + Math.sin(((world && world.time) || 0) * 0.9) * 0.05;
  const control = { x: (butt.x + tip.x) / 2, y: (butt.y + tip.y) / 2 - bend * 40 };
  return { butt, grip: grips[0], grips, tip, control, bend, angle: Math.atan2(tip.y - butt.y, tip.x - butt.x) };
}

const RAINBOW = ['#ff5a4e', '#ff9a3d', '#ffd23a', '#58c94e', '#3aa8e8', '#8a5ae8'];

/**
 * A proper spinning rod, ported from the approved proof: tapered blank,
 * cork handle in the fist, spinning reel below the blank, five line guides
 * shrinking toward the tip, and line running spool -> guides -> tip -> sag
 * -> bobber. opts: { bobber, scale, bend (0..1), lineColor, rainbow, time,
 * grips } — pose supplies butt/tip/control.
 */
export function drawFishingRod(ctx, pose, opts = {}) {
  const {
    bobber = null, scale = 1, lineColor = 'rgba(245,245,250,0.92)',
    rainbow = false, time = 0,
  } = opts;
  const bend = Math.max(0, Math.min(1, opts.bend ?? pose.bend ?? 0.1));
  const { butt, tip } = pose;
  const control = pose.control || {
    x: (butt.x + tip.x) / 2, y: (butt.y + tip.y) / 2 - bend * 44 * scale,
  };
  const P = (t) => {
    const u = 1 - t;
    return {
      x: u * u * butt.x + 2 * u * t * control.x + t * t * tip.x,
      y: u * u * butt.y + 2 * u * t * control.y + t * t * tip.y,
    };
  };
  const T = (t) => {
    const dx = 2 * (1 - t) * (control.x - butt.x) + 2 * t * (tip.x - control.x);
    const dy = 2 * (1 - t) * (control.y - butt.y) + 2 * t * (tip.y - control.y);
    const n = Math.hypot(dx, dy) || 1;
    return { x: dx / n, y: dy / n };
  };
  // Normal pointing down-ish: the reel/guide side of the blank.
  const N = (t) => {
    const tg = T(t);
    const n = { x: -tg.y, y: tg.x };
    return n.y > 0 ? n : { x: -n.x, y: -n.y };
  };
  const quad = (pts, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.closePath(); ctx.fill();
  };
  const seg = (t0, t1, w0, w1, fill) => {
    const p0 = P(t0); const p1 = P(t1); const n0 = N(t0); const n1 = N(t1);
    quad([
      { x: p0.x - n0.x * w0 / 2, y: p0.y - n0.y * w0 / 2 },
      { x: p1.x - n1.x * w1 / 2, y: p1.y - n1.y * w1 / 2 },
      { x: p1.x + n1.x * w1 / 2, y: p1.y + n1.y * w1 / 2 },
      { x: p0.x + n0.x * w0 / 2, y: p0.y + n0.y * w0 / 2 },
    ], fill);
  };

  // Blank: tapered segments, thick butt to thin tip, lit top edge.
  for (let i = 0; i < 28; i += 1) {
    const t0 = i / 28; const t1 = (i + 1) / 28;
    seg(t0, t1, (8.5 * (1 - t0) + 1.6) * scale, (8.5 * (1 - t1) + 1.6) * scale,
      bend > 0.82 ? '#4a3038' : '#223a3e');
    const p0 = P(t0); const p1 = P(t1); const n0 = N(t0); const n1 = N(t1);
    const w0 = (8.5 * (1 - t0) + 1.6) * scale; const w1 = (8.5 * (1 - t1) + 1.6) * scale;
    ctx.strokeStyle = 'rgba(120,170,168,0.8)';
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(p0.x - n0.x * w0 / 2, p0.y - n0.y * w0 / 2);
    ctx.lineTo(p1.x - n1.x * w1 / 2, p1.y - n1.y * w1 / 2);
    ctx.stroke();
  }
  // Cork handle over the butt section, thicker, warm cork + trim rings.
  for (let i = 0; i < 10; i += 1) {
    const t0 = (i / 10) * 0.3; const t1 = ((i + 1) / 10) * 0.3;
    seg(t0, t1, (13.5 - 10 * t0) * scale, (13.5 - 10 * t1) * scale, '#c49660');
  }
  ctx.strokeStyle = 'rgba(120,82,44,0.55)';
  ctx.lineWidth = Math.max(1, 1.6 * scale);
  for (const t of [0.06, 0.12, 0.18, 0.24]) {
    const p = P(t); const n = N(t); const w = 13 * scale;
    ctx.beginPath();
    ctx.moveTo(p.x - n.x * w / 2, p.y - n.y * w / 2);
    ctx.lineTo(p.x + n.x * w / 2, p.y + n.y * w / 2);
    ctx.stroke();
  }
  for (const t of [0.02, 0.15, 0.29]) {
    const p = P(t); const n = N(t); const w = 14.5 * scale;
    ctx.strokeStyle = '#463022';
    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.beginPath();
    ctx.moveTo(p.x - n.x * w / 2, p.y - n.y * w / 2);
    ctx.lineTo(p.x + n.x * w / 2, p.y + n.y * w / 2);
    ctx.stroke();
  }
  // Butt cap.
  ctx.fillStyle = '#342822';
  ctx.beginPath(); ctx.arc(butt.x, butt.y, 7 * scale, 0, Math.PI * 2); ctx.fill();

  // Five guides: ring on a short foot below the blank, shrinking to the tip.
  const guidePts = [];
  for (const [t, gr] of [[0.42, 9], [0.58, 7.5], [0.72, 6], [0.85, 5], [0.96, 4]]) {
    const p = P(t); const n = N(t);
    const gc = { x: p.x + n.x * (gr + 3) * scale, y: p.y + n.y * (gr + 3) * scale };
    ctx.strokeStyle = '#3c424a';
    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(gc.x, gc.y); ctx.stroke();
    ctx.strokeStyle = '#c6ceda';
    ctx.lineWidth = Math.max(1.6, 2.5 * scale);
    ctx.beginPath(); ctx.arc(gc.x, gc.y, gr * scale, 0, Math.PI * 2); ctx.stroke();
    guidePts.push(gc);
  }

  // Spinning reel below the blank, just ahead of the first grip.
  const rt = 0.2;
  const rp = P(rt); const rn = N(rt); const rtg = T(rt);
  const stemEnd = { x: rp.x + rn.x * 15 * scale, y: rp.y + rn.y * 15 * scale };
  ctx.strokeStyle = '#343842';
  ctx.lineWidth = Math.max(3, 5 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(rp.x, rp.y); ctx.lineTo(stemEnd.x, stemEnd.y); ctx.stroke();
  const rc = { x: stemEnd.x + rtg.x * 4 * scale, y: stemEnd.y + rtg.y * 4 * scale };
  ctx.fillStyle = '#282e3a';
  ctx.beginPath();
  ctx.roundRect(rc.x - 13 * scale, rc.y - 9 * scale, 26 * scale, 20 * scale, 5 * scale);
  ctx.fill();
  const spool = { x: rc.x + rtg.x * 13 * scale, y: rc.y + rtg.y * 13 * scale };
  ctx.fillStyle = '#d8dee8';
  ctx.beginPath(); ctx.arc(spool.x, spool.y, 10 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d6a43c';
  ctx.lineWidth = Math.max(2, 3 * scale);
  ctx.stroke();
  ctx.fillStyle = '#5a6270';
  ctx.beginPath(); ctx.arc(spool.x, spool.y, 4.5 * scale, 0, Math.PI * 2); ctx.fill();
  // Bail arc + crank handle with knob.
  ctx.strokeStyle = '#aab2c0';
  ctx.lineWidth = Math.max(1.6, 2.5 * scale);
  ctx.beginPath(); ctx.arc(spool.x, spool.y, 14 * scale, -0.6, 2.4); ctx.stroke();
  const crank = { x: rc.x - rn.x * 2 * scale, y: rc.y + 16 * scale };
  ctx.strokeStyle = '#969eae';
  ctx.lineWidth = Math.max(2, 3.5 * scale);
  ctx.beginPath(); ctx.moveTo(rc.x, rc.y); ctx.lineTo(crank.x, crank.y); ctx.stroke();
  ctx.fillStyle = '#422c20';
  ctx.beginPath();
  ctx.ellipse(crank.x + scale, crank.y, 6 * scale, 4.5 * scale, 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Line: spool -> through every guide -> tip -> sagging span to the bobber.
  if (bobber) {
    const sagPts = [];
    const sagAmt = (10 + (1 - bend) * 26) * scale;
    for (let i = 0; i <= 24; i += 1) {
      const t = i / 24;
      sagPts.push({
        x: tip.x + (bobber.x - tip.x) * t,
        y: tip.y + (bobber.y - tip.y) * t + sagAmt * Math.sin(Math.PI * t),
      });
    }
    const linePts = [spool, ...guidePts, tip, ...sagPts];
    const strokeLine = (color, width, dy = 0) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      linePts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y + dy) : ctx.lineTo(pt.x, pt.y + dy)));
      ctx.stroke();
    };
    if (rainbow) {
      // Rainbow bobber trail: hue bands trailing the line, sparkles at tip.
      RAINBOW.forEach((col, i) => strokeLine(col, Math.max(1.4, 2.2 * scale), (i - 2.5) * 2.4 * scale));
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      for (let i = 0; i < 8; i += 1) {
        const t = ((time * 0.9 + i / 8) % 1);
        const pt = sagPts[Math.floor(t * 24)];
        const r = 2 + Math.sin(time * 6 + i * 2) * 1.2;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(0.8, r), 0, Math.PI * 2); ctx.fill();
      }
    } else {
      strokeLine('rgba(16,34,48,0.35)', Math.max(2.4, 3.6 * scale), 1.2);
      strokeLine(lineColor, Math.max(1.4, 2 * scale));
    }
  }

  // Finger wraps over the cork at each grip: the hand is holding the rod.
  const grips = opts.grips || pose.grips || (pose.grip ? [pose.grip] : []);
  for (const g of grips) {
    for (const k of [-1, 0, 1]) {
      const gx = g.x + k * 7 * scale; const gy = g.y + k * 3 * scale;
      ctx.fillStyle = '#f6cda0';
      ctx.beginPath();
      ctx.roundRect(gx - 5 * scale, gy - 4 * scale, 10 * scale, 15 * scale, 4 * scale);
      ctx.fill();
    }
  }
  return { tip, spool, guidePts, pointAt: P };
}

/** Back-compat wrapper: drawRod(ctx, pose, tension, opts). */
export function drawRod(ctx, pose, tension = 0, opts = {}) {
  return drawFishingRod(ctx, pose, {
    scale: 1,
    bend: Math.max(pose.bend || 0, Math.min(1, tension)),
    ...opts,
  });
}

// ---- Blocky figure kit -------------------------------------------------------
// One shading language for every character: a front face, a lighter top face and
// a darker side face, all under the same outline. Neat beats busy.

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

/** A toy block: front face at (x, y, w, h) with top + side faces for depth. */
function block(ctx, x, y, w, h, r, color, depth = 9) {
  const d = depth;
  const lift = d * 0.72;
  ctx.lineJoin = 'round';
  // Side face (right).
  ctx.fillStyle = shade(color, 0.72);
  ctx.beginPath();
  ctx.moveTo(x + w - r * 0.4, y + 2);
  ctx.lineTo(x + w + d, y - lift + 2);
  ctx.lineTo(x + w + d, y + h - lift);
  ctx.lineTo(x + w - r * 0.4, y + h - 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.stroke();
  // Top face.
  ctx.fillStyle = shade(color, 1.18);
  ctx.beginPath();
  ctx.moveTo(x + 2, y + r * 0.3);
  ctx.lineTo(x + d + 2, y - lift + r * 0.3);
  ctx.lineTo(x + w + d - 2, y - lift + r * 0.3);
  ctx.lineTo(x + w - 2, y + r * 0.3);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Front face.
  ctx.fillStyle = color;
  rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.stroke();
  // Soft bottom shade so blocks sit on each other.
  ctx.fillStyle = 'rgba(10,20,30,0.10)';
  rr(ctx, x + 3, y + h - Math.min(16, h * 0.22), w - 6, Math.min(13, h * 0.18), 6); ctx.fill();
}

/** Flat rounded panel (pocket, pocket flap, card) with a stitch line. */
function panel(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 3.4]);
  rr(ctx, x + 3.5, y + 3.5, w - 7, h - 7, Math.max(2, r - 3)); ctx.stroke();
  ctx.setLineDash([]);
}

/** Chunky block limb from joint to joint, shaded along its length. */
function limbBlock(ctx, x1, y1, x2, y2, w, color) {
  const dx = x2 - x1; const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = color;
  rr(ctx, -w * 0.32, -w / 2, len + w * 0.64, w, w * 0.34); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  rr(ctx, -w * 0.2, -w / 2 + 3, len + w * 0.4, w * 0.3, w * 0.15); ctx.fill();
  ctx.fillStyle = 'rgba(10,20,30,0.13)';
  rr(ctx, -w * 0.2, w / 2 - w * 0.3 - 3, len + w * 0.4, w * 0.3, w * 0.15); ctx.fill();
  ctx.restore();
}

/** Blocky mitt hand with finger grooves; glove colour when gloved. */
function mitt(ctx, x, y, size, color) {
  block(ctx, x - size / 2, y - size / 2, size, size, size * 0.3, color, 5);
  ctx.strokeStyle = 'rgba(18,26,36,0.4)';
  ctx.lineWidth = 2;
  for (const f of [-0.16, 0.1]) {
    ctx.beginPath();
    ctx.moveTo(x + size * f, y - size * 0.34);
    ctx.lineTo(x + size * f, y + size * 0.05);
    ctx.stroke();
  }
}

/** Chunky sneaker: block toe, white sole, laces. Toe points +x. */
function sneaker(ctx, x, y, color) {
  block(ctx, x - 20, y - 26, 52, 26, 9, color, 6);
  ctx.fillStyle = '#f4f6f8';
  rr(ctx, x - 21, y - 9, 56, 10, 4); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = shade(color, 0.78);
  rr(ctx, x + 12, y - 24, 18, 15, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x - 8 + i * 9, y - 23);
    ctx.lineTo(x - 2 + i * 9, y - 15);
    ctx.stroke();
  }
}

/** Chunky boot with cuff and tread sole. Toe points +x. */
function boot(ctx, x, y, color = '#5a4030') {
  block(ctx, x - 18, y - 40, 34, 40, 8, color, 6);
  block(ctx, x - 18, y - 16, 50, 16, 7, shade(color, 1.08), 6);
  ctx.fillStyle = shade(color, 0.6);
  rr(ctx, x - 19, y - 7, 53, 8, 3.5); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x - 18, y - 40, 34, 9, 4); ctx.fill();
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.46;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.stroke();
}

// ---- COLE --------------------------------------------------------------------

/** Cole's blocky head: backwards cap with star badge, freckles, grin or grit. */
function coleHead(ctx, hx, hy, mood, t) {
  const W = 90; const H = 84;
  const x = hx - W / 2; const y = hy - H / 2;
  // Ear block peeking on the left.
  block(ctx, x - 9, hy - 6, 16, 24, 6, '#b96f42', 4);
  block(ctx, x, y, W, H, 20, '#d68a55', 10);
  // Hair blocks escaping under the cap at the front and side.
  ctx.fillStyle = '#2a1e16';
  rr(ctx, x + W - 26, y + 16, 24, 30, 8); ctx.fill();
  rr(ctx, x + 2, y + 22, 15, 34, 7); ctx.fill();
  // Backwards cap: dome block, brim block pointing back, strap + star badge.
  block(ctx, x - 4, y - 26, W + 8, 40, 17, '#12707e', 10);
  block(ctx, x - 46, y - 14, 46, 15, 7, '#0d5a66', 6);
  ctx.fillStyle = '#0a4750';
  rr(ctx, x + 4, y + 6, W - 8, 13, 6); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4; ctx.stroke();
  star(ctx, hx + 16, y + 12.5, 10.5, '#ffd76a');
  ctx.fillStyle = '#e8a81c';
  ctx.beginPath(); ctx.arc(hx - 8, y - 28, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 12, y - 18); ctx.lineTo(x + 34, y - 18); ctx.stroke();
  // Freckles + cheek.
  ctx.fillStyle = 'rgba(240,150,110,0.5)';
  ctx.beginPath(); ctx.ellipse(hx - 24, hy + 18, 10, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(120,66,36,0.85)';
  for (const [fx, fy] of [[14, 14], [23, 17], [9, 19], [28, 12], [-16, 15], [-23, 18]]) {
    ctx.beginPath(); ctx.arc(hx + fx, hy + fy, 2, 0, Math.PI * 2); ctx.fill();
  }
  // Eyes: big, white, looking toward the fish (+x).
  for (const ex of [-17, 19]) {
    ctx.fillStyle = '#fff';
    rr(ctx, hx + ex - 9, hy - 13, 18, 22, 8); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath(); ctx.arc(hx + ex + 3.5, hy - 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(hx + ex + 5.4, hy - 4.4, 1.9, 0, Math.PI * 2); ctx.fill();
  }
  // Brows.
  ctx.strokeStyle = '#2a1e16'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'grit') {
    ctx.moveTo(hx - 28, hy - 24); ctx.lineTo(hx - 7, hy - 17);
    ctx.moveTo(hx + 31, hy - 24); ctx.lineTo(hx + 10, hy - 17);
  } else {
    ctx.moveTo(hx - 27, hy - 20); ctx.quadraticCurveTo(hx - 17, hy - 26, hx - 7, hy - 20);
    ctx.moveTo(hx + 9, hy - 20); ctx.quadraticCurveTo(hx + 19, hy - 26, hx + 30, hy - 20);
  }
  ctx.stroke();
  // Nose block.
  ctx.fillStyle = '#c97e4e';
  rr(ctx, hx + 0, hy + 6, 11, 9, 4); ctx.fill();
  // Mouth.
  const mx = hx + 6; const my = hy + 27;
  if (mood === 'grit') {
    ctx.fillStyle = '#fff';
    rr(ctx, mx - 17, my - 7, 35, 15, 5); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.lineWidth = 1.8;
    for (const gx of [-6, 5]) {
      ctx.beginPath(); ctx.moveTo(mx + gx, my - 7); ctx.lineTo(mx + gx, my + 8); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(mx - 17, my + 0.5); ctx.lineTo(mx + 18, my + 0.5); ctx.stroke();
  } else if (mood === 'cheer') {
    ctx.fillStyle = '#7a3428';
    ctx.beginPath(); ctx.ellipse(mx, my, 16, 13, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#fff';
    rr(ctx, mx - 16, my - 3, 32, 7, 3); ctx.fill();
    ctx.fillStyle = '#e87a7a';
    ctx.beginPath(); ctx.ellipse(mx, my + 9, 9, 4.6, 0, 0, Math.PI); ctx.fill();
  } else {
    ctx.strokeStyle = '#7a4630'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(mx - 2, my - 8, 15, 0.25, Math.PI * 0.72); ctx.stroke();
    ctx.fillStyle = '#fff';
    rr(ctx, mx + 2, my - 1, 12, 6, 2.5); ctx.fill();
  }
  if (mood === 'grit') {
    ctx.fillStyle = 'rgba(160,220,255,0.95)';
    for (let i = 0; i < 3; i += 1) {
      const sx = hx - 30 + i * 30;
      const sy = hy - 44 - ((t * 64 + i * 19) % 30);
      ctx.beginPath(); ctx.ellipse(sx, sy, 4, 6.4, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,160,210,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
}

/**
 * COLE, COLE_HEIGHT px tall at scale 1, feet at (x, y), facing right. Pose follows the cast state:
 * coiled to charge, braced and gritting in the fight, celebrating the catch.
 * On the title he holds a rainbow trout high.
 */
// Pose crossfade state: when Cole's pose changes, the old pose fades out
// over ~0.14s under the new one instead of popping.
let coleFade = { pose: null, prev: null, t0: 0 };

export function drawCole(ctx, world, x, y, scale = 1, heroPose = false) {
  const poseName = heroPose ? 'cole-celebrate' : colePoseName(world);
  if (spriteReady(poseName)) {
    const t = (world && world.time) || 0;
    const c = (world && world.cast) || { state: 'idle' };
    // scale 1 = on-stage height (COLE_HEIGHT); callers pass fractions of it.
    const h = COLE_HEIGHT * scale;
    let dy = Math.sin(t * 1.7) * 1.6;               // idle breathing bob
    let squash = 1 + Math.sin(t * 1.7) * 0.011;     // ...and chest rise
    let rot = Math.sin(t * 0.9) * 0.006;
    let dx = 0;
    if (world.phase === 'catch' || heroPose) {
      const hop = Math.abs(Math.sin(t * 6.4));
      dy = -hop * 12;
      squash = 1 + (hop - 0.5) * 0.05;              // squash on landing
      rot = Math.sin(t * 6.4) * 0.02;
    } else if (c.state === 'charging') {
      rot = -0.03 - c.power * 0.07;                 // coil back with power
      dy = c.power * 3;
      squash = 1 - c.power * 0.02;
    } else if (c.state === 'flying') {
      rot = 0.07 * Math.sin(Math.min(1, c.swing) * Math.PI); // cast snap settle
    } else if (c.state === 'fight' || c.state === 'lift') {
      const tension = c.fight ? Math.min(1, 0.25 + c.fight.snap * 0.85
        + (c.fight.surge.phase === 'active' ? 0.25 : 0)) : 0.4;
      rot = -(0.025 + tension * 0.075);             // strain lean grows with tension
      dy = tension * 2.5;
      if (tension > 0.78) dx = Math.sin(t * 44) * 1.8; // shake near the snap edge
    }
    const now = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
    if (coleFade.pose !== poseName) {
      coleFade = { pose: poseName, prev: coleFade.pose, t0: now };
    }
    const fadeP = coleFade.prev ? Math.min(1, (now - coleFade.t0) / 0.14) : 1;
    if (coleFade.prev && fadeP < 1 && spriteReady(coleFade.prev)) {
      drawSpriteFigure(ctx, coleFade.prev, x + dx, y + dy, h,
        { alpha: 1 - fadeP, rot, squash, shadow: false });
    }
    drawSpriteFigure(ctx, poseName, x + dx, y + dy, h,
      { alpha: fadeP < 1 ? 0.35 + fadeP * 0.65 : 1, rot, squash });
    return;
  }
  const c = (world && world.cast) || { state: 'idle' };
  const t = (world && world.time) || 0;
  const fighting = (c.state === 'fight' || c.state === 'lift') && world && world.phase === 'play';
  const charging = c.state === 'charging';
  const celebrating = world && world.phase === 'catch';
  const tension = fighting ? Math.min(1, 0.3 + c.fight.snap * 0.7) : 0;
  let lean = Math.sin(t * 1.4) * 0.012;
  if (charging) lean = -0.05 - c.power * 0.09;
  if (c.state === 'flying') lean = 0.1 * c.swing;
  if (fighting) lean = -(0.045 + tension * 0.11);
  if (celebrating) lean = Math.sin(t * 7) * 0.03;
  const bounce = celebrating ? -Math.abs(Math.sin(t * 7)) * 14 : Math.sin(t * 1.4) * 2;

  const es = scale * COLE_HEIGHT / 408;
  ctx.save();
  ctx.translate(x, y + bounce);
  ctx.scale(es, es);
  const L = (lx, ly) => [lx + lean * (-ly), ly];

  ctx.fillStyle = 'rgba(10,20,28,0.3)';
  ctx.beginPath(); ctx.ellipse(2, 5, 92, 14, 0, 0, Math.PI * 2); ctx.fill();

  const braced = fighting || charging;
  const hipY = -198;
  const frontFoot = braced ? 60 : 36;
  const backFoot = braced ? -66 : -38;
  const frontKnee = braced ? [46, -106] : [28, -104];
  const backKnee = braced ? [-36, -110] : [-26, -104];

  // Cargo shorts blocks over skin shins, chunky sneakers planted.
  limbBlock(ctx, ...L(-10, hipY + 6), ...L(...backKnee), 52, '#8a7a4a');
  limbBlock(ctx, ...L(...backKnee), backFoot + 4, -26, 32, '#c97e4e');
  sneaker(ctx, backFoot, 0, '#2a9db8');
  limbBlock(ctx, ...L(12, hipY + 6), ...L(...frontKnee), 54, '#97854f');
  limbBlock(ctx, ...L(...frontKnee), frontFoot + 4, -26, 34, '#d68a55');
  sneaker(ctx, frontFoot, 0, '#e84a3a');
  // Shorts cuffs + cargo pocket.
  const [cuffX, cuffY] = L(frontKnee[0] - 4, frontKnee[1] - 8);
  panel(ctx, cuffX - 4, cuffY - 16, 30, 24, 6, '#857444');
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(cuffX + 11, cuffY - 4, 3.4, 0, Math.PI * 2); ctx.fill();

  // Torso block: teal jacket open over an orange hoodie.
  const [torX, torY] = L(-48, -332);
  const torW = 100; const torH = 142;
  // Hood bunched behind the neck.
  block(ctx, torX - 14, torY + 2, 34, 52, 13, '#d86810', 7);
  block(ctx, torX, torY, torW, torH, 16, '#f07818', 11);
  // Hoodie drawstrings + kangaroo pocket.
  ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(torX + 42, torY + 26); ctx.lineTo(torX + 38, torY + 54); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(torX + 60, torY + 26); ctx.lineTo(torX + 64, torY + 54); ctx.stroke();
  panel(ctx, torX + 27, torY + 96, 46, 34, 8, '#e06c12');
  // Jacket side panels with collar, zipper teeth and chest pocket.
  block(ctx, torX - 3, torY + 4, 29, torH - 2, 13, '#12707e', 7);
  block(ctx, torX + torW - 26, torY + 4, 29, torH - 2, 13, '#12707e', 7);
  ctx.fillStyle = '#0d5a66';
  rr(ctx, torX + 24, torY - 4, 54, 20, 8); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = '#cfd8de';
  for (let i = 0; i < 6; i += 1) {
    ctx.fillRect(torX + 25, torY + 26 + i * 17, 5, 8);
    ctx.fillRect(torX + torW - 30, torY + 26 + i * 17, 5, 8);
  }
  panel(ctx, torX + torW - 30, torY + 52, 26, 24, 6, '#0d5a66');
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.ellipse(torX + torW - 16, torY + 50, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8; ctx.stroke();
  // Belt with gold buckle and a spare hook clipped on.
  const [beltX, beltY] = L(-50, hipY - 12);
  block(ctx, beltX, beltY, 104, 20, 7, '#5a4030', 8);
  panel(ctx, beltX + 40, beltY + 2, 24, 16, 4, '#e8a81c');
  ctx.strokeStyle = '#cfd8de'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(beltX + 88, beltY + 26, 8, Math.PI * 0.1, Math.PI * 1.35); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(beltX + 96, beltY + 20); ctx.lineTo(beltX + 96, beltY + 10); ctx.stroke();

  // Arms to the rod grips (or raised / holding the title trout).
  const pose = rodPose(world);
  const toLocal = (p) => [(p.x - x) / es, (p.y - y) / es];
  let handBack; let handFront;
  if (heroPose) { handBack = L(-58, -372); handFront = L(70, -402); }
  else if (celebrating) { handBack = L(-62, -402); handFront = L(62, -414); }
  else { handBack = toLocal(pose.butt); handFront = toLocal(pose.grip); }
  const shoulderBack = L(-34, -310);
  const shoulderFront = L(40, -306);
  const elbowBack = [(shoulderBack[0] + handBack[0]) / 2 - 18, (shoulderBack[1] + handBack[1]) / 2 + 36];
  const elbowFront = [(shoulderFront[0] + handFront[0]) / 2 + 10, (shoulderFront[1] + handFront[1]) / 2 + 44];
  limbBlock(ctx, ...shoulderBack, ...elbowBack, 40, '#0f6270');
  limbBlock(ctx, ...elbowBack, ...handBack, 32, '#c97e4e');
  limbBlock(ctx, ...shoulderFront, ...elbowFront, 42, '#12707e');
  limbBlock(ctx, ...elbowFront, ...handFront, 33, '#d68a55');
  // Fishing gloves on both hands.
  mitt(ctx, handBack[0], handBack[1], 32, '#b8642e');
  mitt(ctx, handFront[0], handFront[1], 33, '#c96e34');
  if (heroPose) {
    const trout = SPECIES.find((s) => s.id === 'trout');
    drawFish(ctx, trout, handFront[0] + 56, handFront[1] + 72, 176, { angle: 1.25, thrash: t * 0.7 });
  }

  const [headX, headY] = L(14, -368);
  const mood = fighting && tension > 0.5 ? 'grit' : (celebrating || heroPose) ? 'cheer' : 'grin';
  coleHead(ctx, headX, headY, mood, t);
  ctx.restore();
}

/** Cole's portrait bust for the hero card. */
export function drawColePortrait(ctx, x, y, scale = 1) {
  if (spriteReady('cole-idle')) {
    drawSpriteFigure(ctx, 'cole-idle', x, y + 78 * scale, 156 * scale);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  block(ctx, -54, -6, 108, 84, 16, '#f07818', 9);
  block(ctx, -57, -2, 36, 80, 12, '#12707e', 6);
  block(ctx, 21, -2, 36, 80, 12, '#12707e', 6);
  ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7, 16); ctx.lineTo(-11, 42); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, 16); ctx.lineTo(13, 42); ctx.stroke();
  coleHead(ctx, 2, -52, 'cheer', 0);
  ctx.restore();
}

// ---- CAPTAIN MARLOWE ---------------------------------------------------------

/** Captain Marlowe's blocky head: white beard, captain hat. (hx, hy) is centre. */
function marloweHead(ctx, hx, hy, scale = 1) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(scale, scale);
  const W = 82; const H = 78;
  block(ctx, -W / 2, -H / 2, W, H, 19, '#e8b088', 9);
  // The great white beard: a chunky block with strand grooves and a moustache.
  ctx.fillStyle = '#eef1f4';
  ctx.beginPath();
  ctx.moveTo(-38, -14);
  ctx.quadraticCurveTo(-44, 34, -20, 62);
  ctx.quadraticCurveTo(0, 78, 20, 62);
  ctx.quadraticCurveTo(44, 34, 38, -14);
  ctx.quadraticCurveTo(20, 8, 0, 8);
  ctx.quadraticCurveTo(-20, 8, -38, -14);
  ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(150,162,175,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const bx of [-24, -12, 0, 12, 24]) {
    ctx.beginPath();
    ctx.moveTo(bx, 14);
    ctx.quadraticCurveTo(bx + 3, 40, bx - 2, 60 - Math.abs(bx) * 0.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#f7fafc';
  rr(ctx, -24, 2, 48, 15, 7.5); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2; ctx.stroke();
  // Nose, rosy cheeks, kind eyes under white brows (faces left, toward Cole).
  ctx.fillStyle = '#dd9c6e';
  rr(ctx, -38, -8, 14, 12, 5); ctx.fill();
  ctx.fillStyle = 'rgba(240,140,130,0.55)';
  ctx.beginPath(); ctx.ellipse(-20, 2, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(22, 2, 8, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  for (const ex of [-18, 16]) {
    ctx.fillStyle = '#fff';
    rr(ctx, ex - 8, -20, 16, 19, 7); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath(); ctx.arc(ex - 3, -11, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex - 1.4, -13, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#eef1f4'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-27, -27); ctx.quadraticCurveTo(-18, -32, -9, -27); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -27); ctx.quadraticCurveTo(16, -32, 25, -27); ctx.stroke();
  // Captain hat: white crown block, navy band, brim, gold anchor badge.
  block(ctx, -42, -72, 84, 38, 15, '#f4f6f8', 9);
  ctx.fillStyle = '#1d2c4a';
  rr(ctx, -42, -46, 84, 15, 6); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4; ctx.stroke();
  block(ctx, -58, -36, 44, 11, 5.5, '#16223c', 5);
  ctx.strokeStyle = '#e8a81c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -66); ctx.lineTo(-14, -50);
  ctx.moveTo(-21, -60); ctx.lineTo(-7, -60);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(-14, -55, 8.5, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.beginPath(); ctx.arc(-14, -69, 3.6, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/** A little brass lantern with a warm glow, hung at Marlowe's hip. */
function lantern(ctx, x, y) {
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 34);
  glow.addColorStop(0, 'rgba(255,196,86,0.5)');
  glow.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y - 22, 7, Math.PI, Math.PI * 2); ctx.stroke();
  block(ctx, x - 13, y - 18, 26, 34, 6, '#8a6a34', 4);
  ctx.fillStyle = '#ffd76a';
  rr(ctx, x - 8, y - 12, 16, 22, 4); ctx.fill();
  ctx.fillStyle = '#fff3c8';
  ctx.beginPath(); ctx.ellipse(x, y - 1, 4.4, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6d5226';
  rr(ctx, x - 14, y - 21, 28, 6, 3); ctx.fill();
  rr(ctx, x - 14, y + 13, 28, 6, 3); ctx.fill();
}

/** CAPTAIN MARLOWE seated in his rowboat, rod in hand, watching Cole's line. */
export function drawMarlowe(ctx, world, x, y, scale = 1, opts = {}) {
  const t0 = (world && world.time) || 0;
  if (spriteReady('marlowe-boat')) {
    const bobY = Math.sin(t0 * 1.1) * 2.4;
    const hand = drawSpriteFigure(ctx, 'marlowe-boat', x, y + 18 + bobY, 288 * scale, {
      rot: Math.sin(t0 * 0.9) * 0.012,
      squash: 1 + Math.sin(t0 * 1.5) * 0.008,
      shadow: false,
      clipBottomY: opts.clipBottomY ?? null,
    });
    return { handA: hand || { x: x - 64 * scale, y: y - 96 * scale } };
  }
  const t = t0;
  const bob = Math.sin(t * 1.1) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  const sway = Math.sin(t * 0.9) * 3;
  // Seated waders block + boot.
  block(ctx, -40, -66, 88, 66, 14, '#3d4a3a', 9);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, -40, -66, 88, 12, 6); ctx.fill();
  boot(ctx, 40, 2);
  // Flannel torso block with plaid lines.
  block(ctx, -44 + sway, -152, 92, 96, 16, '#7a4a3a', 10);
  ctx.strokeStyle = 'rgba(60,32,24,0.45)'; ctx.lineWidth = 5;
  for (const px of [-24, 0, 24]) {
    ctx.beginPath(); ctx.moveTo(px + sway, -150); ctx.lineTo(px + sway, -58); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(240,200,160,0.35)'; ctx.lineWidth = 3;
  for (const py of [-128, -104, -80]) {
    ctx.beginPath(); ctx.moveTo(-42 + sway, py); ctx.lineTo(46 + sway, py); ctx.stroke();
  }
  // Khaki tackle apron: bib, straps, four flap pockets, lure pins.
  block(ctx, -30 + sway, -146, 64, 94, 10, '#b8a678', 7);
  ctx.fillStyle = '#a08c5e';
  rr(ctx, -30 + sway, -146, 64, 12, 5); ctx.fill();
  for (const [px, py] of [[-24, -118], [6, -118], [-24, -86], [6, -86]]) {
    panel(ctx, px + sway, py, 26, 24, 6, '#c2b184');
    ctx.fillStyle = '#a08c5e';
    rr(ctx, px + sway, py, 26, 8, 4); ctx.fill();
  }
  for (const [lx, ly, col] of [[-16, -128, '#e84a3a'], [14, -130, '#ffd76a'], [-2, -96, '#5db8ff']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(lx + sway, ly, 9, 4.6, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = '#cfd8de'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(lx + sway + 7, ly + 6, 4.4, Math.PI * 0.1, Math.PI * 1.3); ctx.stroke();
  }
  lantern(ctx, 52 + sway, -64);
  // Arms forward to his rod, blocky sleeves and mitts.
  const handA = [-64 + sway, -96];
  const handB = [-34 + sway, -84];
  limbBlock(ctx, -30 + sway, -138, -54 + sway, -108, 34, '#6d4032');
  limbBlock(ctx, -54 + sway, -108, ...handA, 27, '#e8b088');
  limbBlock(ctx, 34 + sway, -136, 4 + sway, -104, 34, '#7a4a3a');
  limbBlock(ctx, 4 + sway, -104, ...handB, 27, '#e8b088');
  mitt(ctx, handA[0], handA[1], 27, '#e8b088');
  mitt(ctx, handB[0], handB[1], 27, '#e8b088');
  marloweHead(ctx, 2 + sway, -182, 1);
  ctx.restore();
  return { handA: { x: x + (-64 + sway) * scale, y: y + bob - 96 * scale } };
}

/** Marlowe's portrait bust for the gear shop. */
export function drawMarlowePortrait(ctx, x, y, scale = 1) {
  if (spriteReady('marlowe-shop')) {
    drawSpriteFigure(ctx, 'marlowe-shop', x, y + 84 * scale, 172 * scale);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  block(ctx, -58, -8, 116, 88, 16, '#7a4a3a', 9);
  ctx.strokeStyle = 'rgba(60,32,24,0.45)'; ctx.lineWidth = 5;
  for (const px of [-36, 36]) {
    ctx.beginPath(); ctx.moveTo(px, -6); ctx.lineTo(px, 78); ctx.stroke();
  }
  block(ctx, -34, -14, 68, 94, 10, '#b8a678', 7);
  panel(ctx, -26, 22, 24, 22, 6, '#c2b184');
  panel(ctx, 2, 22, 24, 22, 6, '#c2b184');
  ctx.fillStyle = '#e84a3a';
  ctx.beginPath(); ctx.ellipse(-14, 8, 9, 4.6, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8; ctx.stroke();
  lantern(ctx, 62, 52);
  marloweHead(ctx, 0, -38, 0.92);
  ctx.restore();
}

// ---- VEX ---------------------------------------------------------------------

/** VEX: purple hoodie, sunglasses, gold chain, arms crossed. Title and results. */
export function drawVex(ctx, x, y, scale = 1, mood = 'smirk') {
  // 'fishing' / 'idle' / 'smirk' all use the actively-fishing pier sprite.
  const vexSprite = mood === 'win' ? 'vex-win' : mood === 'lose' ? 'vex-lose' : 'vex-idle';
  if (spriteReady(vexSprite)) {
    // No world clock here; performance time drives the idle sway / win bounce.
    const t = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
    const dy = mood === 'win' ? -Math.abs(Math.sin(t * 6)) * 8 : Math.sin(t * 1.6) * 1.4;
    drawSpriteFigure(ctx, vexSprite, x, y + dy, 430 * scale,
      { rot: Math.sin(t * 1.1) * 0.01, squash: 1 + Math.sin(t * 1.6) * 0.009 });
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-scale, scale); // faces left, toward Cole
  ctx.fillStyle = 'rgba(10,20,28,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 5, 86, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Dark jeans blocks with cuffs, chunky purple sneakers.
  limbBlock(ctx, -12, -202, -34, -106, 44, '#2c2c3c');
  limbBlock(ctx, -34, -106, -44, -26, 36, '#262633');
  ctx.fillStyle = '#3d3d52';
  rr(ctx, -62, -52, 38, 16, 6); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.6; ctx.stroke();
  sneaker(ctx, -44, 0, '#7a3ae8');
  limbBlock(ctx, 16, -202, 34, -106, 46, '#333344');
  limbBlock(ctx, 34, -106, 46, -26, 37, '#2c2c3c');
  ctx.fillStyle = '#45455e';
  rr(ctx, 26, -52, 38, 16, 6); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.6; ctx.stroke();
  sneaker(ctx, 46, 0, '#8a4af0');
  // Hood lump behind the neck, then the hoodie torso block.
  block(ctx, -58, -338, 40, 62, 16, '#5a2ea6', 8);
  block(ctx, -50, -336, 104, 142, 17, '#6d3ac2', 11);
  // Ribbed hem + kangaroo pocket with stitching.
  ctx.fillStyle = '#5a2ea6';
  rr(ctx, -50, -216, 104, 20, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(30,16,60,0.5)'; ctx.lineWidth = 2.6;
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath(); ctx.moveTo(-40 + i * 11, -214); ctx.lineTo(-40 + i * 11, -198); ctx.stroke();
  }
  panel(ctx, -34, -262, 72, 44, 10, '#6334b4');
  ctx.fillStyle = '#5a2ea6';
  rr(ctx, -34, -262, 16, 30, 7); ctx.fill();
  rr(ctx, 22, -262, 16, 30, 7); ctx.fill();
  // Drawstrings with gold aglets.
  ctx.strokeStyle = '#e8e2f4'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, -326); ctx.lineTo(-15, -288); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -326); ctx.lineTo(19, -290); ctx.stroke();
  ctx.fillStyle = '#e8a81c';
  ctx.beginPath(); ctx.arc(-15, -285, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(19, -287, 4.4, 0, Math.PI * 2); ctx.fill();
  // Gold chain: linked beads and a hook pendant.
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI * (0.14 + (i / 10) * 0.72);
    const cx = 2 + Math.cos(a) * 27;
    const cy = -340 + Math.sin(a) * 27;
    ctx.fillStyle = i % 2 ? '#f2c14e' : '#e8a81c';
    ctx.beginPath(); ctx.arc(cx, cy, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,10,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.strokeStyle = '#e8a81c'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(2, -306, 9, Math.PI * 0.1, Math.PI * 1.45); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11, -312); ctx.lineTo(11, -322); ctx.stroke();
  // Arms crossed, unimpressed: two diagonal blocks, mitts tucked at the ends.
  limbBlock(ctx, -42, -318, 26, -256, 40, '#5a2ea6');
  limbBlock(ctx, 48, -316, -20, -248, 40, '#6334b4');
  mitt(ctx, 34, -250, 28, '#a86a42');
  mitt(ctx, -28, -242, 28, '#a86a42');
  // Head block: spiky hair, sunglasses with shine, smirk.
  const headX = 6; const headY = -376;
  const W = 86; const H = 80;
  block(ctx, headX - W / 2 - 9, headY - 4, 15, 23, 6, '#96603a', 4);
  block(ctx, headX - W / 2, headY - H / 2, W, H, 19, '#a86a42', 10);
  // Spiky hair: a neat row of swept blocks.
  ctx.fillStyle = '#14161c';
  const spikes = [[-40, 26], [-24, 38], [-6, 44], [13, 40], [30, 30]];
  for (const [sx, sh] of spikes) {
    ctx.beginPath();
    ctx.moveTo(headX + sx - 11, headY - H / 2 + 12);
    ctx.lineTo(headX + sx + 4, headY - H / 2 + 12 - sh);
    ctx.lineTo(headX + sx + 15, headY - H / 2 + 12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4; ctx.stroke();
  }
  rr(ctx, headX - W / 2 - 2, headY - H / 2 + 2, W + 4, 20, 9); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = 'rgba(120,90,220,0.55)';
  rr(ctx, headX - 30, headY - H / 2 + 6, 44, 7, 3.5); ctx.fill();
  // Sunglasses: two lenses, bridge, temple arm, shine streaks.
  for (const lx of [-34, 8]) {
    ctx.fillStyle = '#0c0e12';
    rr(ctx, headX + lx, headY - 16, 38, 24, 9); ctx.fill();
    ctx.strokeStyle = '#e8a81c'; ctx.lineWidth = 2.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headX + lx + 8, headY + 3);
    ctx.lineTo(headX + lx + 20, headY - 12);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(headX + lx + 18, headY + 4);
    ctx.lineTo(headX + lx + 27, headY - 8);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e8a81c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(headX + 4, headY - 10); ctx.lineTo(headX + 8, headY - 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(headX - 34, headY - 10); ctx.lineTo(headX - 46, headY - 13); ctx.stroke();
  // Nose + mouth by mood.
  ctx.fillStyle = '#96603a';
  rr(ctx, headX + 2, headY + 12, 11, 9, 4); ctx.fill();
  ctx.strokeStyle = '#5e3620'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'lose') ctx.arc(headX + 12, headY + 38, 11, Math.PI * 1.15, Math.PI * 1.85);
  else if (mood === 'win') ctx.arc(headX + 10, headY + 22, 14, 0.2, Math.PI * 0.75);
  else { ctx.moveTo(headX - 2, headY + 30); ctx.quadraticCurveTo(headX + 16, headY + 26, headX + 27, headY + 17); }
  ctx.stroke();
  ctx.restore();
}
