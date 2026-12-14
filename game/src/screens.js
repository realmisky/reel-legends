// Full screens: the title menu, the reveal card (rarity banner, mutation
// prefix, weight, honest 1-in-X, value counting up, NEW INDEX ENTRY stamp),
// Marlowe's luck shop (rods / bobbers / potion / enchant), the Fish Index
// grid, and day-end results against Vex.
import {
  VIEW, SPOTS, RODS, BOBBERS, POTION, MODES, DIFFICULTIES, START_TIMES, clockLabel,
} from './config.js';
import { RARITY, SPECIES, rarityOf, fishArtSpecies, speciesOdds } from './species.js';
import { drawBackdrop, drawDock } from './scene.js';
import { drawCole, drawMarlowePortrait, drawVex } from './characters.js';
import { drawFish, bodyDepth } from './fish-art.js';
import {
  panel, pillButton, statBar, shade, rainbowGradient, INK, PAPER, GOLD,
} from './hud.js';

function logoWord(ctx, word, cx, y, size, color, tilt) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(tilt);
  ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = size * 0.13;
  ctx.strokeStyle = 'rgba(10,26,40,0.9)';
  ctx.lineJoin = 'round';
  ctx.strokeText(word, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(word, 0, 0);
  ctx.restore();
}

function drawLogo(ctx, world) {
  const bob = Math.sin(world.time * 1.6) * 2.4;
  logoWord(ctx, 'REEL', 640, 92 + bob, 84, '#2ec4b6', -0.02);
  logoWord(ctx, 'LEGENDS', 640, 166 + bob, 76, '#ffb703', 0.012);
  const trout = { body: 'trout', pattern: 'rainbow', colors: ['#3a6a7a', '#e88aa8', '#f4f0e0', '#5a8a9a'] };
  drawFish(ctx, trout, 906, 84 + bob, 62, { angle: -0.45, thrash: world.time * 1.4 });
}

function locationThumb(ctx, spotId, x, y, w, h) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (spotId === 'sunset') {
    g.addColorStop(0, '#7a4a8a'); g.addColorStop(0.52, '#f08a5a');
    g.addColorStop(0.54, '#e8a86a'); g.addColorStop(1, '#2e5a78');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(x + w * 0.44, y + h * 0.52, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d5470';
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.54);
    ctx.quadraticCurveTo(x + w * 0.4, y + h * 0.3, x + w, y + h * 0.54);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d4';
    ctx.fillRect(x + w - 26, y + 18, 10, 34);
    ctx.fillStyle = '#b8452f';
    ctx.fillRect(x + w - 26, y + 28, 10, 8);
    ctx.beginPath();
    ctx.moveTo(x + w - 29, y + 18); ctx.lineTo(x + w - 21, y + 8); ctx.lineTo(x + w - 13, y + 18);
    ctx.closePath(); ctx.fill();
  } else if (spotId === 'misty') {
    g.addColorStop(0, '#a8c4d8'); g.addColorStop(0.55, '#dcebf2');
    g.addColorStop(0.57, '#7aa8bc'); g.addColorStop(1, '#33566e');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#5a7a94';
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.57);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.08, x + w, y + h * 0.57);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,246,250,0.6)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.7, w * 0.55, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.88, w * 0.6, 11, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    g.addColorStop(0, '#7ec3ee'); g.addColorStop(0.36, '#a8ecf4');
    g.addColorStop(0.38, '#2ec4b6'); g.addColorStop(1, '#0e7a8a');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath(); ctx.arc(x + w - 24, y + 18, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,122,89,0.75)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + 20 + i * (w - 40) / 3, y + h - 13, 9, 13, (i - 1.5) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(10,26,40,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
}

const MENU_ITEMS = [
  { label: 'CAST OFF', color: '#f0563a' },
  { label: 'LOCATIONS', color: '#1d9db8' },
  { label: 'GEAR SHOP', color: '#e8a81c' },
  { label: 'FISH INDEX', color: '#8a4af0' },
  { label: 'CONTROLS', color: '#3aa84e' },
];
const SPOT_HINTS = [
  'Bloodmoon Koi at golden hour',
  'Mythic + Secret bias · fast bites',
  'Epic + Legendary bias · current',
];

export function drawTitle(ctx, world, ui) {
  const m = world.menu;
  const pal = drawBackdrop(ctx, world, m.spot, START_TIMES[m.startTime].minutes);
  drawDock(ctx, world, pal);
  drawCole(ctx, world, 376, 756, 0.82, true);
  drawLogo(ctx, world);

  const mx = 28; const my = 216; const mw = 272;
  panel(ctx, mx - 12, my - 16, mw + 24, 5 * 66 + 24, 18, 'rgba(13,34,52,0.82)');
  MENU_ITEMS.forEach((item, i) => {
    pillButton(ctx, ui, mx, my + i * 66, mw, 54, item.label, `menu:${i}`, {
      color: item.color, selected: m.row === i, fontSize: 24,
    });
  });
  ctx.font = '800 15px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,246,227,0.85)';
  const found = Object.keys(world.collection || {}).length;
  ctx.fillText(
    `Index ${found}/${SPECIES.length} species · LUCK +${world.luckBreakdown().total}%`,
    mx + 58, my + 5 * 66 + 44,
  );

  const lx = 572; const ly = 216; const lw = 392; const lh = 408;
  panel(ctx, lx, ly, lw, lh, 18, 'rgba(13,34,52,0.82)');
  ctx.fillStyle = '#fff';
  ctx.font = '900 24px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LOCATIONS', lx + lw / 2, ly + 38);
  SPOTS.forEach((spot, i) => {
    const cy = ly + 54 + i * 118;
    const selected = m.spot === i;
    ctx.fillStyle = selected ? '#fff3d6' : 'rgba(244,236,216,0.92)';
    ctx.beginPath(); ctx.roundRect(lx + 16, cy, lw - 32, 106, 13); ctx.fill();
    ctx.strokeStyle = selected ? GOLD : 'rgba(90,70,40,0.35)';
    ctx.lineWidth = selected ? 4 : 2;
    ctx.stroke();
    locationThumb(ctx, spot.id, lx + 28, cy + 12, 104, 82);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = '900 20px "Arial Black", Arial, sans-serif';
    ctx.fillText(spot.name.toUpperCase(), lx + 148, cy + 42);
    ctx.font = '700 14px Arial, sans-serif';
    ctx.fillStyle = '#4a5a66';
    ctx.fillText(spot.tag, lx + 148, cy + 66);
    ctx.font = 'italic 700 12.5px Arial, sans-serif';
    ctx.fillStyle = '#a86a18';
    ctx.fillText(SPOT_HINTS[i], lx + 148, cy + 88);
    if (selected) {
      ctx.fillStyle = '#3aa84e';
      ctx.beginPath(); ctx.arc(lx + lw - 38, cy + 26, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.8; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx + lw - 44, cy + 26);
      ctx.lineTo(lx + lw - 40, cy + 31);
      ctx.lineTo(lx + lw - 31, cy + 20);
      ctx.stroke();
    }
    ui.buttons.push({ x: lx + 16, y: cy, w: lw - 32, h: 106, action: `loc:${i}` });
  });

  const sx = 992; const sy = 216; const sw = 260;
  panel(ctx, sx, sy, sw, 264, 16, 'rgba(13,34,52,0.82)');
  ctx.fillStyle = PAPER;
  ctx.font = '900 16px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DAY SETUP', sx + sw / 2, sy + 30);
  const cyclers = [
    { row: 5, label: 'MODE', value: MODES[m.mode].name },
    { row: 6, label: 'DIFFICULTY', value: DIFFICULTIES[m.difficulty].name },
    { row: 7, label: 'START', value: START_TIMES[m.startTime].name },
  ];
  cyclers.forEach((cyc, i) => {
    const cy = sy + 46 + i * 42;
    const selected = m.row === cyc.row;
    ctx.fillStyle = selected ? 'rgba(255,215,106,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(sx + 12, cy, sw - 24, 36, 10); ctx.fill();
    if (selected) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.stroke(); }
    ctx.textAlign = 'left';
    ctx.font = '800 12.5px Arial, sans-serif';
    ctx.fillStyle = '#9fc4d4';
    ctx.fillText(cyc.label, sx + 22, cy + 23);
    ctx.textAlign = 'right';
    ctx.font = '900 15px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`‹ ${cyc.value} ›`, sx + sw - 20, cy + 24);
    ui.buttons.push({ x: sx + 12, y: cy, w: sw - 24, h: 36, action: `menu:${cyc.row}` });
  });
  ctx.font = '800 14.5px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,246,227,0.8)';
  ctx.fillText('Blind roll · stack LUCK', sx + sw / 2, sy + 206);
  ctx.fillText('Chase the 1-in-1,000', sx + sw / 2, sy + 228);
  ctx.fillText('Hold SPACE, release on PERFECT', sx + sw / 2, sy + 250);

  ctx.font = '800 14.5px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,246,227,0.85)';
  ctx.fillText('ENTER cast off  ·  UP/DOWN menu  ·  LEFT/RIGHT change', 768, 772);

  if (world.showControls) drawControlsOverlay(ctx, world, ui);
}

export function drawControlsTable(ctx, x, y, w, h, compact = false) {
  panel(ctx, x, y, w, h, 16, 'rgba(13,34,52,0.92)', '#8a6540');
  ctx.fillStyle = '#fff';
  ctx.font = '900 21px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CONTROLS', x + w / 2, y + 32);
  const rows = compact
    ? [['AIM', 'MOUSE / WASD'], ['CAST METER', 'HOLD + RELEASE SPACE'], ['TWITCH', 'TAP SPACE'], ['SHOP / INDEX', 'TAB / I']]
    : [
      ['Aim anywhere in the water', 'Mouse or WASD'],
      ['Cast luck meter', 'Hold SPACE, release on PERFECT'],
      ['Work the bobber', 'Tap SPACE twitch, hold retrieve'],
      ['Set the hook', 'SPACE on the kerplunk (not nibbles)'],
      ['Fight', 'Hold/release SPACE, A/D lean'],
      ['Lift', 'SPACE in the gold'],
      ['Sell / release', 'E / Q'],
      ['Luck shop / Fish Index', 'TAB / I'],
      ['Pause / mute', 'ESC / M'],
    ];
  const rowH = (h - 48) / rows.length;
  rows.forEach(([action, keys], i) => {
    const ry = y + 46 + i * rowH;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(x + 10, ry, w - 20, rowH - 3, 8); ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.font = '800 15px Arial, sans-serif';
    ctx.fillStyle = '#9fc4d4';
    ctx.fillText(action, x + 20, ry + rowH / 2 + 3);
    ctx.textAlign = 'right';
    ctx.font = '900 15px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(keys, x + w - 20, ry + rowH / 2 + 3);
  });
}

function drawControlsOverlay(ctx, world, ui) {
  ctx.fillStyle = 'rgba(6,16,26,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawControlsTable(ctx, 390, 176, 500, 448, false);
  pillButton(ctx, ui, 540, 624, 200, 54, 'CLOSE', 'menu:4', { color: '#3aa84e', fontSize: 24 });
}

// ---- reveal card ---------------------------------------------------------------
const CATCH_TITLES = [
  'NICE CATCH!', 'GREAT CATCH!', 'RARE CATCH!', 'EPIC CATCH!',
  'LEGENDARY CATCH!', 'MYTHIC CATCH!', 'SECRET CATCH!',
];

export function drawCatch(ctx, world, ui) {
  const card = world.catchCard;
  if (!card) return;
  const fish = card.fish;
  const tier = card.junk ? { color: '#b8c4cc', name: 'Junk' } : rarityOf(fish);
  ctx.fillStyle = 'rgba(6,16,26,0.52)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Legendary+ full-screen flash, decaying over the first second.
  if (card.flash && card.t < 1) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.55 * (1 - card.t));
    ctx.fillStyle = tier.rainbow ? rainbowGradient(ctx, 0, VIEW.width) : tier.color;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }
  if (!card.junk && fish.species.rarity >= 3) {
    for (let i = 0; i < 20; i += 1) {
      const px = 240 + ((i * 173 + Math.floor(world.time * 30)) % 800);
      const py = 90 + ((i * 97 + Math.floor(world.time * 90)) % 560);
      ctx.fillStyle = ['#ffd76a', '#ff8a5a', '#5db8ff', '#7dd87d'][i % 4];
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(world.time * 3 + i);
      ctx.fillRect(-5, -2.4, 10, 4.8);
      ctx.restore();
    }
  }
  const pop = Math.min(1, card.t / 0.3);
  const scale = 0.82 + 0.18 * (1 - Math.pow(1 - pop, 3));
  ctx.save();
  ctx.translate(VIEW.width / 2, 404);
  ctx.scale(scale, scale);
  ctx.translate(-VIEW.width / 2, -404);

  ctx.font = '900 62px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  const title = card.junk ? 'NOT A FISH...' : CATCH_TITLES[fish.species.rarity];
  ctx.lineWidth = 13;
  ctx.strokeStyle = 'rgba(40,22,6,0.92)';
  ctx.lineJoin = 'round';
  ctx.strokeText(title, VIEW.width / 2, 112);
  ctx.fillStyle = !card.junk && tier.rainbow
    ? rainbowGradient(ctx, VIEW.width / 2 - 320, 640)
    : tier.color;
  ctx.fillText(title, VIEW.width / 2, 112);

  const x = 296; const y = 140; const w = 688; const h = 500;
  panel(ctx, x, y, w, h, 26, 'rgba(13,34,52,0.96)',
    tier.rainbow ? rainbowGradient(ctx, x, w) : tier.color);
  // Rarity banner strip across the card top, tier color (Secret = rainbow).
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, 46, 26); ctx.clip();
  ctx.fillStyle = tier.rainbow ? rainbowGradient(ctx, x, w) : tier.color;
  ctx.fillRect(x, y, w, 46);
  ctx.restore();
  ctx.fillStyle = 'rgba(10,26,40,0.92)';
  ctx.font = '900 24px "Arial Black", Arial, sans-serif';
  ctx.fillText(
    card.junk ? 'JUNK' : `${tier.name.toUpperCase()} · 1 IN ${fish.odds || tier.odds}`,
    VIEW.width / 2, y + 32,
  );

  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 14, y + 58, w - 28, 242, 18); ctx.clip();
  const bg = ctx.createLinearGradient(0, y, 0, y + 300);
  bg.addColorStop(0, '#1d6a94'); bg.addColorStop(1, '#0e3a52');
  ctx.fillStyle = bg;
  ctx.fillRect(x + 14, y + 58, w - 28, 242);
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 2;
  for (const [rx, ry, rl] of [[0.24, 0.2, 90], [0.62, 0.78, 120], [0.82, 0.3, 70]]) {
    ctx.beginPath();
    ctx.moveTo(x + w * rx, y + 58 + 242 * ry);
    ctx.quadraticCurveTo(x + w * rx + rl / 2, y + 58 + 242 * ry - 5, x + w * rx + rl, y + 58 + 242 * ry);
    ctx.stroke();
  }
  drawCole(ctx, world, x + 104, y + 284, 0.78);
  if (card.junk) {
    ctx.font = '900 84px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#c8a878';
    ctx.strokeStyle = 'rgba(40,26,14,0.8)';
    ctx.lineWidth = 5;
    const glyph = fish.name === 'Old Boot' ? 'BOOT' : fish.name === 'Tin Can' ? 'CAN' : 'PART';
    ctx.strokeText(glyph, x + w / 2 + 70, y + 196);
    ctx.fillText(glyph, x + w / 2 + 70, y + 196);
  } else {
    const fishLen = Math.max(210, Math.min(440, fish.cm * 2.5));
    drawFish(ctx, fishArtSpecies(fish), x + 196 + fishLen / 2, y + 178, fishLen, {
      angle: Math.sin(world.time * 2.2) * 0.04, thrash: world.time * 1.6,
    });
    if (fish.shiny) {
      for (let i = 0; i < 14; i += 1) {
        const sx2 = x + 220 + ((i * 97 + Math.floor(world.time * 60)) % 380);
        const sy2 = y + 90 + ((i * 61) % 170);
        ctx.fillStyle = `rgba(255,240,170,${0.5 + 0.5 * Math.sin(world.time * 6 + i)})`;
        ctx.beginPath(); ctx.arc(sx2, sy2, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,246,227,0.3)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x + 14, y + 58, w - 28, 242, 18); ctx.stroke();

  if (card.newEntry && !card.junk) {
    ctx.save();
    ctx.translate(x + w - 118, y + 84);
    ctx.rotate(0.18);
    ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-104, -24, 208, 48, 10); ctx.stroke();
    ctx.fillStyle = '#ffd23a';
    ctx.font = '900 21px "Arial Black", Arial, sans-serif';
    ctx.fillText('NEW INDEX ENTRY!', 0, 8);
    ctx.restore();
  }
  if (!card.junk && fish.trophy) {
    ctx.save();
    ctx.translate(x + 96, y + 84);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#f0563a';
    ctx.beginPath(); ctx.roundRect(-76, -20, 152, 40, 20); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 22px "Arial Black", Arial, sans-serif';
    ctx.fillText('TROPHY!', 0, 8);
    ctx.restore();
  }

  // Name with mutation prefix, then weight and the value counting up.
  const display = card.junk ? fish.name : fish.displayName;
  let nameSize = 42;
  ctx.font = `900 ${nameSize}px "Arial Black", Arial, sans-serif`;
  while (ctx.measureText(display.toUpperCase()).width > w - 90 && nameSize > 22) {
    nameSize -= 2;
    ctx.font = `900 ${nameSize}px "Arial Black", Arial, sans-serif`;
  }
  ctx.fillStyle = tier.rainbow ? rainbowGradient(ctx, x + 60, w - 120) : tier.color;
  ctx.fillText(display.toUpperCase(), VIEW.width / 2 + 40, y + 352);

  const countP = Math.min(1, Math.max(0, (card.t - 0.25) / 0.9));
  const shownValue = Math.round(fish.value * (1 - Math.pow(1 - countP, 3)));
  ctx.fillStyle = PAPER;
  ctx.font = '800 24px Arial, sans-serif';
  ctx.fillText(
    card.junk
      ? `Worth ${shownValue} coins at Marlowe's`
      : `${fish.kg.toFixed(2)} kg  ·  ${Math.round(fish.cm)} cm  ·  worth ${shownValue} coins`,
    VIEW.width / 2 + 40, y + 394,
  );
  ctx.font = '700 17px Arial, sans-serif';
  ctx.fillStyle = '#9fc4d4';
  const notes = [];
  if (!card.junk) {
    if (fish.mutationName) notes.push(`${fish.mutationName} x${fish.mutationMult}`);
    if (fish.shiny) notes.push('Shiny x2.5');
    if (fish.big) notes.push('Big x1.8 weight');
    if (fish.goldenRelease) notes.push('golden release +25%');
    if (fish.perfectFight) notes.push('perfect fight');
    if (fish.enchantStone) notes.push('ENCHANT STONE DROP!');
    if (fish.castLuck != null) notes.push(`rolled at LUCK +${fish.castLuck}%`);
  }
  ctx.fillText(
    notes.length ? notes.join('  ·  ') : `${fish.spot}, ${clockLabel(fish.atMin)}`,
    VIEW.width / 2 + 40, y + 428,
  );
  ctx.font = '800 15px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,246,227,0.6)';
  ctx.fillText('Auto-logged to the Fish Index', VIEW.width / 2 + 40, y + 458);
  ctx.restore();

  const by = 662;
  pillButton(ctx, ui, 344, by, 292, 58, `E — SELL ${fish.value}`, 'decide:sell', {
    color: '#3aa84e', fontSize: 24,
  });
  pillButton(ctx, ui, 656, by, 292, 58, 'Q — RELEASE +25% LUCK', 'decide:release', {
    color: '#1d9db8', fontSize: 18,
  });
}

// ---- shop: buying luck ------------------------------------------------------------
function gearRow(ctx, ui, x, y, w, item, state, action, stats, labelOverride = null) {
  const h = 50;
  ctx.fillStyle = state === 'equipped' ? 'rgba(255,215,106,0.2)' : 'rgba(255,255,255,0.07)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = state === 'equipped' ? GOLD : 'rgba(255,246,227,0.3)';
  ctx.lineWidth = state === 'equipped' ? 3.2 : 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = '900 17px "Arial Black", Arial, sans-serif';
  ctx.fillText(item.name, x + 14, y + 21);
  let statsSize = 13.5;
  ctx.font = `800 ${statsSize}px Arial, sans-serif`;
  while (ctx.measureText(stats).width > w - 140 && statsSize > 10) {
    statsSize -= 0.5;
    ctx.font = `800 ${statsSize}px Arial, sans-serif`;
  }
  ctx.fillStyle = '#7dd87d';
  ctx.fillText(stats, x + 14, y + 40);
  const label = labelOverride || (state === 'equipped' ? 'EQUIPPED'
    : state === 'owned' ? 'EQUIP' : `${item.price.toLocaleString('en-US')}`);
  const color = state === 'equipped' ? '#3aa84e'
    : state === 'owned' ? '#1d9db8' : '#e8a81c';
  pillButton(ctx, ui, x + w - 118, y + 8, 106, 34, label, action, { color, fontSize: 15 });
}

export function drawShop(ctx, world, ui) {
  ctx.fillStyle = 'rgba(6,16,26,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 40; const y = 26; const w = 1200; const h = 748;
  panel(ctx, x, y, w, h, 22, 'rgba(13,34,52,0.97)');
  drawMarlowePortrait(ctx, x + 64, y + 62, 0.54);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = '900 32px "Arial Black", Arial, sans-serif';
  ctx.fillText("MARLOWE'S LUCK SHOP", x + 150, y + 60);
  ctx.font = '700 17px Arial, sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('"Everything here is buying luck, Cole. Pick your number."', x + 152, y + 90);
  const luck = world.luckBreakdown();
  ctx.font = '900 26px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#7dd87d';
  ctx.fillText(`LUCK +${luck.total}%`, x + 640, y + 62);
  ctx.font = '800 14px Arial, sans-serif';
  ctx.fillStyle = '#9fc4d4';
  ctx.fillText(
    `rod +${luck.rod} · bobber +${luck.bobber} · enchant ${luck.enchant >= 0 ? '+' : ''}${luck.enchant}`
    + ` · potion +${luck.potion} · rain +${luck.rain}`,
    x + 640, y + 88,
  );
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(x + w - 216, y + 58, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9a6a08'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#9a6a08';
  ctx.font = '900 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$', x + w - 216, y + 65);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 32px "Arial Black", Arial, sans-serif';
  ctx.fillText(world.coins.toLocaleString('en-US'), x + w - 188, y + 70);
  pillButton(ctx, ui, x + w - 92, y + 28, 64, 52, '✕', 'closeShop', { color: '#f0563a', fontSize: 26 });

  const top = y + 122;
  ctx.textAlign = 'left';
  // Left: rods.
  const rx = x + 28; const rw = 372;
  ctx.fillStyle = PAPER;
  ctx.font = '900 21px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('RODS — LUCK / SPEED / MAX KG', rx, top);
  let ry = top + 14;
  RODS.forEach((rodItem, i) => {
    const state = world.gear.rod === i ? 'equipped' : world.gear.rodsOwned[i] ? 'owned' : 'buy';
    gearRow(ctx, ui, rx, ry, rw, rodItem, state, `rod:${i}`,
      `LUCK +${rodItem.luck}% · Spd ${rodItem.speed}% · Max ${rodItem.maxKg >= 100000 ? '100t' : `${rodItem.maxKg.toLocaleString('en-US')}kg`}`);
    ry += 56;
  });
  ctx.textAlign = 'left';
  ctx.font = '700 14.5px Arial, sans-serif';
  ctx.fillStyle = '#b8d4e2';
  ctx.fillText('Over max kg = auto-escape at the lift.', rx, ry + 16);
  ctx.fillText(`Index: ${Object.keys(world.collection).length}/${SPECIES.length} species (I to view)`, rx, ry + 40);
  ctx.fillText(`Day worth ${world.totalWorth()} vs Vex ${world.vexScore}`, rx, ry + 64);

  // Middle: bobbers.
  const bx = x + 428; const bw = 372;
  ctx.textAlign = 'left';
  ctx.fillStyle = PAPER;
  ctx.font = '900 21px "Arial Black", Arial, sans-serif';
  ctx.fillText('BOBBERS — EQUIP ONE', bx, top);
  let by = top + 14;
  BOBBERS.forEach((bob, i) => {
    const state = world.gear.bobber === i ? 'equipped' : world.gear.bobbersOwned[i] ? 'owned' : 'buy';
    const extras = [
      bob.nightLuck ? `+${bob.nightLuck}% golden` : null,
      bob.mutationBonus ? `+${bob.mutationBonus}% mut` : null,
      bob.shinyBonus ? `+${bob.shinyBonus}% shiny` : null,
    ].filter(Boolean).join(' · ');
    gearRow(ctx, ui, bx, by, bw, bob, state, `bobber:${i}`,
      `LUCK +${bob.luck}%${extras ? ` · ${extras}` : ''}`);
    by += 56;
  });

  // Right: potion + enchant.
  const ex = x + 828; const ew = w - 856;
  ctx.textAlign = 'left';
  ctx.fillStyle = PAPER;
  ctx.font = '900 21px "Arial Black", Arial, sans-serif';
  ctx.fillText('POTION & ENCHANT', ex, top);
  let ey = top + 14;
  gearRow(ctx, ui, ex, ey, ew, POTION, 'buy', 'potion',
    `+${POTION.luck}% luck · ${POTION.casts} casts${world.gear.potionCasts ? ` · active x${world.gear.potionCasts}` : ''}`);
  ey += 56;
  const ench = world.enchant();
  gearRow(ctx, ui, ex, ey, ew,
    { name: ench ? ench.name : 'Roll Enchant', price: 0 },
    world.gear.enchantStones > 0 ? 'owned' : 'buy', 'enchant',
    ench ? ench.effect : 'Needs a Stone (1-in-100 drop)',
    `ROLL (${world.gear.enchantStones})`);
  ey += 56;
  ctx.textAlign = 'left';
  ctx.font = '700 14.5px Arial, sans-serif';
  ctx.fillStyle = '#b8d4e2';
  ctx.fillText(`Enchant Stones: ${world.gear.enchantStones}`, ex, ey + 16);
  ctx.fillText('Re-roll overwrites the current enchant.', ex, ey + 40);
  ctx.fillText(`Rainbow cast every ${world.rainbowEvery()} casts (+200%).`, ex, ey + 64);
  ctx.fillText('Rain windows: +25% luck for everyone.', ex, ey + 88);

  // Rarity odds strip along the bottom: the honest table.
  const oy = y + h - 96;
  ctx.textAlign = 'left';
  ctx.fillStyle = PAPER;
  ctx.font = '900 17px "Arial Black", Arial, sans-serif';
  ctx.fillText('POOL ODDS AT 0% LUCK — LUCK BENDS THESE TOWARD THE RARE END', x + 28, oy);
  const cellW = (w - 56) / RARITY.length;
  RARITY.forEach((tier, i) => {
    const cx = x + 28 + i * cellW;
    ctx.fillStyle = tier.rainbow ? rainbowGradient(ctx, cx, cellW - 8) : tier.color;
    ctx.beginPath(); ctx.roundRect(cx, oy + 12, cellW - 8, 40, 10); ctx.fill();
    ctx.fillStyle = 'rgba(10,26,40,0.92)';
    ctx.font = '900 15px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tier.name.toUpperCase(), cx + (cellW - 8) / 2, oy + 30);
    ctx.font = '800 13.5px Arial, sans-serif';
    ctx.fillText(`1 in ${tier.odds.toLocaleString('en-US')} · x${tier.valueMult}`, cx + (cellW - 8) / 2, oy + 47);
    ctx.textAlign = 'left';
  });
  ctx.font = '800 15px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,246,227,0.75)';
  ctx.textAlign = 'center';
  ctx.fillText('ESC or TAB — back to the water (the clock waits in here)', VIEW.width / 2, y + h - 12);
  ctx.textAlign = 'left';
}

// ---- Fish Index -------------------------------------------------------------------
export function drawIndex(ctx, world, ui) {
  ctx.fillStyle = 'rgba(6,16,26,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 90; const y = 36; const w = 1100; const h = 728;
  panel(ctx, x, y, w, h, 22, 'rgba(13,34,52,0.97)');
  const found = Object.keys(world.collection).length;
  const pct = Math.round((found / SPECIES.length) * 100);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = '900 34px "Arial Black", Arial, sans-serif';
  ctx.fillText('FISH INDEX', x + 36, y + 56);
  ctx.font = '800 19px Arial, sans-serif';
  ctx.fillStyle = '#7dd87d';
  ctx.fillText(`${found}/${SPECIES.length} species · ${pct}% complete`, x + 36, y + 88);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = '#9fc4d4';
  ctx.fillText(`Odds at ${world.spot().name}, 0% luck. Secret only enters the pool at golden hour.`,
    x + 36, y + 114);
  pillButton(ctx, ui, x + w - 92, y + 28, 64, 52, '✕', 'closeIndex', { color: '#f0563a', fontSize: 26 });

  const cols = 3;
  const cellW = (w - 72 - (cols - 1) * 16) / cols;
  const cellH = 104;
  SPECIES.forEach((species, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = x + 36 + col * (cellW + 16);
    const cy = y + 132 + row * (cellH + 12);
    const tier = RARITY[species.rarity];
    const entry = world.collection[species.id];
    ctx.fillStyle = entry ? 'rgba(255,215,106,0.12)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(cx, cy, cellW, cellH, 14); ctx.fill();
    ctx.strokeStyle = tier.rainbow ? rainbowGradient(ctx, cx, cellW) : tier.color;
    ctx.lineWidth = 2.4; ctx.stroke();
    drawFish(ctx, species, cx + 74, cy + 46, Math.min(104, 58 / bodyDepth(species.body)),
      { silhouette: !entry, thrash: world.time * 1.2 });
    ctx.textAlign = 'left';
    ctx.fillStyle = tier.rainbow ? rainbowGradient(ctx, cx + 140, cellW - 150) : tier.color;
    ctx.font = '900 17px "Arial Black", Arial, sans-serif';
    ctx.fillText(entry ? species.name.toUpperCase() : '? ? ?', cx + 142, cy + 34);
    ctx.font = '800 14px Arial, sans-serif';
    ctx.fillStyle = PAPER;
    const odds = speciesOdds(world.spot(), 'dusk', species.id);
    ctx.fillText(`${tier.name} · 1 in ${odds ? odds.toLocaleString('en-US') : '—'}`, cx + 142, cy + 58);
    ctx.font = '700 13.5px Arial, sans-serif';
    ctx.fillStyle = '#9fc4d4';
    ctx.fillText(entry
      ? `best ${entry.bestKg.toFixed(1)} kg · caught x${entry.count}`
      : (species.goldenOnly ? 'golden hour only' : 'not caught yet'), cx + 142, cy + 80);
  });
  ctx.font = '800 15px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,246,227,0.75)';
  ctx.textAlign = 'center';
  ctx.fillText('ESC or I — back', VIEW.width / 2, y + h - 16);
  ctx.textAlign = 'left';
}

// ---- results ------------------------------------------------------------------------
export function drawResults(ctx, world, ui) {
  const r = world.results;
  if (!r) return;
  ctx.fillStyle = 'rgba(6,16,26,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const title = !r.challenge ? 'WHAT A DAY!' : r.win ? 'YOU OUT-FISHED VEX!' : 'VEX TAKES THE DAY';
  ctx.font = '900 64px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 13;
  ctx.strokeStyle = 'rgba(40,22,6,0.92)';
  ctx.lineJoin = 'round';
  ctx.strokeText(title, VIEW.width / 2, 116);
  const grad = ctx.createLinearGradient(0, 58, 0, 120);
  grad.addColorStop(0, '#ffe9a3');
  grad.addColorStop(1, r.win ? '#f07818' : '#8a9ab0');
  ctx.fillStyle = grad;
  ctx.fillText(title, VIEW.width / 2, 116);

  // Vex stands on his own little pier, never on open water.
  ctx.save();
  ctx.fillStyle = '#6b4a30';
  ctx.beginPath();
  ctx.moveTo(918, 748); ctx.lineTo(1178, 748); ctx.lineTo(1212, 788); ctx.lineTo(884, 788);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,10,0.65)'; ctx.lineWidth = 3;
  for (let i = 1; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(918 + i * 43, 748); ctx.lineTo(884 + i * 55, 788); ctx.stroke();
  }
  ctx.fillStyle = '#4c3421';
  ctx.fillRect(936, 748, 14, 44); ctx.fillRect(1146, 748, 14, 44);
  ctx.restore();
  drawCole(ctx, world, 248, 748, 1.02, r.win);
  drawVex(ctx, 1042, 748, 0.6, r.win ? 'lose' : 'win');

  const x = 412; const y = 152; const w = 456; const h = 486;
  panel(ctx, x, y, w, h, 24, 'rgba(13,34,52,0.96)', GOLD);
  ctx.fillStyle = '#fff';
  ctx.font = '900 30px "Arial Black", Arial, sans-serif';
  ctx.fillText(`DAY ${world.day} RESULTS`, VIEW.width / 2, y + 52);
  const lines = [
    ['Fish caught', String(r.caught)],
    ['Total weight', `${r.totalKg.toFixed(1)} kg`],
    ['Best fish', r.bestFish ? `${r.bestFish.displayName} (${r.bestFish.kg.toFixed(1)} kg)` : '—'],
    ['Your luck stack', `+${r.luck}%`],
    ['Index', `${r.collectionCount} / ${r.speciesTotal} species`],
    ['Vex rolled for', `${r.vexScore} coins (LUCK +${r.vexLuck}%)`],
  ];
  lines.forEach(([label, value], i) => {
    const ry = y + 92 + i * 48;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(x + 24, ry - 30, w - 48, 42, 10); ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.font = '800 19px Arial, sans-serif';
    ctx.fillStyle = '#9fc4d4';
    ctx.fillText(label, x + 40, ry);
    ctx.textAlign = 'right';
    ctx.font = '900 19px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(value, x + w - 40, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PAPER;
  ctx.font = '900 24px "Arial Black", Arial, sans-serif';
  ctx.fillText(
    r.challenge ? `DAY WORTH ${r.worth} / VEX ${r.vexScore}` : `DAY WORTH ${r.worth} COINS`,
    VIEW.width / 2, y + 92 + lines.length * 48 + 16,
  );
  if (r.challenge) {
    statBar(ctx, x + 48, y + 92 + lines.length * 48 + 34, w - 96,
      Math.min(1, r.worth / Math.max(1, r.vexScore)), r.win ? '#58c94e' : '#f0563a');
  }
  ctx.font = 'italic 700 16px Arial, sans-serif';
  ctx.fillStyle = '#ffd76a';
  const quote = r.win
    ? '"Luck favors the stacked, Cole." — Marlowe'
    : '"Tomorrow, Cole. Buy more luck." — Marlowe';
  ctx.fillText(quote, VIEW.width / 2, y + h - 34);

  pillButton(ctx, ui, VIEW.width / 2 - 318, 668, 300, 58, 'FISH ANOTHER DAY', 'again', {
    color: '#f0563a', fontSize: 23,
  });
  pillButton(ctx, ui, VIEW.width / 2 + 18, 668, 300, 58, 'TITLE MENU', 'title', {
    color: '#1d9db8', fontSize: 23,
  });
}

export { shade };
