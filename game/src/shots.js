// Screenshot scenes behind ?shot=fight|title|catch|shop (catch = the reveal
// card; index also stageable), plus the autopilot angler the ?test=1 day
// runs on. The autopilot plays the real rules the way a competent player
// does: aim anywhere, release the luck meter near PERFECT, twitch the
// bobber, wait out the nibbles, hook on the kerplunk, work the momentum
// bar, release into a golden surge, lift in the gold, then sell.
import { STEP } from './config.js';
import { makeWorld } from './world.js';

export function blankFrame() {
  return {
    aimPoint: null, aimMove: { x: 0, y: 0 },
    hold: false, press: false, lean: 0, leanPress: 0,
    decide: null, recast: false, pauseToggle: false,
    nav: { up: false, down: false, left: false, right: false, confirm: false, back: false },
    shopToggle: false, indexToggle: false, action: null,
  };
}

function autoState(world) {
  if (!world._auto) {
    world._auto = {
      castRef: null, twitchAt: 0, twitchDown: false,
      snagDir: 1, snagAt: 0, aimSeed: 0,
    };
  }
  return world._auto;
}

export function autopilotFrame(world, opts = {}) {
  const frame = blankFrame();
  const c = world.cast;
  const auto = autoState(world);
  if (auto.castRef !== c) {
    auto.castRef = c;
    auto.twitchDown = false;
  }
  if (world.phase === 'catch') {
    if (!opts.keepCard && world.catchCard.t > 0.45) frame.decide = 'sell';
    return frame;
  }
  if (world.phase !== 'play') return frame;

  switch (c.state) {
    case 'idle': {
      // Aim at varied open water, avoiding the reed beds at Misty.
      auto.aimSeed += 1;
      const spots = [
        { x: 920, y: 520 }, { x: 1080, y: 470 }, { x: 780, y: 600 },
        { x: 1150, y: 580 }, { x: 860, y: 430 },
      ];
      frame.aimPoint = spots[auto.aimSeed % spots.length];
      frame.hold = true; // begin the luck meter sweep
      break;
    }
    case 'charging': {
      // Release inside AMAZING/PERFECT, approaching centre.
      const m = c.marker;
      frame.hold = !(m >= 0.475 && m <= 0.56);
      break;
    }
    case 'snag': {
      if (world.time >= auto.snagAt) {
        auto.snagAt = world.time + 0.13;
        auto.snagDir = -auto.snagDir;
        frame.leanPress = auto.snagDir;
      }
      frame.lean = auto.snagDir;
      break;
    }
    case 'work': {
      if (c.workT > 16) { frame.recast = true; break; }
      if (auto.twitchDown) {
        auto.twitchDown = false;
        frame.hold = false;
      } else if (world.time >= auto.twitchAt && c.sinkT <= 0) {
        auto.twitchAt = world.time + 0.58;
        auto.twitchDown = true;
        frame.press = true;
        frame.hold = true;
      }
      break;
    }
    case 'nibble':
      break; // restraint: never press a nibble
    case 'bite':
      frame.press = c.biteT >= 0.09;
      frame.hold = frame.press;
      break;
    case 'fight': {
      const f = c.fight;
      frame.lean = f.fishY >= f.barY ? 1 : -1;
      const surgeAge = f.surge.phase === 'active' ? 0.85 - f.surge.t : -1;
      if (f.surge.golden && f.surge.phase !== 'none' && surgeAge < 0.3) {
        frame.hold = true;
      } else if (f.surge.golden && surgeAge >= 0.3 && surgeAge <= 0.6) {
        frame.hold = false; // the golden release
      } else if (f.surge.phase === 'active' && !f.inBar) {
        frame.hold = false; // never hold through a surge outside the bar
      } else {
        frame.hold = f.barY + f.barVel * 0.22 < f.fishY - 0.01;
      }
      break;
    }
    case 'lift':
      if (c.lift && Math.abs(c.lift.marker - 0.5) <= c.lift.zoneW * 0.32) {
        frame.press = true;
        frame.hold = true;
      }
      break;
    default:
      break;
  }
  return frame;
}

function runSteps(world, steps, opts = {}) {
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, autopilotFrame(world, opts));
    world.events.length = 0;
    if (opts.until && opts.until(world)) return true;
  }
  return false;
}

/** Play until `caughtTarget` fish are landed (or the step budget runs out). */
function fishUntil(world, caughtTarget, budget) {
  let steps = 0;
  while (world.caught < caughtTarget && steps < budget && world.phase !== 'results') {
    runSteps(world, 30);
    steps += 30;
  }
  return world.caught >= caughtTarget;
}

function openShopAnd(world, actions) {
  runSteps(world, 60 * 60, { until: (w) => w.phase === 'play' && w.cast.state === 'idle' });
  if (world.phase !== 'play') return false;
  const frame = blankFrame();
  frame.shopToggle = true;
  world.step(STEP, frame);
  for (const action of actions) {
    const f = blankFrame();
    f.action = action;
    world.step(STEP, f);
  }
  world.events.length = 0;
  return world.phase === 'shop';
}

function freshDay(seed, spot, startTime, difficulty = 0) {
  const world = makeWorld(seed);
  world.menu.spot = spot;
  world.menu.startTime = startTime;
  world.menu.difficulty = difficulty;
  world.menu.mode = 0;
  world.startDay();
  world.events.length = 0;
  return world;
}

/**
 * Stage the named scene into a fresh world and return it. Seed offsets are
 * tried in order until the scene's condition is met, so staging is
 * deterministic for a given seed.
 */
export function stageShot(name, seed = 1) {
  if (name === 'title') {
    const world = makeWorld(seed);
    runSteps(world, 60 * 3);
    return world;
  }
  if (name === 'index') {
    const world = freshDay(seed, 1, 0);
    fishUntil(world, 4, 60 * 300);
    runSteps(world, 60 * 60, { until: (w) => w.phase === 'play' && w.cast.state === 'idle' });
    const frame = blankFrame();
    frame.indexToggle = true;
    world.step(STEP, frame);
    world.events.length = 0;
    return world;
  }

  let best = null;
  let bestScore = -1;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const s = seed + attempt * 7919;
    if (name === 'fight') {
      const world = freshDay(s, 0, 0, 1); // Sunset Bay, dawn, Pro
      if (!fishUntil(world, 3, 60 * 300)) continue;
      world.clockMin = Math.max(world.clockMin, 1085); // into golden hour
      let ok = false;
      for (let i = 0; i < 60 * 300 && world.phase === 'play'; i += 1) {
        world.step(STEP, autopilotFrame(world));
        world.events.length = 0;
        const c = world.cast;
        if (c.state === 'fight' && c.fight.meter > 0.32 && c.fight.meter < 0.78
          && (c.fight.surge.phase !== 'none' || c.fight.dartPhase === 'telegraph')) {
          ok = true;
          break;
        }
      }
      if (ok) {
        const f = world.cast.fight;
        const score = f.fish.species.rarity * 2 + (f.surge.golden ? 3 : 0);
        if (score >= 7) return world;
        if (score > bestScore) { bestScore = score; best = world; }
        if (attempt >= 24 && best) return best;
      }
    } else if (name === 'catch' || name === 'reveal') {
      // The reveal card: chase a Legendary+ banner, settle for Epic/mutation.
      const world = freshDay(s, 1, 2); // Misty Lake, dusk: Mythic water
      world.gear.rod = 3; // Ice Rod lifts what the pool can roll
      world.gear.rodsOwned[3] = true;
      let ok = false;
      for (let i = 0; i < 60 * 420 && world.phase !== 'results'; i += 1) {
        world.step(STEP, autopilotFrame(world, { keepCard: true }));
        world.events.length = 0;
        if (world.phase === 'catch' && !world.catchCard.junk) {
          const fish = world.catchCard.fish;
          const score = fish.species.rarity * 2
            + (fish.mutation ? 2 : 0) + (fish.shiny ? 2 : 0)
            + (world.catchCard.newEntry ? 1 : 0);
          if (fish.species.rarity >= 4) {
            runSteps(world, 50, { keepCard: true }); // flash + count-up settle
            return world;
          }
          if (score > bestScore) {
            // Keep fishing for better; remember nothing stateful here.
            bestScore = score;
          }
          if (attempt >= 20 && fish.species.rarity >= 3) {
            runSteps(world, 50, { keepCard: true });
            ok = true;
            break;
          }
          const frame = blankFrame();
          frame.decide = 'sell';
          world.step(STEP, frame);
        } else if (world.phase === 'catch' && world.catchCard.t > 0.45) {
          const frame = blankFrame();
          frame.decide = 'sell';
          world.step(STEP, frame);
        }
      }
      if (ok) return world;
    } else if (name === 'shop') {
      const world = freshDay(s, 0, 0); // Sunset Bay, dawn
      if (!fishUntil(world, 5, 60 * 360)) continue;
      const buys = [];
      if (world.coins >= 350) buys.push('bobber:1');
      if (world.coins >= 700) buys.push('rod:1');
      if (world.coins >= 1100) buys.push('potion');
      if (openShopAnd(world, buys)) return world;
    }
  }
  if (best) return best;
  // Fallback: a plain golden-hour day — still a real frame.
  const world = freshDay(seed, 0, 2);
  world.clockMin = 1085;
  runSteps(world, 60 * 14);
  return world;
}
