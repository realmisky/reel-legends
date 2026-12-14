// The lake simulation and every rule, Fish It-shaped. The loop: aim anywhere
// in the water, stop the cast luck meter (Miss-Good-Amazing-Perfect), wait
// out the nibble fake-outs, set the hook, and only then learn what the blind
// pool roll gave you — rarity tier, mutation, shiny, big, weight. The fight
// is momentum bar against the fish's archetype with two tension edges
// (snap / slack); difficulty comes from the rolled tier. Luck stacks from
// rod + bobber + enchant + cast zone + potion/rainbow/rain events into one
// number. Vex fishes his own RNG on his pier; beat his worth by 19:00.
// Rendering lives elsewhere; this file only moves state and emits events.
import {
  SPOTS, RODS, BOBBERS, POTION, ENCHANTS, RAIN, RAINBOW, MODES, DIFFICULTIES,
  START_TIMES, phaseOf, isGoldenHour, inReeds, clampWater, WATER,
  DAY_END_MIN, SPOT_SWITCH_MIN, MIN_PER_SEC,
} from './config.js';
import {
  RARITY, SPECIES, castZoneAt, rollSpecies, makeFish, speciesOdds,
} from './species.js';
import { makeRng } from './random.js';

// Fixed stage geometry (logical 1280x800) shared by scene, characters and HUD.
export const STAGE = {
  coleFeet: { x: 292, y: 708 },
  rodButt: { x: 372, y: 530 },
  rodLength: 452,
  dockLanding: { x: 458, y: 622 },
  castOrigin: { x: 566, y: 636 },
  boat: { x: 972, y: 682 },
  marloweBobber: { x: 806, y: 560 },
  vexFeet: { x: 1032, y: 372 },
};
// The fight track: 520 px tall on the right, fish and catch bar live on it.
export const TRACK = { x: 1164, y: 196, w: 58, h: 520 };

const IDLE_TIPS = [
  'Nothing in the water tells you, Cole. The roll is blind — stack luck.',
  'Stop the meter on PERFECT. That is +150% luck, free.',
  'Misty Lake is Mythic water. The Reef runs Epic and Legendary.',
  'Golden hour lets the Bloodmoon Koi into the pool. 1 in 1,000, Cole.',
  'Every 15th cast is a Rainbow cast. Watch the counter.',
  'Rain is luck weather, Cole. +25% for everyone, even Vex.',
  'Sell fish, buy luck. That is the whole game, and it works.',
];

export function makeWorld(seed = 1) {
  const world = {
    seed,
    rng: makeRng(seed),
    time: 0,
    phase: 'title', // title | play | catch | shop | index | results
    paused: false,
    menu: { row: 0, mode: 0, spot: 0, difficulty: 1, startTime: 2 },
    settings: null,
    clockMin: 360,
    day: 1,
    coins: 80,
    dayStartCoins: 80,
    earned: 0, // gross day worth: everything sold/found, before spending
    shopReturn: 'play',
    indexReturn: 'title',
    showControls: false,
    log: [],
    collection: {}, // speciesId -> { count, bestKg } — the Fish Index
    caught: 0,
    escaped: 0,
    snapped: 0,
    bestFish: null,
    gear: {
      rod: 0, rodsOwned: RODS.map((_, i) => i === 0),
      bobber: 0, bobbersOwned: BOBBERS.map((_, i) => i === 0),
      enchant: null, enchantStones: 0,
      potionCasts: 0,
      sonar: 0, // legacy field for the scene; sonar no longer exists
    },
    castCount: 0, // casts this day, drives the rainbow counter
    releaseLuck: 0, // one-cast bonus banked by releasing a fish
    spotIndex: 0,
    cast: null,
    shadows: [], // ambient life only: unlabeled, not targets, no species tell
    shadowSeq: 0,
    spawnTimer: 0,
    bubble: null,
    bubbleTimer: 5,
    pulses: [],
    particles: [],
    banner: null,
    vexBanner: null,
    tip: null,
    tipTimer: 20,
    catchCard: null,
    results: null,
    events: [],
    vexScore: 0,
    vexTimer: 12,
    vexCasts: 0,
    vexLuck: 0,
    vexPose: 'idle', // idle | cast | reel | win | lose
    vexPoseT: 0,
    vexBobber: null,
    target: 0,
    rain: false,
    rainT: 0,
    rainNext: 0,
  };

  function emit(type, extra = {}) {
    world.events.push({ type, ...extra });
  }
  function banner(text, sub, kind = 'info', dur = 2.2) {
    world.banner = { text, sub, kind, t: 0, dur };
  }
  function tip(text) {
    world.tip = { text, t: 0, dur: 4.5 };
  }
  function spot() { return SPOTS[world.spotIndex]; }
  function rod() { return RODS[world.gear.rod]; }
  function bobber() { return BOBBERS[world.gear.bobber]; }
  function enchant() {
    return ENCHANTS.find((e) => e.id === world.gear.enchant) || null;
  }
  function difficulty() { return DIFFICULTIES[world.settings ? world.settings.difficulty : 1]; }
  function golden() { return isGoldenHour(world.clockMin); }
  function challenge() {
    return world.settings && MODES[world.settings.mode].id === 'challenge';
  }
  world.spot = spot;
  world.rod = rod;
  world.bobber = bobber;
  world.enchant = enchant;
  world.golden = golden;
  world.barHeightPx = () => 120;
  // Day worth is gross earnings; buying luck must not punish the score.
  world.totalWorth = () => world.earned;
  world.unsoldValue = () => 0;

  /**
   * The luck stack, itemized. Total = rod + bobber (+golden bonus) +
   * enchant (conditional parts resolved now) + potion + release bank +
   * rain event; a live cast adds its zone bonus and rainbow bonus on top.
   */
  world.luckBreakdown = () => {
    const b = bobber();
    const e = enchant();
    const parts = {
      rod: rod().luck,
      bobber: b.luck + (b.nightLuck && golden() ? b.nightLuck : 0),
      enchant: e ? (e.luck || 0)
        + (e.goldenLuck && golden() ? e.goldenLuck : 0)
        + (e.rainLuck && world.rain ? e.rainLuck : 0) : 0,
      potion: world.gear.potionCasts > 0 ? POTION.luck : 0,
      release: world.releaseLuck,
      rain: world.rain ? RAIN.luck : 0,
      castZone: 0,
      rainbow: 0,
    };
    const c = world.cast;
    if (c && c.zoneBonus != null && c.state !== 'idle' && c.state !== 'charging') {
      parts.castZone = c.zoneBonus;
      parts.rainbow = c.rainbow ? RAINBOW.luck : 0;
      // The potion/release bank was spent into this cast; do not double count
      // if the counters were already decremented at release time.
      parts.potion = c.potionLuck || 0;
      parts.release = c.releaseLuck || 0;
    }
    parts.total = Object.values(parts).reduce((s, v) => s + v, 0);
    return parts;
  };
  world.totalLuck = () => world.luckBreakdown().total;
  world.mutationBonus = () => (bobber().mutationBonus || 0)
    + (enchant() ? enchant().mutationBonus || 0 : 0);
  world.shinyBonus = () => (bobber().shinyBonus || 0)
    + (enchant() ? enchant().shinyBonus || 0 : 0);
  world.rainbowEvery = () => {
    const e = enchant();
    return e && e.rainbowEvery ? e.rainbowEvery : RAINBOW.every;
  };
  /** Casts until the next rainbow cast (0 = the next cast IS rainbow). */
  world.castsToRainbow = () => {
    const every = world.rainbowEvery();
    return (every - ((world.castCount + 1) % every)) % every;
  };

  function freshCast(aimPoint) {
    return {
      state: 'idle',
      aimPoint: aimPoint || { x: 920, y: 520 },
      power: 0, sweepT: 0, swing: 0, marker: 0, markerDir: 1,
      zone: null, zoneBonus: null, rainbow: false,
      potionLuck: 0, releaseLuck: 0, castLuck: 0,
      flyT: 0, flyFrom: null, flyTo: null,
      bobber: null, lure: null, bubble: false,
      sinkT: 0, workT: 0, pressT: 0, pressHeld: false, retrieving: false,
      biteTimer: 0, nibble: null, biteT: 0, biteWindow: 0.65,
      rolledFish: null, junk: null,
      fight: null, lift: null, snag: null,
    };
  }
  world.cast = freshCast();

  /** Free-aim: the bobber lands where you aim in the water. No power gate. */
  world.projectedLanding = () => clampWater({ ...world.cast.aimPoint });

  // ---- ambient shadows (atmosphere only) ------------------------------------
  const AMBIENT_BODIES = ['carp', 'perch', 'bass', 'pike', 'disc'];
  function spawnShadow(fromEdge = false) {
    const x = fromEdge
      ? (world.rng.chance(0.5) ? WATER.x0 + 30 : WATER.x1 - 30)
      : world.rng.range(WATER.x0 + 70, WATER.x1 - 50);
    const y = world.rng.range(WATER.y0 + 34, WATER.y1 - 30);
    const length = world.rng.range(52, 168);
    const shadow = {
      id: (world.shadowSeq += 1),
      x, y, homeY: y,
      dir: world.rng.chance(0.5) ? 1 : -1,
      speed: world.rng.range(13, 30),
      wobble: world.rng.range(0, 6.28),
      length,
      // Generic silhouette for the scene's shadow painter; not a real fish.
      species: { body: world.rng.pick(AMBIENT_BODIES), tell: null, colors: ['#071624', '#071624', '#071624', '#071624'], pattern: 'none' },
      state: 'cruise', scareT: 0, interest: 0, vexMark: 0,
    };
    world.shadows.push(shadow);
    return shadow;
  }
  function spawnShadows() {
    world.shadows = [];
    const n = spot().id === 'misty' ? 6 : 5;
    for (let i = 0; i < n; i += 1) spawnShadow();
  }
  spawnShadows();

  function splash(x, y, count, power = 1) {
    for (let i = 0; i < count; i += 1) {
      world.particles.push({
        kind: 'drop', x, y,
        vx: world.rng.range(-70, 70) * power,
        vy: world.rng.range(-190, -60) * power,
        life: 0, dur: world.rng.range(0.35, 0.8), size: world.rng.range(1.6, 3.6),
      });
    }
    world.particles.push({ kind: 'ring', x, y, life: 0, dur: 1.1, size: 6, grow: 46 * power });
  }
  function sparkle(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      world.particles.push({
        kind: 'spark', x: x + world.rng.range(-50, 50), y: y + world.rng.range(-30, 20),
        vx: world.rng.range(-16, 16), vy: world.rng.range(-46, -14),
        life: 0, dur: world.rng.range(0.6, 1.3), size: world.rng.range(2, 4.4),
      });
    }
  }

  /** Every cast pays something: a small find when the fish gets away. */
  function consolation() {
    const coins = world.rng.int(3, 8);
    world.coins += coins;
    world.earned += coins;
    return coins;
  }

  world.startDay = () => {
    const m = world.menu;
    world.settings = { mode: m.mode, spot: m.spot, difficulty: m.difficulty, startTime: m.startTime };
    world.spotIndex = m.spot;
    world.clockMin = START_TIMES[m.startTime].minutes;
    world.dayStartCoins = world.coins;
    world.earned = 0;
    world.target = 0; // the target is Vex's live worth, not a fixed number
    world.log = [];
    world.caught = 0; world.escaped = 0; world.snapped = 0;
    world.bestFish = null;
    world.vexScore = 0; world.vexCasts = 0;
    world.vexLuck = difficulty().vexLuck;
    world.vexTimer = world.rng.range(10, 16);
    world.vexPose = 'idle'; world.vexBanner = null; world.vexBobber = null;
    world.castCount = 0; world.releaseLuck = 0;
    world.rain = false; world.rainT = 0;
    world.rainNext = world.rng.range(70, 150);
    world.cast = freshCast();
    world.phase = 'play';
    world.paused = false;
    world.results = null;
    world.bubble = null; world.bubbleTimer = 6;
    spawnShadows();
    banner(spot().name.toUpperCase(), challenge()
      ? `Out-earn Vex (LUCK +${world.vexLuck}%) before 19:00` : 'A quiet day on the water', 'spot', 3);
    tip('Aim anywhere, Cole. Stop the meter on PERFECT.');
    emit('start');
    syncContract();
  };

  function endDay() {
    const worth = world.totalWorth();
    world.results = {
      worth, target: world.vexScore, challenge: challenge(),
      win: !challenge() || worth > world.vexScore,
      vexScore: world.vexScore, vexLuck: world.vexLuck,
      caught: world.caught, escaped: world.escaped, snapped: world.snapped,
      bestFish: world.bestFish,
      totalKg: world.log.reduce((s, f) => s + (f.kg || 0), 0),
      collectionCount: Object.keys(world.collection).length,
      speciesTotal: SPECIES.length,
      luck: world.luckBreakdown().total,
    };
    world.phase = 'results';
    world.vexPose = world.results.win ? 'lose' : 'win';
    emit('dayEnd', { win: world.results.win });
  }

  function switchSpot(index) {
    if (index === world.spotIndex || world.cast.state !== 'idle') return;
    world.spotIndex = index;
    world.clockMin = Math.min(DAY_END_MIN, world.clockMin + SPOT_SWITCH_MIN);
    world.bubble = null;
    spawnShadows();
    banner(spot().name.toUpperCase(), spot().tag, 'spot', 2.6);
    emit('spot');
  }

  function endCast() {
    const aim = world.cast.aimPoint;
    world.cast = freshCast(aim);
  }

  // ---- cast: the luck meter ---------------------------------------------------
  function releaseCast() {
    const c = world.cast;
    const zone = castZoneAt(c.marker);
    c.zone = zone;
    c.zoneBonus = zone.bonus;
    world.castCount += 1;
    c.rainbow = world.castCount % world.rainbowEvery() === 0;
    // Spend the one-cast banks into this cast.
    c.potionLuck = world.gear.potionCasts > 0 ? POTION.luck : 0;
    if (world.gear.potionCasts > 0) world.gear.potionCasts -= 1;
    c.releaseLuck = world.releaseLuck;
    world.releaseLuck = 0;
    c.state = 'flying'; // before the stack calc so zone/rainbow count in
    c.castLuck = world.luckBreakdown().total;
    c.flyTo = world.projectedLanding();
    c.flyFrom = { x: 706, y: 296 };
    c.flyT = 0;
    c.swing = 1;
    if (c.rainbow) {
      banner('RAINBOW CAST!', `${zone.name} +${zone.bonus}% · rainbow +${RAINBOW.luck}% · LUCK +${c.castLuck}%`, 'rainbow', 2.2);
      emit('rainbow');
    } else {
      banner(`${zone.name}!`, `Cast luck +${zone.bonus}% · LUCK +${c.castLuck}% total`,
        zone.name === 'PERFECT' ? 'great' : zone.name === 'MISS' ? 'info' : 'spot', 1.5);
    }
    emit('castZone', { zone: zone.name, bonus: zone.bonus });
    emit('cast');
  }

  function landBobber() {
    const c = world.cast;
    c.bobber = { ...c.flyTo };
    c.lure = { ...c.flyTo };
    c.bubble = Boolean(world.bubble
      && Math.hypot(world.bubble.x - c.bobber.x, world.bubble.y - c.bobber.y) < 48);
    if (c.bubble) { world.bubble = null; banner('BUBBLE RING!', 'Fish are feeding here — fast bite', 'great', 1.6); }
    splash(c.bobber.x, c.bobber.y, 10, 0.7);
    if (c.rainbow) sparkle(c.bobber.x, c.bobber.y - 10, 18);
    emit('plop');
    for (const s of world.shadows) {
      if (Math.hypot(s.x - c.bobber.x, s.y - c.bobber.y) < 60 && s.state === 'cruise') {
        s.state = 'scared'; s.scareT = 2;
        s.dir = s.x >= c.bobber.x ? 1 : -1;
      }
    }
    if (inReeds(spot(), c.bobber.x, c.bobber.y) && world.rng.chance(0.8)) {
      c.state = 'snag';
      c.snag = { t: 3, wiggles: 0, lastDir: 0 };
      banner('SNAGGED IN THE REEDS!', 'Wiggle A / D, alternating, fast!', 'bad', 2);
      emit('snag');
      return;
    }
    c.sinkT = 0.6;
    c.workT = 0;
    // Blind wait: bite timer, then nibble fake-outs, then the kerplunk.
    const rate = spot().biteRate * (c.bubble ? 1.9 : 1);
    c.biteTimer = world.rng.range(2.2, 5.2) / rate;
    c.state = 'work';
  }

  function twitch() {
    const c = world.cast;
    if (c.sinkT > 0) return;
    world.pulses.push({ x: c.lure.x, y: c.lure.y, t: 0, radius: 90 });
    splash(c.lure.x, c.lure.y, 3, 0.35);
    emit('twitch');
    // Working the lure hurries the bite; spamming it does not stack.
    c.biteTimer = Math.max(0.4, c.biteTimer - 0.45);
  }

  function startNibble() {
    const c = world.cast;
    c.state = 'nibble';
    const rate = spot().biteRate * (c.bubble ? 1.9 : 1);
    c.nibble = {
      left: world.rng.int(1, 4), // 1-4 fake-outs, bite guaranteed after
      timer: world.rng.range(0.5, 0.95) / rate,
      rate, dipT: 0,
    };
  }

  /** The blind roll happens here, at the bite — never before. */
  function rollCatch() {
    const c = world.cast;
    if (world.rng.chance(0.04)) {
      const treasure = world.rng.chance(0.12);
      c.junk = treasure
        ? { junk: true, name: 'Lost Lure Part', displayName: 'Lost Lure Part', value: 60, baseValue: 60, kg: 0.2, cm: 12 }
        : {
          junk: true, name: world.rng.pick(['Old Boot', 'Tin Can', 'Bent Spoon']),
          value: world.rng.int(4, 9), baseValue: 6, kg: 0.4, cm: 28,
        };
      c.junk.displayName = c.junk.name;
      c.rolledFish = null;
      return;
    }
    c.junk = null;
    const species = rollSpecies(
      world.rng, spot(), phaseOf(world.clockMin), golden(), c.castLuck,
    );
    c.rolledFish = makeFish(world.rng, species, {
      mutationBonus: world.mutationBonus(),
      shinyBonus: world.shinyBonus(),
    });
    c.rolledFish.odds = speciesOdds(spot(), phaseOf(world.clockMin), species.id);
    c.rolledFish.castLuck = c.castLuck;
  }

  function startBite() {
    const c = world.cast;
    rollCatch();
    if (c.junk) { landCatch(c.junk, { junk: true }); return; }
    c.state = 'bite';
    c.biteT = 0;
    const tier = c.rolledFish.species.rarity;
    c.biteWindow = Math.max(0.42, 0.7 - tier * 0.045);
    splash(c.lure.x, c.lure.y, 16, 1);
    banner('BITE!', 'SPACE — set the hook!', 'bite', 1.1);
    emit('bite');
  }

  function fleeBiter(text, sub) {
    world.escaped += 1;
    const coins = consolation();
    banner(text, `${sub} (+${coins} coins in the weeds)`, 'bad', 2);
    emit('escape');
    endCast();
  }

  function setHook() {
    const c = world.cast;
    const perfect = c.biteT <= 0.18;
    const fish = c.rolledFish;
    const diff01 = fish.difficulty / 100;
    c.fight = {
      fish, perfectHook: perfect,
      meter: perfect ? 0.45 : 0.30,
      barY: 0.5, barVel: 0, fishY: 0.5, fishTarget: 0.5,
      retargetT: 0.4, dartPhase: 'none', dartT: 0,
      surgeTimer: world.rng.range(1.7, 2.7),
      surge: { phase: 'none', t: 0, golden: false },
      surgeCount: 0,
      goldenRolled: world.rng.chance(golden() ? 0.3 : 0.1),
      goldenRelease: false,
      snap: 0, slackT: 0, warning: false, creakT: 0,
      perfectFight: true, age: 0, jumpT: 0, reelClickT: 0,
      lean: 0, prevHold: true, diff01, inBar: false, slackWarn: false,
    };
    c.state = 'fight';
    const tier = fish.species.rarity;
    if (perfect) banner('PERFECT HOOK!', 'Meter starts high — keep it in the bar', 'great', 1.6);
    else if (tier >= 4) banner('SOMETHING HUGE!', `${RARITY[tier].name} water, Cole — hold on!`, `rarity${tier}`, 2);
    else if (tier >= 2) banner('STRONG PULL!', 'This one has weight behind it', `rarity${tier}`, 1.6);
    else banner('HOOKED!', 'Keep the fish inside your bar', 'info', 1.5);
    if (fish.kg > rod().maxKg) {
      tip(`That feels over ${rod().maxKg} kg, Cole. The ${rod().name} cannot lift it.`);
    }
    emit('hook', { perfect });
  }

  // ---- fight -------------------------------------------------------------------
  function retargetFish(f) {
    const arch = f.fish.species.archetype;
    const r = world.rng;
    if (arch === 'mixed') {
      f.fishTarget = r.range(0.05, 0.95);
      f.retargetT = r.range(0.55, 1.25) / (0.6 + f.diff01);
    } else if (arch === 'smooth') {
      f.fishTarget = Math.max(0.06, Math.min(0.94, f.fishY + r.range(-0.38, 0.38)));
      f.retargetT = r.range(1.3, 2.3);
    } else if (arch === 'sinker') {
      f.fishTarget = r.chance(0.72) ? r.range(0.02, 0.3) : r.range(0.55, 0.9);
      f.retargetT = r.range(0.9, 1.7);
    } else if (arch === 'floater') {
      f.fishTarget = r.chance(0.72) ? r.range(0.7, 0.98) : r.range(0.1, 0.45);
      f.retargetT = r.range(0.9, 1.7);
    } else { // dart: telegraph shake, then jump
      f.dartPhase = 'telegraph';
      f.dartT = 0.35;
      const jump = (0.16 + f.diff01 * 0.3) * (r.chance(0.5) ? 1 : -1);
      f.fishTarget = Math.max(0.03, Math.min(0.97, f.fishY + jump));
      f.retargetT = r.range(0.9, 1.6) / (0.6 + f.diff01 * 0.7);
    }
  }

  function loseFish(kind) {
    const c = world.cast;
    const coins = consolation();
    if (kind === 'snap') {
      world.snapped += 1;
      banner('LINE SNAPPED!', `Release through a surge, Cole (+${coins} coins)`, 'bad', 2.2);
      tip('When it surges and the fish is out of your bar — let go.');
      emit('snap');
    } else if (kind === 'slack') {
      world.escaped += 1;
      banner('SLACK LINE!', `The hook dropped out (+${coins} coins)`, 'bad', 2.2);
      tip('Fish on the bottom and no pressure — the hook falls out.');
      emit('escape');
    } else if (kind === 'heavy') {
      world.escaped += 1;
      const fish = c.fight.fish;
      banner('TOO HEAVY!', `${fish.displayName}, ${fish.kg.toFixed(1)} kg — rod max ${rod().maxKg} kg (+${coins} coins)`, 'bad', 2.8);
      tip('Buy max kg at Marlowe\'s, Cole. Carbon lifts 50, Ice lifts 750.');
      emit('escape');
    } else {
      world.escaped += 1;
      banner('IT SHOOK FREE!', `Meter empty, fish gone (+${coins} coins)`, 'bad', 2.2);
      emit('escape');
    }
    if (c.lure) splash(c.lure.x, c.lure.y, 14, 0.9);
    endCast();
  }

  function stepFight(dt, frame) {
    const c = world.cast;
    const f = c.fight;
    f.age += dt;
    f.lean = frame.lean || 0;

    f.retargetT -= dt;
    if (f.dartPhase === 'telegraph') {
      f.dartT -= dt;
      if (f.dartT <= 0) { f.dartPhase = 'dart'; f.dartT = 0.22; emit('jump'); }
    } else if (f.dartPhase === 'dart') {
      f.dartT -= dt;
      if (f.dartT <= 0) f.dartPhase = 'none';
    } else if (f.retargetT <= 0) retargetFish(f);

    if (f.surge.phase === 'none') {
      f.surgeTimer -= dt;
      if (f.surgeTimer <= 0 && f.age > 1) {
        f.surgeCount += 1;
        f.surge = {
          phase: 'telegraph', t: 0.45,
          golden: f.goldenRolled && f.surgeCount === 2,
        };
        if (f.surge.golden) { banner('GOLDEN SURGE!', 'Release as it peaks!', 'great', 1.8); emit('golden'); }
      }
    } else {
      f.surge.t -= dt;
      if (f.surge.phase === 'telegraph' && f.surge.t <= 0) {
        f.surge.phase = 'active'; f.surge.t = 0.85; f.jumpT = 0.55;
        emit('jump');
      } else if (f.surge.phase === 'active' && f.surge.t <= 0) {
        f.surge = { phase: 'none', t: 0, golden: false };
        f.surgeTimer = world.rng.range(2.4, 4.2) / (0.7 + f.diff01 * 0.6);
      }
    }
    const surging = f.surge.phase === 'active';
    if (f.jumpT > 0) f.jumpT -= dt;

    // Golden surge: releasing near the peak pays +25% on the reveal.
    const surgeAge = surging ? 0.85 - f.surge.t : -1;
    if (f.surge.golden && surging && f.prevHold && !frame.hold
      && Math.abs(surgeAge - 0.42) <= 0.25 && !f.goldenRelease) {
      f.goldenRelease = true;
      banner('GOLDEN RELEASE!', '+25% value on this fish', 'great', 2);
      sparkle(c.lure.x, c.lure.y - 30, 22);
      emit('golden');
    }
    f.prevHold = frame.hold;

    const speed = (0.42 + f.diff01 * 0.78)
      * (surging ? 1.7 : 1) * (f.dartPhase === 'dart' ? 3.1 : 1)
      * (f.dartPhase === 'telegraph' ? 0.12 : 1);
    const dy = f.fishTarget - f.fishY;
    const step = Math.max(-speed * dt, Math.min(speed * dt, dy));
    f.fishY = Math.max(0.02, Math.min(0.98, f.fishY + step));

    // Player bar: momentum physics, hold rises, release falls, floor bounce.
    const half = (world.barHeightPx() / TRACK.h) / 2;
    f.barVel += (frame.hold ? 3.4 : -3.4) * dt;
    f.barVel = Math.max(-1.15, Math.min(1.15, f.barVel));
    f.barY += f.barVel * dt;
    if (f.barY < half) {
      f.barY = half;
      if (f.barVel < 0) f.barVel = -f.barVel * (2 / 3);
    }
    if (f.barY > 1 - half) {
      f.barY = 1 - half;
      if (f.barVel > 0) f.barVel = -f.barVel * 0.3;
    }

    const inBar = Math.abs(f.fishY - f.barY) <= half;
    f.inBar = inBar;
    if (!inBar && f.age > 0.6) f.perfectFight = false;
    // Rod Speed % fills the catch meter faster.
    const fill = 0.16 * (1 + rod().speed * 0.035);
    f.meter += (inBar ? fill : -0.22) * dt;
    f.meter = Math.max(0, Math.min(1, f.meter));

    // Two-edge tension. Snap edge: holding through a surge, fish outside bar.
    const fishSide = f.fishY >= f.barY ? 1 : -1;
    const leanMod = f.lean === fishSide ? 0.6 : (f.lean === -fishSide ? 1.4 : 1);
    if (surging && frame.hold && !inBar) {
      f.snap += dt * 0.85 * leanMod;
    } else {
      f.snap = Math.max(0, f.snap - dt * 0.3);
    }
    f.warning = f.snap > 0.38 || (surging && frame.hold && !inBar);
    if (f.warning) {
      f.creakT -= dt;
      if (f.creakT <= 0) { f.creakT = 0.28; emit('creak'); }
    }
    // Slack edge: fish on the bottom, no input, 2.5 s and the hook drops.
    if (f.fishY < 0.09 && !frame.hold) f.slackT += dt;
    else f.slackT = Math.max(0, f.slackT - dt * 2);
    f.slackWarn = f.slackT > 1.1;

    if (frame.hold) {
      f.reelClickT -= dt;
      if (f.reelClickT <= 0) { f.reelClickT = 0.15; emit('reel', { tension: f.snap }); }
    }

    if (f.snap >= 1) { loseFish('snap'); return; }
    if (f.slackT >= 2.5) { loseFish('slack'); return; }
    if (f.meter >= 1) {
      // Max kg gate: over the rod's capacity, it tears free at the lift.
      if (f.fish.kg > rod().maxKg) { loseFish('heavy'); return; }
      c.state = 'lift';
      c.lift = {
        marker: 0, t: 0,
        // Legendary+ lifts in slow motion: wider timing, bigger moment.
        period: f.fish.species.rarity >= 4 ? 1.5 : 0.9,
        zoneW: Math.max(0.1, Math.min(0.34, 0.36 - f.fish.kg * 0.011)),
      };
      banner('AT THE BOAT!', 'SPACE in the gold to lift it', 'bite', 1.6);
      emit('lift');
      return;
    }
    if (f.meter <= 0) loseFish('escape');
  }

  /** Screen point of the fighting fish (also where the line ends). */
  world.fishPoint = () => {
    const c = world.cast;
    if (!c.fight || !c.lure) return null;
    const f = c.fight;
    const t = Math.min(1, f.meter) * 0.85;
    const x = c.lure.x + (STAGE.dockLanding.x - c.lure.x) * t;
    let y = c.lure.y + (STAGE.dockLanding.y - c.lure.y) * t;
    const airborne = f.jumpT > 0 || c.state === 'lift';
    if (f.jumpT > 0) {
      const p = 1 - f.jumpT / 0.55;
      y -= Math.sin(p * Math.PI) * 104;
    }
    if (c.state === 'lift') y -= 46 + Math.sin(world.time * 6) * 8;
    return { x, y, airborne, jumpP: f.jumpT > 0 ? 1 - f.jumpT / 0.55 : 0 };
  };

  // ---- reveal / catch resolution ------------------------------------------------
  function landCatch(fish, opts = {}) {
    const c = world.cast;
    const f = c.fight;
    let newEntry = false;
    if (!opts.junk) {
      if (f && f.goldenRelease) fish.value = Math.round(fish.value * 1.25);
      fish.goldenRelease = Boolean(f && f.goldenRelease);
      fish.perfectFight = Boolean(f && f.perfectFight);
      fish.perfectHook = Boolean(f && f.perfectHook);
      const entry = world.collection[fish.species.id];
      newEntry = !entry;
      const rec = entry || { count: 0, bestKg: 0 };
      rec.count += 1;
      rec.bestKg = Math.max(rec.bestKg, fish.kg);
      world.collection[fish.species.id] = rec;
      world.caught += 1;
      if (!world.bestFish || fish.value > world.bestFish.value) world.bestFish = fish;
      // Enchant Stone: 1-in-100 catch drop, rolled at Marlowe's.
      if (world.rng.chance(0.01)) {
        world.gear.enchantStones += 1;
        fish.enchantStone = true;
      }
      if (fish.species.rarity >= 6 && challenge()) {
        world.vexPose = 'lose'; world.vexPoseT = 3;
        tip('Vex, from his pier: "NO WAY."');
      }
    }
    fish.disposition = 'pending';
    fish.spot = spot().name;
    fish.atMin = world.clockMin;
    world.log.push(fish);
    splash(STAGE.dockLanding.x, STAGE.dockLanding.y,
      16 + Math.min(22, (fish.kg || 1) * 1.6), 1 + Math.min(0.7, (fish.kg || 1) * 0.05));
    sparkle(STAGE.dockLanding.x, STAGE.dockLanding.y - 60,
      !opts.junk && fish.species.rarity >= 3 ? 34 : 14);
    world.catchCard = {
      fish, t: 0, count: world.caught, junk: Boolean(opts.junk),
      newEntry,
      flash: !opts.junk && fish.species.rarity >= 4,
    };
    world.phase = 'catch';
    emit('landed', { rarity: opts.junk ? 0 : fish.species.rarity });
    if (!opts.junk && (fish.mutation || fish.shiny)) emit('mutation');
  }

  function decideCatch(decision) {
    const card = world.catchCard;
    if (!card) return;
    const fish = card.fish;
    if (decision === 'release') {
      fish.disposition = 'released';
      world.releaseLuck = 25;
      tip(card.junk ? 'Back it goes.' : 'Released. The lake remembers — +25% luck next cast.');
      emit('plop');
    } else {
      fish.disposition = 'sold';
      world.coins += fish.value;
      world.earned += fish.value;
      emit('coin');
    }
    world.catchCard = null;
    world.phase = 'play';
    endCast();
  }

  // ---- shop: buying luck ---------------------------------------------------------
  world.shopAction = (action) => {
    const deny = (name, price) => {
      banner('NOT ENOUGH COINS', `${name} costs ${price}`, 'bad', 1.8);
      emit('denied');
    };
    if (action.startsWith('rod:')) {
      const i = Number(action.slice(4));
      if (world.gear.rodsOwned[i]) { world.gear.rod = i; emit('ui'); }
      else if (world.coins >= RODS[i].price) {
        world.coins -= RODS[i].price;
        world.gear.rodsOwned[i] = true; world.gear.rod = i;
        banner(RODS[i].name.toUpperCase(),
          `LUCK +${RODS[i].luck}% · Speed ${RODS[i].speed}% · Max ${RODS[i].maxKg} kg`, 'great', 2.2);
        emit('coin');
      } else deny(RODS[i].name, RODS[i].price);
    } else if (action.startsWith('bobber:')) {
      const i = Number(action.slice(7));
      if (world.gear.bobbersOwned[i]) { world.gear.bobber = i; emit('ui'); }
      else if (world.coins >= BOBBERS[i].price) {
        world.coins -= BOBBERS[i].price;
        world.gear.bobbersOwned[i] = true; world.gear.bobber = i;
        banner(BOBBERS[i].name.toUpperCase(), `LUCK +${BOBBERS[i].luck}%`, 'great', 2.2);
        emit('coin');
      } else deny(BOBBERS[i].name, BOBBERS[i].price);
    } else if (action === 'potion') {
      if (world.coins >= POTION.price) {
        world.coins -= POTION.price;
        world.gear.potionCasts += POTION.casts;
        banner('LUCK POTION!', `+${POTION.luck}% luck for ${POTION.casts} casts`, 'great', 2.2);
        emit('coin');
      } else deny(POTION.name, POTION.price);
    } else if (action === 'enchant') {
      if (world.gear.enchantStones <= 0) {
        banner('NO ENCHANT STONE', 'They drop 1-in-100 catches, Cole', 'bad', 1.8);
        emit('denied');
      } else {
        world.gear.enchantStones -= 1;
        const rolled = world.rng.pick(ENCHANTS);
        world.gear.enchant = rolled.id;
        banner(rolled.name.toUpperCase(), rolled.effect, 'rainbow', 2.6);
        emit('rainbow');
      }
    } else if (action === 'sellAll') {
      // Legacy autopilot action: catches sell at the card, nothing to bulk-sell.
      emit('ui');
    }
  };

  // ---- ambient simulation ---------------------------------------------------------
  function stepShadows(dt) {
    for (const s of world.shadows) {
      s.wobble += dt * (2 + s.speed * 0.04);
      if (s.state === 'scared') {
        s.scareT -= dt;
        s.x += s.dir * s.speed * 2.6 * dt;
        s.x = Math.max(WATER.x0 + 26, Math.min(WATER.x1 - 26, s.x));
        if (s.scareT <= 0) { s.state = 'cruise'; s.homeY = s.y; }
      } else {
        s.x += s.dir * s.speed * dt;
        s.y += Math.sin(s.wobble) * 5 * dt + (s.homeY - s.y) * 0.12 * dt;
        if (s.x > WATER.x1 - 40) { s.x = WATER.x1 - 40; s.dir = -1; }
        if (s.x < WATER.x0 + 40) { s.x = WATER.x0 + 40; s.dir = 1; }
      }
      s.y = Math.max(WATER.y0 + 16, Math.min(WATER.y1 - 12, s.y));
    }
    if (world.phase === 'play') {
      const want = spot().id === 'misty' ? 6 : 5;
      if (world.shadows.length < want) {
        world.spawnTimer -= dt;
        if (world.spawnTimer <= 0) {
          world.spawnTimer = world.rng.range(2.5, 5);
          spawnShadow(true);
        }
      }
    }
  }

  /**
   * Vex fishes his pier on his own RNG timer with a visible luck stack:
   * same pool table, his luck, occasional Perfect/rainbow spikes. His
   * catches banner by rarity color and add to his worth — pressure without
   * stealing. Rain luck applies to him too.
   */
  function stepVex(dt) {
    if (world.vexPoseT > 0) {
      world.vexPoseT -= dt;
      if (world.vexPoseT <= 0) world.vexPose = 'idle';
    }
    if (world.vexBanner) {
      world.vexBanner.t += dt;
      if (world.vexBanner.t > world.vexBanner.dur) world.vexBanner = null;
    }
    if (!challenge() || world.phase !== 'play') return;
    world.vexTimer -= dt;
    if (world.vexTimer > 3 && world.vexPose === 'idle') {
      world.vexPose = 'cast';
      world.vexBobber = { x: 920 + Math.sin(world.time * 0.3) * 60, y: 430 };
    } else if (world.vexTimer <= 3 && world.vexTimer > 0) {
      world.vexPose = 'reel';
    }
    if (world.vexTimer > 0) return;
    const [lo, hi] = difficulty().vexInterval;
    world.vexTimer = world.rng.range(lo, hi);
    world.vexCasts += 1;
    const rainbow = world.vexCasts % RAINBOW.every === 0;
    const perfect = world.rng.chance(0.22);
    const luck = world.vexLuck + (perfect ? 150 : 0)
      + (rainbow ? RAINBOW.luck : 0) + (world.rain ? RAIN.luck : 0);
    const species = rollSpecies(world.rng, spot(), phaseOf(world.clockMin), golden(), luck);
    const fish = makeFish(world.rng, species, {});
    fish.odds = speciesOdds(spot(), phaseOf(world.clockMin), species.id);
    // Vex's rod caps at 50 kg too — the huge ones tear free on him as well.
    if (fish.kg > 50) {
      world.vexBanner = {
        text: `VEX lost a ${RARITY[species.rarity].name.toUpperCase()} ${fish.displayName} — too heavy for his rod!`,
        color: RARITY[species.rarity].color, rarity: species.rarity, t: 0, dur: 3.4,
      };
      world.vexPose = 'lose'; world.vexPoseT = 2.2;
      return;
    }
    world.vexScore += fish.value;
    world.vexPose = species.rarity >= 3 ? 'win' : 'idle';
    world.vexPoseT = species.rarity >= 3 ? 2.6 : 0;
    world.vexBobber = null;
    const tier = RARITY[species.rarity];
    world.vexBanner = {
      text: `VEX caught ${tier.name.toUpperCase()} ${fish.displayName} — 1 in ${fish.odds}! +${fish.value}`,
      color: tier.color, rarity: species.rarity, t: 0, dur: 3.4,
    };
    if (species.rarity >= 3) {
      banner(`VEX: ${tier.name.toUpperCase()}!`,
        `${fish.displayName}, 1 in ${fish.odds} — Vex worth ${world.vexScore}`, `rarity${species.rarity}`, 2.4);
      emit('vexCatch', { rarity: species.rarity });
    }
  }

  function stepRain(dt) {
    if (world.phase !== 'play') return;
    if (world.rain) {
      world.rainT -= dt;
      if (world.rainT <= 0) {
        world.rain = false;
        world.rainNext = world.rng.range(90, 200);
        tip('Rain is done, Cole. The luck weather passed.');
      }
      return;
    }
    world.rainNext -= dt;
    if (world.rainNext <= 0) {
      world.rain = true;
      world.rainT = RAIN.durationSec;
      banner('RAIN!', `Luck weather: +${RAIN.luck}% luck for everyone`, 'spot', 2.4);
      emit('rain');
    }
  }

  function stepBubble(dt) {
    if (world.bubble) {
      world.bubble.t += dt;
      if (world.bubble.t > world.bubble.dur) world.bubble = null;
      return;
    }
    world.bubbleTimer -= dt;
    if (world.bubbleTimer <= 0) {
      world.bubbleTimer = world.rng.range(9, 16);
      world.bubble = {
        x: world.rng.range(WATER.x0 + 120, WATER.x1 - 90),
        y: world.rng.range(WATER.y0 + 60, WATER.y1 - 60),
        t: 0, dur: 13,
      };
    }
  }

  // ---- scene state contract -----------------------------------------------------
  // The scene agent reads exactly these fields off world; keep them synced
  // every step. colePose: idle|charging|cast|reel|lift|celebrate.
  // vexPose: idle|cast|reel|win|lose. fightFish.leap is 0..1 jump progress.
  function syncContract() {
    const c = world.cast;
    world.spotId = spot().id;
    world.timeOfDay = world.clockMin; // minutes since midnight (scene contract)
    world.goldenHour = golden();
    world.rainbowCast = Boolean(c.rainbow && c.state !== 'idle' && c.state !== 'charging');
    world.ambientShadows = world.shadows.map((s) => ({
      x: s.x, y: s.y, scale: s.length / 100, dir: s.dir,
    }));
    if (world.phase === 'catch') world.colePose = 'celebrate';
    else if (world.phase !== 'play') world.colePose = 'idle';
    else if (c.state === 'charging') world.colePose = 'charging';
    else if (c.state === 'flying') world.colePose = 'cast';
    else if (c.state === 'fight') world.colePose = 'reel';
    else if (c.state === 'lift') world.colePose = 'lift';
    else world.colePose = 'idle';
    // Rod bend 0..1 from cast/fight load.
    let bend = 0.05;
    if (c.state === 'charging') bend = 0.1 + Math.abs(c.marker - 0.5) * 0.3;
    else if (c.state === 'flying') bend = 0.1 + Math.sin(Math.min(1, c.swing) * Math.PI) * 0.4;
    else if (c.state === 'lift') bend = 0.55;
    else if (c.state === 'fight' && c.fight) {
      bend = Math.min(1, 0.25 + c.fight.snap * 0.5
        + (c.fight.surge.phase === 'active' ? 0.3 : 0) + c.fight.diff01 * 0.15);
    }
    world.rodBend = bend;
    world.castPower = c.marker; // legacy alias for the scene's rod pose
    world.vexRodBend = world.vexPose === 'reel' ? 0.55
      : world.vexPose === 'cast' ? 0.3 : 0.08;
    world.weather = world.rain ? 'rain' : 'clear';
    const fp = (c.state === 'fight' || c.state === 'lift') ? world.fishPoint() : null;
    world.lineTo = fp ? { x: fp.x, y: fp.y }
      : (c.bobber && world.phase === 'play' ? { x: c.bobber.x, y: c.bobber.y } : null);
    world.vexLineTo = world.vexBobber ? { ...world.vexBobber } : null;
    world.fightFish = fp && c.fight ? {
      speciesId: c.fight.fish.species.id,
      mutation: c.fight.fish.mutation,
      shiny: c.fight.fish.shiny,
      x: fp.x, y: fp.y,
      leap: fp.jumpP || 0,
    } : null;
  }
  world.syncContract = syncContract;
  syncContract();

  // ---- main step ------------------------------------------------------------------
  world.step = (dt, frame) => {
    frame = frame || {};
    frame.nav = frame.nav || {};
    if (world.paused) {
      if (frame.pauseToggle) world.paused = false;
      syncContract();
      return;
    }
    world.time += dt;
    if (world.banner) {
      world.banner.t += dt;
      if (world.banner.t > world.banner.dur) world.banner = null;
    }
    if (world.tip) {
      world.tip.t += dt;
      if (world.tip.t > world.tip.dur) world.tip = null;
    }
    for (const p of world.particles) {
      p.life += dt;
      if (p.kind === 'drop') { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.kind === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; }
    }
    world.particles = world.particles.filter((p) => p.life < p.dur);
    for (const p of world.pulses) p.t += dt;
    world.pulses = world.pulses.filter((p) => p.t < 0.55);

    if (world.phase === 'title') { stepShadows(dt); stepMenu(frame); syncContract(); return; }
    if (world.phase === 'results') {
      if (frame.nav.confirm || frame.action === 'again') { world.day += 1; world.startDay(); }
      else if (frame.nav.back || frame.action === 'title') world.phase = 'title';
      syncContract();
      return;
    }
    if (world.phase === 'catch') {
      world.catchCard.t += dt;
      if (world.catchCard.t > 0.35) {
        if (frame.decide) decideCatch(frame.decide);
        else if (frame.action && frame.action.startsWith('decide:')) {
          decideCatch(frame.action.slice(7));
        } else if (frame.press || frame.nav.confirm) decideCatch('sell');
      }
      syncContract();
      return;
    }
    if (world.phase === 'shop') {
      if (frame.action && frame.action !== 'closeShop') world.shopAction(frame.action);
      if (frame.nav.back || frame.shopToggle || frame.action === 'closeShop') {
        world.phase = world.shopReturn;
      }
      syncContract();
      return;
    }
    if (world.phase === 'index') {
      if (frame.nav.back || frame.indexToggle || frame.action === 'closeIndex') {
        world.phase = world.indexReturn;
      }
      syncContract();
      return;
    }

    // Play: the clock runs only here, in spot view.
    if (frame.pauseToggle) { world.paused = true; syncContract(); return; }
    world.clockMin += MIN_PER_SEC * dt;
    stepShadows(dt);
    stepVex(dt);
    stepRain(dt);
    stepBubble(dt);

    const c = world.cast;
    if (c.state === 'idle') world.tipTimer -= dt;
    if (world.tipTimer <= 0) {
      world.tipTimer = world.rng.range(24, 36);
      if (!world.tip) tip(world.rng.pick(IDLE_TIPS));
    }
    if (frame.shopToggle && c.state === 'idle') {
      world.shopReturn = 'play';
      world.phase = 'shop';
      emit('ui');
      syncContract();
      return;
    }
    if (frame.indexToggle && c.state === 'idle') {
      world.indexReturn = 'play';
      world.phase = 'index';
      emit('ui');
      syncContract();
      return;
    }
    if (frame.action && frame.action.startsWith('spot:')) {
      switchSpot(Number(frame.action.slice(5)));
    }
    if (c.swing > 0) c.swing = Math.max(0, c.swing - dt * 2.4);

    switch (c.state) {
      case 'idle': {
        if (frame.aimPoint) c.aimPoint = clampWater(frame.aimPoint);
        if (frame.aimMove && (frame.aimMove.x || frame.aimMove.y)) {
          c.aimPoint = clampWater({
            x: c.aimPoint.x + frame.aimMove.x * 300 * dt,
            y: c.aimPoint.y + frame.aimMove.y * 300 * dt,
          });
        }
        if (frame.hold) {
          c.state = 'charging';
          c.sweepT = 0; c.marker = 0; c.markerDir = 1; c.power = 0;
        }
        break;
      }
      case 'charging': {
        // Marker ping-pongs Miss-Good-Amazing-Perfect-Amazing-Good-Miss,
        // ~1.1 s traverse (rod Speed % sweeps a touch faster).
        c.sweepT += dt;
        const traverse = 1.1 / (1 + rod().speed * 0.01);
        c.marker += c.markerDir * (dt / traverse);
        if (c.marker >= 1) { c.marker = 1 - (c.marker - 1); c.markerDir = -1; }
        if (c.marker <= 0) { c.marker = -c.marker; c.markerDir = 1; }
        c.power = c.marker;
        if (!frame.hold) releaseCast();
        break;
      }
      case 'flying': {
        c.flyT += dt / 0.72;
        if (c.flyT >= 1) landBobber();
        break;
      }
      case 'snag': {
        c.snag.t -= dt;
        if (frame.leanPress && frame.leanPress !== c.snag.lastDir) {
          c.snag.lastDir = frame.leanPress;
          c.snag.wiggles += 1;
          splash(c.lure.x, c.lure.y, 2, 0.3);
          emit('twitch');
        }
        if (c.snag.wiggles >= 6) {
          banner('FREE!', 'Wait for the bite, Cole', 'great', 1.4);
          c.snag = null;
          c.sinkT = 0.5;
          c.workT = 0;
          c.biteTimer = world.rng.range(1.5, 3) / spot().biteRate;
          c.state = 'work';
        } else if (c.snag.t <= 0) {
          const coins = consolation();
          banner('LINE CUT!', `The reeds keep the bobber (+${coins} coins)`, 'bad', 2);
          emit('snap');
          endCast();
        }
        break;
      }
      case 'work': {
        c.workT += dt;
        if (c.sinkT > 0) c.sinkT -= dt;
        const sp = spot();
        if (sp.wind) {
          c.lure.x += sp.wind * (0.6 + 0.4 * Math.sin(world.time * 0.7)) * dt;
        }
        if (sp.current) {
          c.lure.x += sp.current.x * dt;
          c.lure.y += sp.current.y * dt;
        }
        c.lure = clampWater(c.lure);
        c.bobber = { ...c.lure };
        if (frame.press) { c.pressT = 0; c.pressHeld = true; }
        if (c.pressHeld && frame.hold) {
          c.pressT += dt;
          if (c.pressT > 0.28) {
            c.retrieving = true;
            const o = STAGE.castOrigin;
            const dx = o.x - c.lure.x; const dy = o.y - c.lure.y;
            const d = Math.hypot(dx, dy) || 1;
            c.lure.x += (dx / d) * 34 * dt;
            c.lure.y += (dy / d) * 34 * dt;
            c.bobber = { ...c.lure };
            if (d < 96) {
              banner('REELING IN', 'Aim and cast again, Cole', 'info', 1.2);
              endCast();
              break;
            }
          }
        }
        if (c.pressHeld && !frame.hold) {
          if (c.pressT <= 0.28) twitch();
          c.pressHeld = false;
          c.retrieving = false;
        }
        if (c.sinkT <= 0) {
          c.biteTimer -= dt;
          if (c.biteTimer <= 0) startNibble();
        }
        if (frame.recast) {
          if (c.workT > 6) consolation();
          banner('RECAST', 'Aim again, Cole', 'info', 1.1);
          endCast();
        }
        break;
      }
      case 'nibble': {
        const n = c.nibble;
        if (n.dipT > 0) n.dipT -= dt;
        if (frame.press) { fleeBiter('TOO SOON!', 'That was a nibble, not the bite.'); break; }
        n.timer -= dt;
        if (n.timer <= 0) {
          if (n.left > 0) {
            n.left -= 1;
            n.dipT = 0.2;
            n.timer = world.rng.range(0.5, 0.95) / n.rate;
            splash(c.lure.x, c.lure.y, 3, 0.4);
            emit('nibble');
          } else {
            startBite();
          }
        }
        break;
      }
      case 'bite': {
        c.biteT += dt;
        if (frame.press) setHook();
        else if (c.biteT > c.biteWindow) {
          fleeBiter('IT SPAT THE HOOK!', 'Press on the kerplunk, Cole.');
        }
        break;
      }
      case 'fight': stepFight(dt, frame); break;
      case 'lift': {
        const lift = c.lift;
        lift.t += dt;
        const p = (lift.t / lift.period) % 1;
        lift.marker = p < 0.5 ? p * 2 : 2 - p * 2;
        if (frame.press) {
          if (Math.abs(lift.marker - 0.5) <= lift.zoneW / 2) {
            landCatch(c.fight.fish);
          } else {
            c.fight.meter = 0.7;
            c.fight.surgeTimer = Math.max(c.fight.surgeTimer, 1.4);
            c.state = 'fight';
            banner('IT SLIPPED!', 'Meter back to 70 — land it again', 'bad', 1.8);
            emit('escape');
          }
        }
        break;
      }
      default: break;
    }

    if (world.clockMin >= DAY_END_MIN && world.phase === 'play'
      && (world.cast.state === 'idle' || world.cast.state === 'charging')) {
      endDay();
    }
    syncContract();
  };

  // Title menu rows: CAST OFF, LOCATIONS, GEAR SHOP, FISH INDEX, CONTROLS,
  // then the small cyclers MODE, DIFFICULTY, START TIME.
  function stepMenu(frame) {
    const m = world.menu;
    const rows = 8;
    if (frame.nav.up) { m.row = (m.row + rows - 1) % rows; emit('uiMove'); }
    if (frame.nav.down) { m.row = (m.row + 1) % rows; emit('uiMove'); }
    const adjust = (dir) => {
      if (m.row === 1) m.spot = (m.spot + dir + SPOTS.length) % SPOTS.length;
      else if (m.row === 5) m.mode = (m.mode + dir + MODES.length) % MODES.length;
      else if (m.row === 6) m.difficulty = (m.difficulty + dir + DIFFICULTIES.length) % DIFFICULTIES.length;
      else if (m.row === 7) m.startTime = (m.startTime + dir + START_TIMES.length) % START_TIMES.length;
      else return;
      emit('uiMove');
    };
    if (frame.nav.left) adjust(-1);
    if (frame.nav.right) adjust(1);
    const activate = (row) => {
      if (row === 0) world.startDay();
      else if (row === 1) adjust(1);
      else if (row === 2) {
        world.shopReturn = 'title';
        world.phase = 'shop';
        emit('ui');
      } else if (row === 3) {
        world.indexReturn = 'title';
        world.phase = 'index';
        emit('ui');
      } else if (row === 4) { world.showControls = !world.showControls; emit('ui'); }
      else adjust(1);
    };
    if (frame.action) {
      const [kind, value] = frame.action.split(':');
      if (kind === 'menu') { m.row = Number(value); activate(m.row); }
      else if (kind === 'loc') { m.spot = Number(value); m.row = 1; emit('uiMove'); }
      else if (kind === 'start') world.startDay();
    }
    if (frame.nav.confirm) activate(m.row);
  }

  return world;
}
