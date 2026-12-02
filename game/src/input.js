// Keyboard and pointer input. Letters are queued as typed characters, one-shot presses
// (start, submit, pause, hints) as bit flags, and pointer clicks as canvas positions —
// all taken once by the loop, so a press between two frames is never lost or counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_BACKSPACE = 8;
export const ACTION_REVEAL = 16;
export const ACTION_STRIKE = 32;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let actions = 0;
  let letters = '';
  let clicks = [];

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'Backspace') {
      if (!event.repeat) actions |= ACTION_BACKSPACE;
    } else if (event.code === 'KeyH') {
      if (!event.repeat) actions |= ACTION_REVEAL;
    } else if (event.code === 'KeyX') {
      if (!event.repeat) actions |= ACTION_STRIKE;
    } else if (event.code.startsWith('Key') && event.code.length === 4) {
      if (!event.repeat) letters += event.code.slice(3);
    } else if (event.code.startsWith('Digit') && event.code.length === 6) {
      if (!event.repeat) letters += event.code.slice(5);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    letters = '';
    clicks = [];
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    clicks.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  });

  return {
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Typed letters since the last call, in order. Digits arrive as '1'..'3'. */
    takeLetters() {
      const taken = letters;
      letters = '';
      return taken;
    },
    /** Pointer clicks since the last call, in canvas CSS pixels. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
