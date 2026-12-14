// REEL LEGENDS — shared constants: canvas, day clock, palettes for dawn/day/dusk,
// the three spot pools, the luck shop (rods / bobbers / potion / enchants), menus.
export const VIEW = { width: 1280, height: 800 };
export const HORIZON_Y = 302;
export const STEP = 1 / 60;

export const DAY_START_MIN = 360; // 06:00
export const DAY_END_MIN = 1140; // 19:00
export const SPOT_SWITCH_MIN = 20;
export const MIN_PER_SEC = 60 / 45; // 1 game-hour = 45 s real, spot view only

export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Which light the lake is in: dawn 06-09, day 09-16, dusk 16-19. */
export function phaseOf(minutes) {
  if (minutes < 540) return 'dawn';
  if (minutes < 960) return 'day';
  return 'dusk';
}

/** Golden hours: 06:00-06:40 and 18:00-19:00 — the Secret enters the pool. */
export function isGoldenHour(minutes) {
  return (minutes >= 360 && minutes < 400) || (minutes >= 1080 && minutes < 1140);
}

export const PALETTES = {
  dawn: {
    skyTop: '#2e4a7a', skyMid: '#e88ca0', skyLow: '#ffd9a0',
    sun: '#fff3c4', sunGlow: 'rgba(255,190,110,0.55)',
    ridgeFar: '#5a6fa8', ridgeNear: '#3d5470', pines: '#2c4453',
    waterFar: '#e8b48f', waterMid: '#5f87a8', waterNear: '#2e5a78',
    glint: 'rgba(255,220,170,0.8)', dockWood: '#7a5636', dockDark: '#5b3f27',
  },
  day: {
    skyTop: '#3a8fd8', skyMid: '#7ec3ee', skyLow: '#d8f2fb',
    sun: '#fffbe8', sunGlow: 'rgba(255,246,190,0.5)',
    ridgeFar: '#7fa8c8', ridgeNear: '#4d7a68', pines: '#2f5d46',
    waterFar: '#a8d8e8', waterMid: '#3f8fb8', waterNear: '#1f6a94',
    glint: 'rgba(255,255,255,0.85)', dockWood: '#8a6540', dockDark: '#684a2e',
  },
  dusk: {
    skyTop: '#2a2a5e', skyMid: '#b8507a', skyLow: '#ff9a4d',
    sun: '#ffd9a0', sunGlow: 'rgba(255,130,60,0.6)',
    ridgeFar: '#4a4478', ridgeNear: '#332f52', pines: '#1f2438',
    waterFar: '#e88a5f', waterMid: '#4a5a8a', waterNear: '#232f52',
    glint: 'rgba(255,180,120,0.85)', dockWood: '#6b4a30', dockDark: '#4c3421',
  },
};

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixHex(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Palette for a clock minute, blended across phase boundaries over 40 minutes. */
export function paletteAt(minutes) {
  const stops = [[360, 'dawn'], [540, 'day'], [960, 'dusk'], [1140, 'dusk']];
  let a = 'dawn'; let b = 'dawn'; let t = 0;
  for (let i = 0; i < stops.length - 1; i += 1) {
    if (minutes >= stops[i][0] && minutes <= stops[i + 1][0]) {
      a = stops[i][1]; b = stops[i + 1][1];
      const span = stops[i + 1][0] - stops[i][0];
      const into = minutes - stops[i][0];
      t = span === 0 ? 0 : Math.max(0, Math.min(1, (into - (span - 40)) / 40));
      if (a === b) t = 0;
      break;
    }
  }
  if (t === 0) return PALETTES[a];
  const out = {};
  for (const key of Object.keys(PALETTES[a])) {
    const va = PALETTES[a][key]; const vb = PALETTES[b][key];
    out[key] = va.startsWith('#') && vb.startsWith('#') ? mixHex(va, vb, t) : (t < 0.5 ? va : vb);
  }
  return out;
}

// The three waters are Fish It islands: distinct blind pools. tierBias bends
// the rarity shares (index = tier 0..6); biteRate is how fast bites come.
// Sunset balanced, Misty = Mythic/Secret water in the fog, Reef = Epic/
// Legendary water over the deep edge. Reeds/wind/current stay as texture.
export const SPOTS = [
  {
    id: 'sunset', name: 'Sunset Bay', tag: 'Balanced pool, golden giants',
    sign: 'SUNSET BAY', scene: 'bay', wind: 13, current: null, reeds: [],
    tierBias: [1, 1, 1, 1, 1, 1, 1], biteRate: 1.0,
  },
  {
    id: 'misty', name: 'Misty Lake', tag: 'Mythic water, reeds snag',
    sign: 'MISTY LAKE', scene: 'mist', wind: 0, current: null,
    reeds: [
      { x: 640, y: 560, rx: 96, ry: 34 }, { x: 880, y: 640, rx: 118, ry: 40 },
      { x: 1060, y: 500, rx: 92, ry: 32 }, { x: 760, y: 440, rx: 80, ry: 28 },
    ],
    tierBias: [0.9, 1, 1.1, 1.2, 1.4, 3, 3], biteRate: 1.35,
  },
  {
    id: 'reef', name: 'Coral Reef', tag: 'Epic and Legendary water',
    sign: 'CORAL REEF', scene: 'reef', wind: 0, current: { x: -11, y: 7 }, reeds: [],
    tierBias: [0.9, 1, 1.3, 2, 2.5, 1.2, 1], biteRate: 0.95,
  },
];

/** Playable water rectangle (logical px). Cast anywhere inside it. */
export const WATER = { x0: 500, x1: 1252, y0: 382, y1: 714 };

export function clampWater(p) {
  return {
    x: Math.max(WATER.x0, Math.min(WATER.x1, p.x)),
    y: Math.max(WATER.y0, Math.min(WATER.y1, p.y)),
  };
}

/** Depth gradient 0..1: farther right and nearer the horizon reads deeper. */
export function depthAt(x, y) {
  const tx = (x - WATER.x0) / (WATER.x1 - WATER.x0);
  const ty = (WATER.y1 - y) / (WATER.y1 - WATER.y0);
  return Math.max(0, Math.min(1, tx * 0.66 + ty * 0.34));
}

/**
 * Landing-zone quality 0-3 from the splash point. The reef's deep edge means
 * short casts stay shallow; the misty lake never gets truly deep.
 */
export function zoneQualityAt(spot, x, y) {
  let d = depthAt(x, y);
  if (spot.id === 'reef') d = d < 0.52 ? d * 0.45 : 0.35 + (d - 0.52) * 1.35;
  if (spot.id === 'misty') d *= 0.78;
  return Math.max(0, Math.min(3, Math.floor(d * 4)));
}
export const ZONE_NAMES = ['Shallows', 'Open water', 'Deep edge', 'The deep hole'];

/** True when a point sits inside one of the spot's reed beds. */
export function inReeds(spot, x, y) {
  return spot.reeds.some((r) => {
    const dx = (x - r.x) / r.rx; const dy = (y - r.y) / r.ry;
    return dx * dx + dy * dy <= 1;
  });
}

// The shop is buying luck. Rods: Luck % / Speed % (fight fill + cast sweep)
// / Max kg (heavier fish auto-escape at the lift). Prices per spec; Chrome
// is the aspirational ladder top, unreachable in one day and proud of it.
export const RODS = [
  { name: 'Starter Rod', price: 0, luck: 0, speed: 0, maxKg: 10, effect: "Grandpa's old pole. Honest." },
  { name: 'Luck Rod', price: 250, luck: 50, speed: 2, maxKg: 15, effect: 'First real luck on the line.' },
  { name: 'Carbon Rod', price: 900, luck: 30, speed: 4, maxKg: 50, effect: 'The weight pick: lands the heavy ones.' },
  { name: 'Ice Rod', price: 5000, luck: 60, speed: 7, maxKg: 750, effect: 'Cold, fast, lifts a Leviathan.' },
  { name: 'Lucky Rod', price: 15000, luck: 130, speed: 7, maxKg: 5000, effect: 'Luck you can feel in your hands.' },
  { name: 'Chrome Rod', price: 500000, luck: 229, speed: 10, maxKg: 100000, effect: 'A mirror for the whole lake.' },
];

// Bobbers are the bait slot: luck plus side rolls. One equipped.
export const BOBBERS = [
  { id: 'starter', name: 'Starter Bobber', price: 0, luck: 0, effect: 'It floats. That is the pitch.' },
  { id: 'topwater', name: 'Topwater Bobber', price: 100, luck: 8, effect: 'Skims the surface film.' },
  { id: 'luck', name: 'Luck Bobber', price: 1000, luck: 12, effect: 'Painted with a clover, twice.' },
  { id: 'midnight', name: 'Midnight Bobber', price: 3000, luck: 22, nightLuck: 30, effect: '+30% more luck at golden hour.' },
  {
    id: 'aether', name: 'Aether Bobber', price: 25000, luck: 240,
    mutationBonus: 20, shinyBonus: 20, effect: 'It hums. Fish turn to look.',
  },
];

export const POTION = {
  name: 'Luck Potion', price: 300, luck: 100, casts: 10,
  effect: '+100% luck for your next 10 casts.',
};

// Enchants: rolled with an Enchant Stone (1-in-100 catch drop) at Marlowe's,
// one per rod, re-roll overwrites. luck may be conditional (golden/rain).
export const ENCHANTS = [
  { id: 'leprechaun1', name: 'Leprechaun I', luck: 30, effect: '+30% luck, always.' },
  { id: 'leprechaun2', name: 'Leprechaun II', luck: 50, effect: '+50% luck, always.' },
  { id: 'stargazer', name: 'Stargazer', goldenLuck: 60, effect: '+60% luck at golden hour.' },
  { id: 'stormhunter', name: 'Stormhunter', rainLuck: 80, effect: '+80% luck while it rains.' },
  { id: 'mutationhunter', name: 'Mutation Hunter', mutationBonus: 30, effect: '+30% mutation chance.' },
  { id: 'cursed', name: 'Cursed', luck: -75, mutationBonus: 75, effect: '-75% luck, +75% mutation chance.' },
  { id: 'glistening', name: 'Glistening', shinyBonus: 10, effect: '+10% shiny chance.' },
  { id: 'prismatic', name: 'Prismatic', rainbowEvery: 8, effect: 'Rainbow cast every 8th cast.' },
];

export const RAIN = { luck: 25, durationSec: 120 };
export const RAINBOW = { luck: 200, every: 15 };

export const MODES = [
  { id: 'challenge', name: 'Day Challenge', blurb: 'Out-earn Vex before 19:00' },
  { id: 'free', name: 'Free Fishing', blurb: 'No rival, just the lake' },
];
// Difficulty sets Vex's own luck stack and how often he rolls a catch.
// The day target is simply beating his worth by 19:00.
export const DIFFICULTIES = [
  { id: 'relaxed', name: 'Relaxed', vexLuck: 40, vexInterval: [34, 48] },
  { id: 'pro', name: 'Pro', vexLuck: 120, vexInterval: [26, 38] },
  { id: 'legend', name: 'Legend', vexLuck: 250, vexInterval: [20, 30] },
];
export const START_TIMES = [
  { name: 'Dawn 06:00', minutes: 360 },
  { name: 'Morning 09:00', minutes: 540 },
  { name: 'Dusk 16:00', minutes: 960 },
];

export const HERO = { name: 'COLE', title: 'The Reel Kid' };
export const MENTOR = { name: 'CAPTAIN MARLOWE', title: 'Tackle & Tales' };
export const RIVAL = { name: 'VEX', title: 'Deepwater Dandy' };
