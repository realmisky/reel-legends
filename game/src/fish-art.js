// Fish portraits v3: every species has its own silhouette — body depth, snout,
// tail shape and dorsal fin differ per species, patterns stay quiet. One
// painter, parameterized by the species table, used for shadows (squashed,
// dark, under a water tint), the surfacing fight fish, cards and the log.
//
// Body plan per silhouette:
//   depth  height/length          tail   forked | crescent | round | point
//   dorsal spiny | sail | low | back | ribbon | none
//   snout  round | point | broad  hump   raised back (Mossback)
const BODY = {
  perch:    { depth: 0.44, tail: 0.22, tailShape: 'forked',   dorsal: 'spiny',  snout: 'round' },
  disc:     { depth: 0.78, tail: 0.2,  tailShape: 'round',    dorsal: 'low',    snout: 'round' },
  carp:     { depth: 0.38, tail: 0.26,  tailShape: 'forked',   dorsal: 'low',    snout: 'round' },
  trout:    { depth: 0.32, tail: 0.24, tailShape: 'forked',   dorsal: 'low',    snout: 'round' },
  bass:     { depth: 0.42, tail: 0.28, tailShape: 'round',    dorsal: 'spiny',  snout: 'broad' },
  pike:     { depth: 0.22, tail: 0.24, tailShape: 'forked',   dorsal: 'back',   snout: 'point' },
  catfish:  { depth: 0.36, tail: 0.28, tailShape: 'forked',   dorsal: 'none',   snout: 'broad' },
  eel:      { depth: 0.15, tail: 0.2,  tailShape: 'point',    dorsal: 'ribbon', snout: 'point' },
  mossback: { depth: 0.46, tail: 0.3,  tailShape: 'round',    dorsal: 'low',    snout: 'broad', hump: true },
  marlin:   { depth: 0.28, tail: 0.28, tailShape: 'crescent', dorsal: 'sail',   snout: 'point' },
  // Mythic Glass Leviathan: long glass serpent-fish, crescent tail, ribbon fin.
  leviathan:{ depth: 0.30, tail: 0.32, tailShape: 'crescent', dorsal: 'ribbon', snout: 'point' },
  // Secret Bloodmoon Koi: deep carp body, round forked tail, whiskers.
  bloodkoi: { depth: 0.42, tail: 0.30, tailShape: 'forked',   dorsal: 'low',    snout: 'round' },
};

// Art lookup by species id (mechanics owns the data table; this is only the
// picture). Unknown ids fall back to a carp silhouette in neutral colours.
export const SPECIES_ART = {
  perch:    { body: 'perch',    pattern: 'bars',        colors: ['#4a7a4a', '#9fc46a', '#e8f0c8', '#e88a3a'] },
  bluegill: { body: 'disc',     pattern: 'gill',        colors: ['#3a5a8a', '#c47a3a', '#f0d8a8', '#3a6a9a'] },
  carp:     { body: 'carp',     pattern: 'scales',      colors: ['#8a6a3a', '#c8a45a', '#f0e0b8', '#a8843f'] },
  trout:    { body: 'trout',    pattern: 'rainbow',     colors: ['#3a6a7a', '#e88aa8', '#f4f0e0', '#5a8a9a'] },
  bass:     { body: 'bass',     pattern: 'stripe',      colors: ['#2f4a2f', '#6a9a4a', '#e0e8c0', '#c85a2a'] },
  koi:      { body: 'carp',     pattern: 'koi',         colors: ['#e8930c', '#ffb703', '#fff3d6', '#fb8500'] },
  eel:      { body: 'eel',      pattern: 'stars',       colors: ['#1e2a5e', '#3a5ac8', '#a8c8ff', '#ffd76a'] },
  pike:     { body: 'pike',     pattern: 'spots',       colors: ['#4a6a5a', '#a8c8b8', '#eef4ea', '#7aa88a'] },
  catfish:  { body: 'catfish',  pattern: 'mottle',      colors: ['#2e2a3e', '#5a5470', '#b8b0c8', '#3e3852'] },
  mossback: { body: 'mossback', pattern: 'moss',        colors: ['#2a3d2a', '#4a6a42', '#c8d0a8', '#38502f'] },
  marlin:   { body: 'marlin',   pattern: 'goldstripes', colors: ['#8a5a10', '#e8a81c', '#fff0c0', '#c47f12'] },
  'glass-leviathan':        { body: 'leviathan', pattern: 'glass',     colors: ['#7fd4e8', '#c8f2fb', '#ffffff', '#5ab8d8'] },
  'mythic-glass-leviathan': { body: 'leviathan', pattern: 'glass',     colors: ['#7fd4e8', '#c8f2fb', '#ffffff', '#5ab8d8'] },
  leviathan:{ body: 'leviathan', pattern: 'glass',     colors: ['#7fd4e8', '#c8f2fb', '#ffffff', '#5ab8d8'] },
  'bloodmoon-koi':          { body: 'bloodkoi',  pattern: 'bloodmoon', colors: ['#3a0a14', '#8a1226', '#f2d8d0', '#c81e3a'] },
  'secret-bloodmoon-koi':   { body: 'bloodkoi',  pattern: 'bloodmoon', colors: ['#3a0a14', '#8a1226', '#f2d8d0', '#c81e3a'] },
  bloodkoi: { body: 'bloodkoi',  pattern: 'bloodmoon', colors: ['#3a0a14', '#8a1226', '#f2d8d0', '#c81e3a'] },
  bloodmoon:{ body: 'bloodkoi',  pattern: 'bloodmoon', colors: ['#3a0a14', '#8a1226', '#f2d8d0', '#c81e3a'] },
};
const FALLBACK_ART = { body: 'carp', pattern: 'scales', colors: ['#4a6a7a', '#8ab0bc', '#e8f0e8', '#5a8a9a'] };

/** Resolve a species id / name / partial species object to full art data. */
export function fishArtFor(species) {
  if (!species) return { ...FALLBACK_ART };
  if (typeof species === 'string') {
    const key = species.toLowerCase().replace(/[\s_]+/g, '-');
    if (SPECIES_ART[key]) return { id: key, ...SPECIES_ART[key] };
    if (key.includes('leviathan')) return { id: 'glass-leviathan', ...SPECIES_ART['glass-leviathan'] };
    if (key.includes('bloodmoon') || key.includes('blood-koi')) return { id: 'bloodmoon-koi', ...SPECIES_ART['bloodmoon-koi'] };
    return { id: key, ...FALLBACK_ART };
  }
  const base = fishArtFor(species.id || species.speciesId || species.name || '');
  const mythic = ['leviathan', 'bloodmoon'].includes(species.id)
    || base.id === 'glass-leviathan' || base.id === 'bloodmoon-koi';
  return {
    ...base, ...species,
    // Mythic/Secret silhouettes are art-owned: the data table's placeholder
    // body/pattern must not flatten them back into an eel / plain koi.
    body: mythic ? base.body : (species.body || base.body),
    pattern: mythic ? base.pattern : (species.pattern || base.pattern),
    colors: species.colors || base.colors,
  };
}

// Mutation palettes: [back, flank, belly, fin] overrides + overlay style.
export const MUTATIONS = {
  stone:     { colors: ['#4c4c52', '#7d7d84', '#b8b8bc', '#5c5c62'], overlay: 'cracks' },
  albino:    { colors: ['#e8d8d8', '#f7eeee', '#ffffff', '#e8b8c0'], overlay: 'pinkeye' },
  gold:      { colors: ['#b87a08', '#f2b81c', '#fff0b0', '#d8940c'], overlay: 'sparkle' },
  ghost:     { colors: ['#9fd8e8', '#d8f4fb', '#ffffff', '#a8e0f0'], overlay: 'ghost' },
  lightning: { colors: ['#2a3a8a', '#f2d81c', '#fff8c8', '#3a5ac8'], overlay: 'bolts' },
  midnight:  { colors: ['#0c0c22', '#23234a', '#5a5a8a', '#16163a'], overlay: 'stars' },
  galaxy:    { colors: ['#2a1052', '#6a2a9a', '#e8a8f2', '#3a7ad8'], overlay: 'galaxy' },
  shiny:     { colors: null, overlay: 'sparkle' },
};

function mutationOf(opts) {
  const m = opts.mutation || (opts.shiny ? 'shiny' : null);
  return m ? MUTATIONS[String(m).toLowerCase()] || null : null;
}

export function bodyDepth(body) {
  return (BODY[body] || BODY.carp).depth;
}

// Spine bend: nose and tail swing opposite ways, strongest at the tail, so
// the whole fish reads as swimming rather than a rigid cutout rotating.
function bodyPath(ctx, len, plan, bend) {
  const h = len * plan.depth;
  const noseX = len * (plan.snout === 'point' ? 0.54 : 0.48);
  const noseY = bend * len * 0.03;
  const tailX = -len * 0.34;
  const tailY = -bend * len * 0.1;
  const headW = plan.snout === 'broad' ? 0.5 : plan.snout === 'point' ? 0.16 : 0.34;
  const backLift = plan.hump ? h * 0.16 : 0;
  ctx.beginPath();
  ctx.moveTo(noseX, noseY);
  // Back: head slope up over the deepest point, tapering to the tail stock.
  ctx.bezierCurveTo(
    len * 0.34, -h * headW + bend * len * 0.02,
    len * 0.08, -h * 0.56 - backLift,
    tailX, tailY - h * 0.14,
  );
  ctx.lineTo(tailX, tailY + h * 0.14);
  // Belly back to the nose.
  ctx.bezierCurveTo(
    -len * 0.02, h * 0.54 - bend * len * 0.04,
    len * 0.3, h * (headW + 0.08) + bend * len * 0.02,
    noseX, noseY,
  );
  ctx.closePath();
}

function tailPath(ctx, len, plan, bend) {
  const h = len * plan.depth;
  const tl = len * plan.tail;
  const spread = plan.tailShape === 'crescent' ? 0.85
    : plan.tailShape === 'round' ? 0.55 : 0.62;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  if (plan.tailShape === 'point') {
    ctx.quadraticCurveTo(-tl * 0.7, -h * 0.4, -tl * 1.25, bend * len * 0.04);
    ctx.quadraticCurveTo(-tl * 0.7, h * 0.4, 0, 0);
  } else if (plan.tailShape === 'round') {
    ctx.quadraticCurveTo(-tl * 0.85, -h * spread, -tl, 0);
    ctx.quadraticCurveTo(-tl * 0.85, h * spread, 0, 0);
  } else { // forked / crescent: two lobes with a notch between
    const notch = plan.tailShape === 'crescent' ? 0.42 : 0.58;
    ctx.quadraticCurveTo(-tl * 0.55, -h * spread * 0.8, -tl, -h * spread);
    ctx.quadraticCurveTo(-tl * notch, -h * 0.12, -tl * notch, 0);
    ctx.quadraticCurveTo(-tl * notch, h * 0.12, -tl, h * spread);
    ctx.quadraticCurveTo(-tl * 0.55, h * spread * 0.8, 0, 0);
  }
  ctx.closePath();
}

function dorsalPath(ctx, len, plan, bend) {
  const h = len * plan.depth;
  const lift = bend * len * 0.02;
  ctx.beginPath();
  if (plan.dorsal === 'sail') {
    ctx.moveTo(len * 0.2, -h * 0.4 + lift);
    ctx.quadraticCurveTo(len * 0.02, -h * 1.5, -len * 0.26, -h * 0.36);
    ctx.quadraticCurveTo(-len * 0.02, -h * 0.5, len * 0.2, -h * 0.4 + lift);
  } else if (plan.dorsal === 'spiny') {
    // Jagged spiny front fin (perch, bass).
    const spikes = 5;
    ctx.moveTo(len * 0.22, -h * 0.42 + lift);
    for (let i = 0; i < spikes; i += 1) {
      const px = len * (0.22 - i * 0.09);
      ctx.lineTo(px - len * 0.03, -h * (0.95 - i * 0.09) + lift);
      ctx.lineTo(px - len * 0.07, -h * 0.52 + lift);
    }
    ctx.lineTo(-len * 0.26, -h * 0.36);
    ctx.quadraticCurveTo(0, -h * 0.5, len * 0.22, -h * 0.42 + lift);
  } else if (plan.dorsal === 'back') {
    // Pike: fin set far back, opposite the anal fin.
    ctx.moveTo(-len * 0.08, -h * 0.44);
    ctx.quadraticCurveTo(-len * 0.2, -h * 0.95, -len * 0.33, -h * 0.3);
    ctx.quadraticCurveTo(-len * 0.18, -h * 0.42, -len * 0.08, -h * 0.44);
  } else if (plan.dorsal === 'ribbon') {
    // Eel: a low continuous fin along the whole back.
    ctx.moveTo(len * 0.34, -h * 0.34 + lift);
    ctx.quadraticCurveTo(0, -h * 0.95, -len * 0.36, -h * 0.24 - bend * len * 0.08);
    ctx.quadraticCurveTo(0, -h * 0.42, len * 0.34, -h * 0.34 + lift);
  } else { // low
    ctx.moveTo(len * 0.14, -h * 0.3 + lift);
    ctx.quadraticCurveTo(-len * 0.04, -h * 0.84, -len * 0.26, -h * 0.3);
    ctx.quadraticCurveTo(-len * 0.04, -h * 0.34, len * 0.14, -h * 0.3 + lift);
  }
  ctx.closePath();
}

function paintPattern(ctx, species, len, plan) {
  const h = len * plan.depth;
  const [back, flank, belly] = species.colors;
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, back);
  grad.addColorStop(0.48, flank);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.fillRect(-len / 2, -h / 2 - 2, len * 1.1, h + 4);

  const p = species.pattern;
  if (p === 'bars') {
    ctx.fillStyle = back;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(len * (0.18 - i * 0.14), 0, len * 0.03, h * 0.52, 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'rainbow') {
    const band = ctx.createLinearGradient(0, -h * 0.18, 0, h * 0.22);
    band.addColorStop(0, 'rgba(90,200,160,0)');
    band.addColorStop(0.5, 'rgba(255,110,160,0.8)');
    band.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-len / 2, -h * 0.2, len, h * 0.44);
    ctx.fillStyle = 'rgba(40,60,60,0.65)';
    for (let i = 0; i < 16; i += 1) {
      const x = -len * 0.4 + ((i * 37) % 100) / 100 * len * 0.84;
      const y = -h * 0.38 + ((i * 53) % 100) / 100 * h * 0.66;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.1, len * 0.007), 0, Math.PI * 2); ctx.fill();
    }
  } else if (p === 'stripe') {
    ctx.fillStyle = back;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(-len * 0.04, 0, len * 0.42, h * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p === 'spots' || p === 'mottle') {
    ctx.fillStyle = p === 'spots' ? 'rgba(240,248,240,0.7)' : 'rgba(20,18,34,0.5)';
    for (let i = 0; i < 18; i += 1) {
      const x = -len * 0.42 + ((i * 41) % 100) / 100 * len * 0.86;
      const y = -h * 0.4 + ((i * 67) % 100) / 100 * h * 0.76;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.018, h * 0.06, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'scales' || p === 'koi') {
    ctx.strokeStyle = p === 'koi' ? 'rgba(200,110,10,0.45)' : 'rgba(90,66,30,0.4)';
    ctx.lineWidth = Math.max(1, len * 0.006);
    const r = len * 0.06;
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const x = -len * 0.34 + col * r * 1.6 + (row % 2) * r * 0.75;
        const y = -h * 0.3 + row * h * 0.2;
        ctx.beginPath(); ctx.arc(x, y, r, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }
    if (p === 'koi') {
      ctx.fillStyle = 'rgba(255,250,235,0.85)';
      ctx.beginPath(); ctx.ellipse(len * 0.06, -h * 0.14, len * 0.15, h * 0.19, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-len * 0.24, h * 0.12, len * 0.09, h * 0.13, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (p === 'stars') {
    ctx.fillStyle = '#ffe9a3';
    for (let i = 0; i < 14; i += 1) {
      const x = -len * 0.44 + ((i * 43) % 100) / 100 * len * 0.9;
      const y = -h * 0.32 + ((i * 71) % 100) / 100 * h * 0.64;
      const r = Math.max(1.3, len * 0.01);
      ctx.beginPath();
      for (let k = 0; k < 8; k += 1) {
        const ang = (k / 8) * Math.PI * 2;
        const rad = k % 2 === 0 ? r * 1.9 : r * 0.7;
        const px = x + Math.cos(ang) * rad; const py = y + Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    }
  } else if (p === 'moss') {
    ctx.fillStyle = 'rgba(74,110,52,0.8)';
    for (let i = 0; i < 10; i += 1) {
      const x = -len * 0.38 + ((i * 47) % 100) / 100 * len * 0.76;
      const y = -h * 0.44 + ((i * 31) % 100) / 100 * h * 0.26;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.065, h * 0.11, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'goldstripes') {
    ctx.strokeStyle = 'rgba(255,244,200,0.8)';
    ctx.lineWidth = Math.max(2, len * 0.013);
    for (let i = 0; i < 6; i += 1) {
      const x = len * (0.28 - i * 0.11);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.46);
      ctx.quadraticCurveTo(x - len * 0.03, 0, x, h * 0.42);
      ctx.stroke();
    }
  } else if (p === 'glass') {
    // Translucent facets + a glowing spine line: you can see through it.
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-len / 2, -h / 2 - 2, len * 1.1, h + 4);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(90,184,216,0.65)';
    ctx.lineWidth = Math.max(1.2, len * 0.008);
    for (let i = 0; i < 6; i += 1) {
      const x = len * (0.36 - i * 0.15);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.46); ctx.lineTo(x - len * 0.08, h * 0.1); ctx.lineTo(x, h * 0.46);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(160,240,255,0.95)';
    ctx.lineWidth = Math.max(2, len * 0.016);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(len * 0.42, 0);
    ctx.quadraticCurveTo(0, -h * 0.1, -len * 0.4, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 10; i += 1) {
      const x = -len * 0.4 + ((i * 37) % 100) / 100 * len * 0.84;
      const y = -h * 0.34 + ((i * 53) % 100) / 100 * h * 0.6;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, len * 0.009), 0, Math.PI * 2); ctx.fill();
    }
  } else if (p === 'bloodmoon') {
    // Deep red body, pale crescent moon on the flank, dark scale arcs.
    ctx.strokeStyle = 'rgba(30,4,10,0.55)';
    ctx.lineWidth = Math.max(1, len * 0.006);
    const r = len * 0.06;
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const x = -len * 0.34 + col * r * 1.6 + (row % 2) * r * 0.75;
        const y = -h * 0.3 + row * h * 0.2;
        ctx.beginPath(); ctx.arc(x, y, r, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }
    ctx.fillStyle = '#f7e8d8';
    ctx.beginPath(); ctx.arc(len * 0.02, -h * 0.05, h * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = flank;
    ctx.beginPath(); ctx.arc(len * 0.02 + h * 0.16, -h * 0.12, h * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,30,58,0.8)';
    ctx.beginPath(); ctx.ellipse(-len * 0.26, h * 0.16, len * 0.1, h * 0.13, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (p === 'gill') {
    ctx.fillStyle = 'rgba(24,40,72,0.85)';
    ctx.beginPath();
    ctx.ellipse(len * 0.3, -h * 0.04, len * 0.06, h * 0.22, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Mutation overlay, painted inside the clipped body after the pattern.
function paintMutation(ctx, mut, len, plan, phase) {
  const h = len * plan.depth;
  const kind = mut.overlay;
  if (kind === 'ghost') {
    ctx.fillStyle = 'rgba(220,248,255,0.45)';
    ctx.fillRect(-len / 2, -h / 2 - 2, len * 1.1, h + 4);
  } else if (kind === 'cracks') {
    ctx.strokeStyle = 'rgba(30,30,36,0.7)';
    ctx.lineWidth = Math.max(1.2, len * 0.008);
    for (let i = 0; i < 5; i += 1) {
      const x = len * (0.3 - i * 0.16);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.4);
      ctx.lineTo(x - len * 0.04, -h * 0.05);
      ctx.lineTo(x + len * 0.02, h * 0.3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(90,130,70,0.55)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(len * (0.2 - i * 0.17), -h * 0.36, len * 0.05, h * 0.09, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'bolts') {
    ctx.strokeStyle = 'rgba(255,244,140,0.95)';
    ctx.lineWidth = Math.max(1.6, len * 0.012);
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i += 1) {
      const x = len * (0.26 - i * 0.24);
      const flick = 0.6 + 0.4 * Math.sin(phase * 3 + i * 2.1);
      ctx.globalAlpha = flick;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.42);
      ctx.lineTo(x - len * 0.06, -h * 0.02);
      ctx.lineTo(x + len * 0.01, -h * 0.02);
      ctx.lineTo(x - len * 0.05, h * 0.42);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (kind === 'stars' || kind === 'galaxy') {
    if (kind === 'galaxy') {
      const neb = ctx.createRadialGradient(len * 0.05, 0, 2, len * 0.05, 0, len * 0.42);
      neb.addColorStop(0, 'rgba(232,168,242,0.55)');
      neb.addColorStop(0.55, 'rgba(106,42,154,0.35)');
      neb.addColorStop(1, 'rgba(42,16,82,0)');
      ctx.fillStyle = neb;
      ctx.fillRect(-len / 2, -h / 2 - 2, len * 1.1, h + 4);
    }
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 22; i += 1) {
      const x = -len * 0.44 + ((i * 41) % 100) / 100 * len * 0.9;
      const y = -h * 0.4 + ((i * 67) % 100) / 100 * h * 0.78;
      const tw = 0.55 + 0.45 * Math.sin(phase * 2 + i * 1.7);
      ctx.globalAlpha = tw;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1, len * 0.008) * tw + 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (kind === 'sparkle') {
    // Shiny / gold: four-point sparkles drifting over the flank.
    ctx.fillStyle = 'rgba(255,250,210,0.95)';
    for (let i = 0; i < 7; i += 1) {
      const x = -len * 0.4 + ((i * 43 + Math.floor(phase * 2) * 17) % 100) / 100 * len * 0.86;
      const y = -h * 0.34 + ((i * 59) % 100) / 100 * h * 0.66;
      const r = Math.max(2.2, len * 0.02) * (0.7 + 0.3 * Math.sin(phase * 3 + i));
      ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.28, y - r * 0.28);
      ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.28, y + r * 0.28);
      ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.28, y + r * 0.28);
      ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.28, y - r * 0.28);
      ctx.closePath(); ctx.fill();
    }
  }
}

/**
 * Draw one fish centered at (x, y), head toward +x before rotation.
 * opts: angle, flip (face left), thrash (swim phase in cycles), silhouette,
 * mutation ('stone'|'albino'|'gold'|'ghost'|'lightning'|'midnight'|'galaxy'
 * |'shiny'), shiny (bool). `species` may be an id string or species object.
 */
export function drawFish(ctx, speciesIn, x, y, length, opts = {}) {
  const { angle = 0, flip = false, thrash = 0, silhouette = false } = opts;
  const mut = silhouette ? null : mutationOf(opts);
  const species = fishArtFor(speciesIn);
  if (mut && mut.colors) species.colors = mut.colors;
  const plan = BODY[species.body] || BODY.carp;
  const len = length;
  const h = len * plan.depth;
  const phase = thrash * Math.PI * 2;
  const bend = Math.sin(phase);
  const fin = species.colors[3];
  const ink = 'rgb(7,22,36)';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);

  // Tail, wagging around the tail stock opposite the body bend.
  ctx.save();
  ctx.translate(-len * 0.34, -bend * len * 0.1);
  ctx.rotate(-bend * 0.34);
  ctx.fillStyle = silhouette ? ink : fin;
  ctx.globalAlpha = silhouette ? 1 : 0.92;
  tailPath(ctx, len, plan, bend);
  ctx.fill();
  ctx.restore();

  // The marlin's bill.
  if (species.body === 'marlin') {
    ctx.fillStyle = silhouette ? ink : '#6e4a0e';
    ctx.beginPath();
    ctx.moveTo(len * 0.46, -h * 0.1 + bend * len * 0.03);
    ctx.lineTo(len * 0.88, bend * len * 0.03);
    ctx.lineTo(len * 0.46, h * 0.08 + bend * len * 0.03);
    ctx.closePath(); ctx.fill();
  }

  // Glass Leviathan: swept crystal horns.
  if (species.body === 'leviathan' && !silhouette) {
    ctx.fillStyle = 'rgba(200,242,251,0.9)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.4, -h * 0.2 + s * h * 0.08);
      ctx.quadraticCurveTo(len * 0.24, -h * (0.62 + s * 0.1), len * 0.1, -h * (0.78 + s * 0.12));
      ctx.quadraticCurveTo(len * 0.26, -h * 0.34, len * 0.34, -h * 0.08);
      ctx.closePath(); ctx.fill();
    }
  }

  // Body with pattern clipped inside.
  bodyPath(ctx, len, plan, bend);
  if (silhouette) {
    ctx.fillStyle = ink;
    ctx.fill();
  } else {
    ctx.save();
    ctx.clip();
    paintPattern(ctx, species, len, plan);
    if (mut) paintMutation(ctx, mut, len, plan, phase);
    const sheen = ctx.createLinearGradient(0, -h / 2, 0, h * 0.1);
    sheen.addColorStop(0, 'rgba(255,255,255,0.32)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-len / 2, -h / 2 - 2, len * 1.1, h * 0.62);
    ctx.restore();
    bodyPath(ctx, len, plan, bend);
    ctx.strokeStyle = 'rgba(16,34,44,0.4)';
    ctx.lineWidth = Math.max(1.2, len * 0.007);
    ctx.stroke();
  }

  // Dorsal fin (none on the catfish — its whiskers are the tell). Shadows
  // seen from the raised camera show body+tail only: a tall dorsal there
  // reads as a shark fin, not a fish under the surface.
  if (plan.dorsal !== 'none' && !silhouette) {
    ctx.fillStyle = silhouette ? ink : fin;
    ctx.globalAlpha = silhouette ? 1 : 0.88;
    dorsalPath(ctx, len, plan, bend);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (!silhouette) {
    // Pectoral fin, flapping against the swim phase.
    ctx.save();
    ctx.translate(len * 0.18, h * 0.14);
    ctx.rotate(Math.sin(phase + 1.1) * 0.38);
    ctx.fillStyle = fin;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-len * 0.16, h * 0.3, -len * 0.24, h * 0.2);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.02, 0, 0);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;

    // Gill curve and mouth, shaped by the head.
    ctx.strokeStyle = 'rgba(16,34,44,0.45)';
    ctx.lineWidth = Math.max(1.4, len * 0.009);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(len * 0.28, bend * len * 0.02, h * 0.32, -1.1, 1.1);
    ctx.stroke();
    ctx.beginPath();
    if (species.body === 'bass' || species.body === 'mossback' || species.body === 'catfish') {
      ctx.arc(len * 0.4, h * 0.06, len * 0.07, -0.5, 1.4);
    } else if (species.body === 'pike') {
      ctx.moveTo(len * 0.53, bend * len * 0.03 + h * 0.02);
      ctx.lineTo(len * 0.3, h * 0.12);
    } else if (species.body !== 'marlin') {
      ctx.arc(len * 0.45, h * 0.06 + bend * len * 0.03, len * 0.028, 0, Math.PI * 2);
    }
    ctx.stroke();

    // Barbels (carp, koi, Mossback) and the catfish's long whiskers.
    if (['carp', 'mossback', 'catfish', 'bloodkoi'].includes(species.body)) {
      ctx.strokeStyle = 'rgba(40,36,28,0.75)';
      ctx.lineWidth = Math.max(1.2, len * 0.007);
      const reach = species.body === 'catfish' ? 0.34 : 0.14;
      const sway = Math.sin(phase + 0.6) * len * 0.02;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.44, h * 0.1 * s);
        ctx.quadraticCurveTo(
          len * (0.44 + reach * 0.6), h * 0.32 * s + sway,
          len * (0.4 + reach), h * 0.44 * s + sway,
        );
        ctx.stroke();
      }
    }

    // Eye with a highlight.
    const eyeX = len * (plan.snout === 'point' ? 0.38 : 0.34);
    const eyeY = -h * 0.14 + bend * len * 0.02;
    const eyeR = Math.max(1.9, Math.min(len * 0.027, h * 0.15));
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = (mut && mut.overlay === 'pinkeye') || species.pattern === 'bloodmoon'
      ? '#c81e3a' : '#14202a';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.55, eyeY - eyeR * 0.4, eyeR * 0.38, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// What a shadow looks like before sonar: the tell picks a generic body, so a
// fin shadow, a disc, a long shadow and a whiskered shadow already read as
// different animals. Sonar I (detail >= 1) reveals the true silhouette.
const TELL_BODY = { fin: 'perch', disc: 'disc', long: 'pike', whisker: 'catfish' };

/**
 * A cruising shadow UNDER the surface: dark silhouette, vertically squashed
 * by the 3/4 view, gliding with a slow tail wag and one faint ripple ring.
 * The scene lays a translucent water tint over it afterwards.
 */
export function drawFishShadow(ctx, x, y, length, dir, wobble, opts = {}) {
  const { detail = 0, alpha = 0.52, angle = 0 } = opts;
  const species = opts.species ? fishArtFor(opts.species) : null;
  const mut = mutationOf(opts);
  const body = detail >= 1 && species ? species.body
    : (species && TELL_BODY[species.tell]) || (species && species.body) || 'carp';
  ctx.save();
  const rip = 0.5 + 0.5 * Math.sin(wobble * 1.3);
  ctx.strokeStyle = `rgba(255,255,255,${0.07 + rip * 0.06})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(x, y + length * 0.05, length * (0.54 + rip * 0.06), length * 0.15, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = mut && mut.overlay === 'ghost' ? alpha * 0.55 : alpha;
  ctx.shadowColor = 'rgba(10,20,44,0.55)';
  ctx.shadowBlur = 7; // soft underwater edge, not a hard cutout
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, 0.58);
  ctx.translate(-x, -y);
  // Mutated shadows carry a faint tint of their mutation under the surface.
  const tint = mut && mut.colors ? mut.colors[1] : '#071624';
  drawFish(ctx, { body, colors: [tint, tint, tint, tint], pattern: 'none' },
    x, y, length, { flip: dir < 0, thrash: wobble / (Math.PI * 2), silhouette: !mut });
  if (mut && (mut.overlay === 'sparkle' || mut.overlay === 'galaxy' || mut.overlay === 'stars')) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(255,240,190,0.9)';
    for (let i = 0; i < 5; i += 1) {
      const sx = x + Math.sin(wobble * 1.7 + i * 2.4) * length * 0.3;
      const sy = y + Math.cos(wobble * 1.3 + i * 1.9) * length * 0.07;
      ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
