// HUD, Fish It lesson: numbers, not labels. One top bar carries spot, clock,
// the big LUCK +X% stack, coins, worth vs Vex, rainbow counter and weather.
// The cast luck meter (Miss-Good-Amazing-Perfect) sits bottom-centre while
// charging; the fight track is slim on the right. Nothing labels the water.
// Also the shared panel/button kit the screens use.
import { VIEW, clockLabel } from './config.js';
import { TRACK } from './world.js';
import { RARITY, CAST_ZONES, castZoneAt, fishArtSpecies } from './species.js';
import { drawFish } from './fish-art.js';

export const INK = '#10222e';
export const PAPER = '#fff6e3';
export const GOLD = '#ffb703';

export function panel(ctx, x, y, w, h, r = 14, fill = 'rgba(13,34,52,0.88)', stroke = 'rgba(255,246,227,0.18)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke();
}

export function pillButton(ctx, ui, x, y, w, h, label, action, opts = {}) {
  const { color = '#2a9db8', selected = false, fontSize = 24, align = 'center' } = opts;
  const hover = ui.mouse && ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
  ctx.fillStyle = hover && !selected ? shade(color, 18) : color;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(14, h / 2)); ctx.fill();
  ctx.strokeStyle = selected ? '#fff3c4' : 'rgba(10,26,40,0.5)';
  ctx.lineWidth = selected ? 3.4 : 1.8;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${fontSize}px "Arial Black", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(label, align === 'left' ? x + 22 : x + w / 2, y + h / 2 + fontSize * 0.36);
  if (action) ui.buttons.push({ x, y, w, h, action });
  return hover;
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

export function statBar(ctx, x, y, w, frac, color, label, valueText) {
  ctx.fillStyle = PAPER;
  ctx.font = '800 15px Arial, sans-serif';
  ctx.textAlign = 'left';
  if (label) ctx.fillText(label, x, y - 5);
  if (valueText) {
    ctx.textAlign = 'right';
    ctx.fillText(valueText, x + w, y - 5);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = 'rgba(8,22,34,0.75)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 12, 6); ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 4) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, y, fw, 12, 6); ctx.fill();
  }
}

export function drawStars(ctx, cx, y, count, size = 15) {
  for (let i = 0; i < 5; i += 1) {
    const x = cx + (i - 2) * (size * 2.25);
    ctx.fillStyle = i < count ? GOLD : 'rgba(255,246,227,0.22)';
    ctx.strokeStyle = i < count ? '#9a6a08' : 'rgba(255,246,227,0.35)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let k = 0; k < 10; k += 1) {
      const ang = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      const rad = k % 2 === 0 ? size : size * 0.46;
      const px = x + Math.cos(ang) * rad;
      const py = y + Math.sin(ang) * rad;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

/** Rainbow gradient fill for Secret-tier text/banners. */
export function rainbowGradient(ctx, x, w) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  ['#ff5d5d', '#ffb703', '#7dd87d', '#5db8ff', '#c77dff', '#ff7ad9']
    .forEach((c, i, arr) => g.addColorStop(i / (arr.length - 1), c));
  return g;
}

// Small lake map: spot dots are buttons (click to move, 20 game-minutes).
// No shadow blips — the water keeps its secrets.
function lakeMap(ctx, world, ui) {
  const x = 14; const y = 66; const w = 118; const h = 90;
  panel(ctx, x, y, w, h, 12, 'rgba(13,34,52,0.72)');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 9); ctx.clip();
  ctx.fillStyle = '#1d5a3a';
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
  ctx.fillStyle = '#2e9ec4';
  ctx.beginPath();
  ctx.moveTo(x + 36, y + 16);
  ctx.bezierCurveTo(x + 66, y + 6, x + 98, y + 18, x + 102, y + 42);
  ctx.bezierCurveTo(x + 106, y + 68, x + 82, y + 84, x + 58, y + 84);
  ctx.bezierCurveTo(x + 34, y + 84, x + 18, y + 70, x + 20, y + 48);
  ctx.bezierCurveTo(x + 22, y + 30, x + 26, y + 20, x + 36, y + 16);
  ctx.fill();
  const marks = [[40, 72], [88, 30], [96, 70]];
  marks.forEach(([mx, my], i) => {
    const active = (world.phase === 'title' ? i === world.menu.spot : i === world.spotIndex);
    ctx.fillStyle = active ? GOLD : '#fff';
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x + mx, y + my, active ? 6.4 : 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '900 8.5px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + mx, y + my + 3);
  });
  const c = world.cast;
  if (world.phase === 'play' && (c.state === 'idle' || c.state === 'charging')) {
    const aim = c.aimPoint;
    const mx = x + 24 + ((aim.x - 500) / 752) * 76;
    const my = y + 16 + ((aim.y - 382) / 332) * 60;
    ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(mx, my, 5.6 + Math.sin(world.time * 5) * 1.2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  if (ui && world.phase === 'play' && world.cast.state === 'idle') {
    const marks2 = [[40, 72], [88, 30], [96, 70]];
    marks2.forEach(([mx, my], i) => {
      if (i !== world.spotIndex) {
        ui.buttons.push({ x: x + mx - 13, y: y + my - 13, w: 26, h: 26, action: `spot:${i}` });
      }
    });
  }
}

// The one top bar: spot, clock, LUCK +X% big, weather/rainbow, worth vs Vex,
// coins. Segments left to right; nothing else floats at the top.
function topBar(ctx, world) {
  const h = 52;
  ctx.fillStyle = 'rgba(10,26,40,0.84)';
  ctx.fillRect(0, 0, VIEW.width, h);
  ctx.fillStyle = 'rgba(255,215,106,0.35)';
  ctx.fillRect(0, h, VIEW.width, 1.6);
  const midY = h / 2 + 6;
  ctx.textAlign = 'left';

  ctx.font = '900 18px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#fff';
  const spotName = world.spot().name.toUpperCase();
  ctx.fillText(spotName, 18, midY);
  let x = 18 + ctx.measureText(spotName).width + 14;
  ctx.font = '800 16px Arial, sans-serif';
  ctx.fillStyle = '#9fc4d4';
  const dayClock = `DAY ${world.day} · ${clockLabel(world.clockMin)}`;
  ctx.fillText(dayClock, x, midY);
  x += ctx.measureText(dayClock).width + 24;

  // The big number: total stacked luck right now.
  const luck = world.luckBreakdown().total;
  const luckText = `LUCK +${luck}%`;
  ctx.font = '900 24px "Arial Black", Arial, sans-serif';
  const lw = ctx.measureText(luckText).width;
  if (world.rainbowCast) ctx.fillStyle = rainbowGradient(ctx, x, lw);
  else ctx.fillStyle = luck >= 300 ? '#ffd23a' : luck >= 100 ? '#7dd87d' : PAPER;
  ctx.fillText(luckText, x, midY + 2);
  x += lw + 18;

  ctx.font = '800 14.5px Arial, sans-serif';
  const flags = [];
  if (world.rain) flags.push(['RAIN +25%', '#5db8ff']);
  if (world.golden()) flags.push(['GOLDEN HOUR', '#ffd76a']);
  if (world.gear.potionCasts > 0) flags.push([`POTION x${world.gear.potionCasts}`, '#c77dff']);
  const toRainbow = world.castsToRainbow();
  flags.push(toRainbow === 0
    ? ['NEXT CAST: RAINBOW', '#ff7ad9']
    : [`RAINBOW IN ${toRainbow}`, 'rgba(255,246,227,0.6)']);
  for (const [text, color] of flags) {
    ctx.fillStyle = color;
    ctx.fillText(text, x, midY);
    x += ctx.measureText(text).width + 16;
  }

  // Right side: coins + catch count.
  ctx.textAlign = 'right';
  ctx.font = '900 18px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#ffd76a';
  const coins = `${world.coins} COINS`;
  ctx.fillText(coins, VIEW.width - 18, midY);
  const coinsW = ctx.measureText(coins).width;
  ctx.fillStyle = '#7dd87d';
  const caught = `${world.caught} FISH`;
  ctx.fillText(caught, VIEW.width - 18 - coinsW - 22, midY);
  const rightEdge = VIEW.width - 18 - coinsW - 22 - ctx.measureText(caught).width - 26;

  // Centre-right: worth vs Vex, both live numbers.
  if (world.settings && world.settings.mode === 0 && world.phase === 'play') {
    const worth = Math.max(0, world.totalWorth());
    const vex = world.vexScore;
    const bw = Math.min(280, rightEdge - x - 10);
    if (bw > 130) {
      const bx = x + (rightEdge - x - bw) / 2;
      ctx.textAlign = 'center';
      ctx.font = '800 14.5px Arial, sans-serif';
      ctx.fillStyle = PAPER;
      ctx.fillText(`WORTH ${worth}  vs  VEX ${vex} (LUCK +${world.vexLuck}%)`, bx + bw / 2, 22);
      const total = Math.max(1, worth + vex);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.roundRect(bx, 30, bw, 8, 4); ctx.fill();
      const fw = (worth / total) * bw;
      if (fw > 3) {
        ctx.fillStyle = worth >= vex ? '#ffd23a' : '#58c94e';
        ctx.beginPath(); ctx.roundRect(bx, 30, fw, 8, 4); ctx.fill();
      }
      ctx.fillStyle = '#c77dff';
      ctx.beginPath();
      ctx.moveTo(bx + fw, 27); ctx.lineTo(bx + fw + 5, 34);
      ctx.lineTo(bx + fw, 41); ctx.lineTo(bx + fw - 5, 34);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.textAlign = 'left';
}

function banner(ctx, world) {
  const b = world.banner;
  if (!b) return;
  const inP = Math.min(1, b.t / 0.22);
  const outP = Math.min(1, Math.max(0, (b.dur - b.t) / 0.3));
  const scale = (0.82 + 0.18 * (1 - Math.pow(1 - inP, 3))) * (0.96 + 0.04 * outP);
  const alpha = Math.min(inP * 2, outP * 2, 1);
  let color = {
    bite: '#e8a81c', great: '#e8a81c', bad: '#c8452c', spot: '#12707e', info: '#1d6a94',
  }[b.kind];
  if (!color && b.kind && b.kind.startsWith('rarity')) {
    color = RARITY[Number(b.kind.slice(6))]?.color || '#e8a81c';
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(VIEW.width / 2, 132);
  ctx.scale(scale, scale);
  ctx.font = '900 40px "Arial Black", Arial, sans-serif';
  const tw = ctx.measureText(b.text).width;
  const w = Math.max(340, tw + 84);
  const h = 62;
  ctx.fillStyle = b.kind === 'rainbow' ? rainbowGradient(ctx, -w / 2, w) : (color || '#e8a81c');
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(10,26,40,0.55)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText(b.text, 0, 15);
  if (b.sub) {
    ctx.font = '800 17px Arial, sans-serif';
    const sw = ctx.measureText(b.sub).width + 36;
    ctx.fillStyle = 'rgba(10,26,40,0.85)';
    ctx.beginPath(); ctx.roundRect(-sw / 2, h / 2 + 7, sw, 30, 15); ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.fillText(b.sub, 0, h / 2 + 28);
  }
  ctx.restore();
}

// Vex's catches toast under the top bar, rarity-colored — pressure, readable.
function vexToast(ctx, world) {
  const v = world.vexBanner;
  if (!v || world.phase !== 'play') return;
  const alpha = Math.min(1, v.t / 0.25, Math.max(0, (v.dur - v.t) / 0.4));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 15.5px Arial, sans-serif';
  const w = ctx.measureText(v.text).width + 44;
  const x = VIEW.width - w - 16; const y = 62;
  ctx.fillStyle = 'rgba(26,16,44,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 32, 16); ctx.fill();
  ctx.strokeStyle = v.rarity >= 6 ? rainbowGradient(ctx, x, w) : v.color;
  ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.textAlign = 'center';
  ctx.fillText(v.text, x + w / 2, y + 21);
  ctx.restore();
}

function tipBubble(ctx, world) {
  const tip = world.tip;
  if (!tip || world.phase !== 'play') return;
  if (world.cast.state === 'fight' || world.cast.state === 'lift') return;
  const alpha = Math.min(1, tip.t / 0.25, Math.max(0, (tip.dur - tip.t) / 0.4));
  const x = 14; const y = 168; const w = 266;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '700 15.5px Arial, sans-serif';
  const words = tip.text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > w - 30 && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  const h = 34 + lines.length * 21;
  ctx.fillStyle = 'rgba(255,250,238,0.95)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(138,106,58,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a5a18';
  ctx.font = '900 12.5px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAPTAIN MARLOWE', x + 15, y + 21);
  ctx.fillStyle = INK;
  ctx.font = '700 15.5px Arial, sans-serif';
  lines.forEach((l, i) => ctx.fillText(l, x + 15, y + 44 + i * 21));
  ctx.restore();
}

// The cast luck meter: zones Miss-Good-Amazing-Perfect-Amazing-Good-Miss,
// marker ping-pongs; release sets the cast's luck bonus.
function castMeter(ctx, world) {
  const c = world.cast;
  if (c.state !== 'charging') return;
  const x = 380; const y = 716; const w = 520; const h = 22;
  const zone = castZoneAt(c.marker);
  ctx.fillStyle = 'rgba(10,26,40,0.85)';
  ctx.beginPath(); ctx.roundRect(x - 16, y - 44, w + 32, h + 58, 14); ctx.fill();
  ctx.strokeStyle = world.castsToRainbow() === 0
    ? rainbowGradient(ctx, x, w) : 'rgba(255,246,227,0.25)';
  ctx.lineWidth = 2.2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 16px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = zone.color;
  ctx.fillText(
    `${zone.name} +${zone.bonus}% LUCK — RELEASE!`,
    x + w / 2, y - 14,
  );
  let zx = x;
  for (const z of CAST_ZONES) {
    const zw = (z.upTo - (CAST_ZONES[CAST_ZONES.indexOf(z) - 1]?.upTo || 0)) * w;
    const clamped = Math.min(zw, x + w - zx);
    if (clamped > 0) {
      ctx.fillStyle = z === zone ? z.color : `${z.color}55`;
      ctx.fillRect(zx, y, clamped, h);
    }
    zx += zw;
  }
  ctx.strokeStyle = 'rgba(10,26,40,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.stroke();
  // Zone labels under the bar.
  ctx.font = '900 10px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,246,227,0.85)';
  const labels = [['MISS', 0.08], ['GOOD', 0.25], ['AMAZING', 0.39], ['PERFECT', 0.5],
    ['AMAZING', 0.61], ['GOOD', 0.75], ['MISS', 0.92]];
  for (const [text, at] of labels) ctx.fillText(text, x + w * at, y + h + 14);
  // Marker.
  const mx = x + w * c.marker;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(mx, y - 6); ctx.lineTo(mx - 8, y - 16); ctx.lineTo(mx + 8, y - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 2, y - 4, 4, h + 8);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  ctx.strokeRect(mx - 2, y - 4, 4, h + 8);
}

/** The fight: slim vertical track, fish icon, catch and snap meters. */
function fightTrack(ctx, world) {
  const c = world.cast;
  if ((c.state !== 'fight' && c.state !== 'lift') || !c.fight) return;
  const f = c.fight;
  const { x, y, w, h } = TRACK;
  const tier = RARITY[f.fish.species.rarity];
  panel(ctx, x - 34, y - 42, w + 68, h + 74, 16, 'rgba(13,34,52,0.86)');
  ctx.font = '900 12px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  // Rarity is the tell during the fight; the species waits for the reveal.
  ctx.fillStyle = tier.rainbow ? rainbowGradient(ctx, x - 30, w + 60) : tier.color;
  ctx.fillText(`${tier.name.toUpperCase()} FISH ON`, x + w / 2, y - 18);
  const bed = ctx.createLinearGradient(0, y, 0, y + h);
  bed.addColorStop(0, '#1d6a94');
  bed.addColorStop(1, '#0e3a52');
  ctx.fillStyle = bed;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  const barH = world.barHeightPx();
  const barY = y + h - f.barY * h - barH / 2;
  ctx.fillStyle = f.inBar ? 'rgba(255,210,58,0.85)' : 'rgba(88,201,78,0.72)';
  ctx.beginPath(); ctx.roundRect(x - 4, barY, w + 8, barH, 10); ctx.fill();
  ctx.strokeStyle = f.inBar ? '#fff3c4' : 'rgba(20,60,30,0.6)';
  ctx.lineWidth = 2.6; ctx.stroke();
  const fishY = y + h - f.fishY * h;
  const shake = (f.dartPhase === 'telegraph' || f.surge.phase === 'telegraph')
    ? Math.sin(world.time * 42) * 3.4 : 0;
  if (f.surge.golden && f.surge.phase !== 'none') {
    ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(x + w / 2 + shake, fishY, 29 + Math.sin(world.time * 8) * 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  drawFish(ctx, fishArtSpecies(f.fish), x + w / 2 + shake, fishY, 46,
    { flip: true, thrash: world.time * 2.2, silhouette: f.fish.species.rarity >= 4 });
  if (f.surge.phase === 'telegraph') {
    ctx.font = '900 23px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = f.surge.golden ? '#ffd23a' : '#ff8a5a';
    ctx.fillText('!', x + w / 2, fishY - 30);
  }
  const meter = (mx, frac, color, label) => {
    ctx.fillStyle = 'rgba(8,22,34,0.8)';
    ctx.beginPath(); ctx.roundRect(mx, y, 11, h, 5.5); ctx.fill();
    const fh = Math.max(0, Math.min(1, frac)) * h;
    if (fh > 4) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(mx + 1.5, y + h - fh, 8, fh - 2, 4); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,246,227,0.8)';
    ctx.font = '900 10px Arial, sans-serif';
    ctx.fillText(label, mx + 5.5, y + h + 17);
  };
  meter(x - 22, f.meter, '#58c94e', 'CATCH');
  meter(x + w + 11, f.snap, f.warning && Math.sin(world.time * 14) > 0 ? '#ff2a1a' : '#f0563a', 'SNAP');
  if (f.slackWarn) {
    ctx.font = '900 16px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#5db8ff';
    ctx.fillText('SLACK!', x + w / 2, y + h + 18);
  }
  if (c.state === 'lift' && c.lift) {
    const lx = 430; const ly = 712; const lw = 420; const lh = 24;
    ctx.fillStyle = 'rgba(10,26,40,0.88)';
    ctx.beginPath(); ctx.roundRect(lx - 14, ly - 38, lw + 28, lh + 52, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,183,3,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 17px "Arial Black", Arial, sans-serif';
    ctx.fillText(`LIFT IT — ${f.fish.kg.toFixed(1)} KG`, lx + lw / 2, ly - 12);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(lx, ly, lw, lh, 12); ctx.fill();
    const zw = c.lift.zoneW * lw;
    ctx.fillStyle = '#ffd23a';
    ctx.beginPath(); ctx.roundRect(lx + lw / 2 - zw / 2, ly, zw, lh, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(lx + c.lift.marker * lw, ly + lh / 2, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  }
}

function promptLine(ctx, world) {
  const c = world.cast;
  let text = '';
  if (c.state === 'idle') text = 'Aim anywhere in the water · HOLD SPACE for the luck meter · TAB shop · I index';
  else if (c.state === 'charging') text = 'RELEASE on PERFECT for +150% luck';
  else if (c.state === 'flying') text = world.rainbowCast ? 'RAINBOW CAST — +200% luck on this one' : 'The roll is blind, Cole. Luck decides.';
  else if (c.state === 'snag') text = 'SNAGGED! Alternate A / D to wiggle free';
  else if (c.state === 'work') text = 'TAP SPACE twitch · HOLD retrieve · R recast';
  else if (c.state === 'nibble') text = 'Nibbles... wait for the kerplunk';
  else if (c.state === 'bite') text = 'SPACE — SET THE HOOK!';
  else if (c.state === 'fight') text = 'HOLD SPACE bar up · release it falls · A/D lean · ease off a surge';
  else if (c.state === 'lift') text = 'SPACE in the gold — lift it aboard!';
  if (!text) return;
  ctx.font = '800 15.5px Arial, sans-serif';
  const w = ctx.measureText(text).width + 40;
  const x = (VIEW.width - w) / 2; const y = VIEW.height - 38;
  ctx.fillStyle = 'rgba(10,26,40,0.72)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 29, 14.5); ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, y + 20);
}

function pauseOverlay(ctx, world) {
  if (!world.paused) return;
  ctx.fillStyle = 'rgba(6,16,26,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 460, 308, 360, 176, 18);
  ctx.fillStyle = '#fff';
  ctx.font = '900 40px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, 376);
  ctx.font = '800 17px Arial, sans-serif';
  ctx.fillStyle = PAPER;
  ctx.fillText('ESC — back to the water', VIEW.width / 2, 420);
  ctx.fillText(`Worth ${Math.max(0, world.totalWorth())} vs Vex ${world.vexScore}`, VIEW.width / 2, 450);
}

/** The full in-play HUD. */
export function drawHud(ctx, world, ui) {
  topBar(ctx, world);
  lakeMap(ctx, world, ui);
  vexToast(ctx, world);
  fightTrack(ctx, world);
  castMeter(ctx, world);
  banner(ctx, world);
  tipBubble(ctx, world);
  promptLine(ctx, world);
  pauseOverlay(ctx, world);
}

export { banner as drawBanner, lakeMap as drawLakeMap };
