// Keyboard and mouse, folded into one input frame the world reads each step.
// Held keys, fresh presses, and the pointer in logical 1280x800 coordinates.
import { VIEW } from './config.js';

export function makeInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const input = {
    keys: held,
    pressed,
    mouse: { x: VIEW.width / 2, y: VIEW.height / 2, down: false, clicked: false },
    anyGesture: false,
    /** True once per physical press of any of these codes. */
    hit(...codes) {
      return codes.some((c) => pressed.has(c));
    },
    down(...codes) {
      return codes.some((c) => held.has(c));
    },
    /** Call at the end of each frame: presses and clicks live for one frame only. */
    endFrame() {
      pressed.clear();
      input.mouse.clicked = false;
    },
  };

  const GAME_KEYS = new Set([
    'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
    'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Enter', 'Tab', 'Escape',
    'KeyE', 'KeyR', 'KeyQ', 'KeyB', 'KeyM', 'KeyI',
  ]);
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
    input.anyGesture = true;
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  function toLogical(e) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const ox = (rect.width - VIEW.width * scale) / 2;
    const oy = (rect.height - VIEW.height * scale) / 2;
    input.mouse.x = (e.clientX - rect.left - ox) / scale;
    input.mouse.y = (e.clientY - rect.top - oy) / scale;
  }
  canvas.addEventListener('pointermove', toLogical);
  canvas.addEventListener('pointerdown', (e) => {
    toLogical(e);
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.anyGesture = true;
  });
  window.addEventListener('pointerup', () => { input.mouse.down = false; });
  return input;
}
