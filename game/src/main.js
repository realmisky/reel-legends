// Boot and frame loop: fixed-step simulation, keyboard/mouse folded into the
// world's input frame, sound events played, and the scene composed per phase.
// ?shot=fight|title|catch|shop|index freezes a staged scene; ?test=1 autopilots a
// full day and reports the result into the status line.
import { VIEW, STEP } from './config.js';
import { makeWorld } from './world.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { drawBackdrop, drawStage, drawDock, drawBoat } from './scene.js';
import { drawHud } from './hud.js';
import { drawTitle, drawCatch, drawShop, drawIndex, drawResults } from './screens.js';
import { stageShot, autopilotFrame, blankFrame } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 20261213;
const shotName = params.get('shot');
const testMode = params.get('test') === '1';

function fitCanvas() {
  if (shotName) {
    canvas.style.position = 'fixed';
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.width = `${VIEW.width}px`;
    canvas.style.height = `${VIEW.height}px`;
    return;
  }
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let world = shotName ? stageShot(shotName, seed) : makeWorld(seed);
const frozen = Boolean(shotName);
window.__world = world;

const input = makeInput(canvas);
const audio = makeAudio();
const ui = { buttons: [], mouse: input.mouse };
let pendingAction = null;
let audioStarted = false;

const EVENT_SOUNDS = {
  cast: () => audio.castWhoosh(),
  plop: () => audio.plop(),
  twitch: () => audio.twitch(),
  nibble: () => audio.nibble(),
  bite: () => audio.biteAlarm(),
  hook: (e) => audio.hookSet(e.perfect),
  reel: (e) => audio.reelClick(e.tension),
  jump: () => audio.splash(true),
  snap: () => audio.lineSnap(),
  escape: () => audio.escape(),
  creak: () => audio.creak(),
  golden: () => audio.golden(),
  vexCatch: (e) => audio.fanfare(Math.min(4, e.rarity)),
  castZone: (e) => audio.castZone(e.zone),
  rainbow: () => audio.rainbow(),
  mutation: () => audio.golden(),
  rain: () => audio.plop(),
  snag: () => audio.snag(),
  lift: () => audio.lift(),
  landed: (e) => audio.fanfare(e.rarity),
  coin: () => audio.coin(),
  denied: () => audio.escape(),
  ui: () => audio.uiClick(),
  uiMove: () => audio.uiMove(),
  spot: () => audio.plop(),
  start: () => audio.fanfare(1),
  dayEnd: (e) => audio.dayEnd(e.win),
};

function drainEvents() {
  for (const event of world.events) {
    const play = EVENT_SOUNDS[event.type];
    if (play && audioStarted) play(event);
  }
  world.events.length = 0;
}

let lastMouse = { x: -1, y: -1 };

/** Translate raw keyboard/mouse into the world's input frame for one step. */
function buildFrame(firstStep) {
  const frame = blankFrame();
  const aimX = (input.down('KeyD', 'ArrowRight') ? 1 : 0) - (input.down('KeyA', 'ArrowLeft') ? 1 : 0);
  const aimY = (input.down('KeyS', 'ArrowDown') ? 1 : 0) - (input.down('KeyW', 'ArrowUp') ? 1 : 0);
  frame.aimMove = { x: aimX, y: aimY };
  frame.lean = aimX;
  frame.hold = input.down('Space') || input.mouse.down;
  if (world.phase === 'play'
    && (input.mouse.x !== lastMouse.x || input.mouse.y !== lastMouse.y)) {
    frame.aimPoint = { x: input.mouse.x, y: input.mouse.y };
  }
  lastMouse = { x: input.mouse.x, y: input.mouse.y };
  if (firstStep) {
    frame.press = input.hit('Space') || (input.mouse.clicked && !pendingAction);
    frame.nav = {
      up: input.hit('ArrowUp', 'KeyW'),
      down: input.hit('ArrowDown', 'KeyS'),
      left: input.hit('ArrowLeft', 'KeyA'),
      right: input.hit('ArrowRight', 'KeyD'),
      confirm: input.hit('Enter', 'Space'),
      back: input.hit('Escape'),
    };
    if (world.phase === 'play') {
      frame.nav.left = false;
      frame.nav.right = false;
      frame.nav.up = false;
      frame.nav.down = false;
      frame.nav.confirm = false;
      frame.pauseToggle = input.hit('Escape');
      if (input.hit('KeyR')) frame.recast = true;
      if (input.hit('KeyA', 'ArrowLeft')) frame.leanPress = -1;
      if (input.hit('KeyD', 'ArrowRight')) frame.leanPress = 1;
    }
    if (world.phase === 'catch') {
      if (input.hit('KeyE')) frame.decide = 'sell';
      if (input.hit('KeyQ')) frame.decide = 'release';
    }
    frame.shopToggle = input.hit('Tab', 'KeyB');
    frame.indexToggle = input.hit('KeyI');
    frame.action = pendingAction;
    pendingAction = null;
    if (input.hit('KeyM')) {
      const muted = audio.toggleMute();
      status.textContent = muted ? 'Sound off' : 'Sound on';
    }
  }
  return frame;
}

function render() {
  ui.buttons = [];
  ui.mouse = input.mouse;
  if (world.phase === 'title') {
    drawTitle(ctx, world, ui);
  } else if (world.phase === 'shop' && world.shopReturn === 'title') {
    drawTitle(ctx, world, ui);
    drawShop(ctx, world, ui);
  } else if (world.phase === 'index' && world.indexReturn === 'title') {
    drawTitle(ctx, world, ui);
    drawIndex(ctx, world, ui);
  } else {
    const pal = drawBackdrop(ctx, world, world.spotIndex, world.clockMin);
    if (world.phase === 'results') {
      drawDock(ctx, world, pal);
      drawBoat(ctx, world, pal);
      drawResults(ctx, world, ui);
    } else {
      drawStage(ctx, world, pal);
      if (world.phase === 'play') drawHud(ctx, world, ui);
      else if (world.phase === 'catch') drawCatch(ctx, world, ui);
      else if (world.phase === 'shop') drawShop(ctx, world, ui);
      else if (world.phase === 'index') drawIndex(ctx, world, ui);
    }
  }
}

let last = performance.now();
let accumulator = 0;
let statusTimer = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (input.anyGesture && !audioStarted) {
    audioStarted = true;
    audio.unlock();
    audio.startAmbience();
  }

  // Clicks resolve against the buttons the last render registered (topmost last).
  if (input.mouse.clicked) {
    for (let i = ui.buttons.length - 1; i >= 0; i -= 1) {
      const b = ui.buttons[i];
      if (input.mouse.x >= b.x && input.mouse.x <= b.x + b.w
        && input.mouse.y >= b.y && input.mouse.y <= b.y + b.h) {
        pendingAction = b.action;
        break;
      }
    }
  }

  if (!frozen) {
    accumulator += dt;
    let firstStep = true;
    let guard = 0;
    while (accumulator >= STEP && guard < 8) {
      world.step(STEP, buildFrame(firstStep));
      firstStep = false;
      accumulator -= STEP;
      guard += 1;
    }
    if (guard >= 8) accumulator = 0;
    drainEvents();
  }

  render();
  input.endFrame();

  statusTimer -= dt;
  if (statusTimer <= 0 && !testMode) {
    statusTimer = 1.5;
    const c = world.cast;
    status.textContent = world.phase === 'play'
      ? `Day ${world.day}, ${world.caught} fish caught, ${world.coins} coins. Cast state: ${c.state}.`
      : `Reel Legends — ${world.phase} screen.`;
  }
}
requestAnimationFrame(loop);

// Headless playthrough check: autopilot a full day at each location and report.
if (testMode) {
  const report = [];
  for (let spot = 0; spot < 3; spot += 1) {
    const w = makeWorld(seed + spot * 131);
    w.menu.spot = spot;
    w.menu.startTime = 0;
    w.menu.difficulty = 1;
    w.startDay();
    let steps = 0;
    const shoppedAt = new Set();
    while (w.phase !== 'results' && steps < 60 * 900) {
      for (const at of [3, 12, 24]) {
        if (!shoppedAt.has(at) && w.caught >= at && w.phase === 'play' && w.cast.state === 'idle') {
          shoppedAt.add(at);
          const f = blankFrame();
          f.shopToggle = true;
          w.step(STEP, f);
          for (const action of ['rod:1', 'bobber:1', 'rod:2', 'bobber:2', 'potion', 'rod:3']) {
            const buy = blankFrame();
            buy.action = action;
            w.step(STEP, buy);
          }
          const close = blankFrame();
          close.action = 'closeShop';
          w.step(STEP, close);
        }
      }
      w.step(STEP, autopilotFrame(w));
      w.events.length = 0;
      steps += 1;
    }
    report.push({
      spot, phase: w.phase, caught: w.caught, escaped: w.escaped, snapped: w.snapped,
      coins: w.coins, vexScore: w.vexScore, luck: w.luckBreakdown().total,
      index: Object.keys(w.collection).length,
      worth: w.results ? w.results.worth : null,
      win: w.results ? w.results.win : null, steps,
    });
  }
  window.__testResult = report;
  status.textContent = `TEST ${JSON.stringify(report)}`;
  document.title = 'TEST DONE';
}

