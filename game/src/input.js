// The keyboard and the mouse: what the helm, the guns and the harbour ledger listen to. One place
// holds the keys down this frame, so the rules never read the browser directly.

const KEY_MAP = {
  KeyW: 'sailUp',
  KeyS: 'sailDown',
  KeyA: 'left',
  KeyD: 'right',
  KeyQ: 'port',
  KeyE: 'starboard',
  Space: 'dock',
  Enter: 'start',
  KeyH: 'hire',
  KeyR: 'repair',
  ShiftLeft: 'shift',
  ShiftRight: 'shift',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false };

  const onKeyDown = (event) => {
    const action = KEY_MAP[event.code];
    if (!action) return;
    if (!held.has(action)) pressed.add(action);
    held.add(action);
    if (event.code === 'Space') event.preventDefault();
  };
  const onKeyUp = (event) => {
    const action = KEY_MAP[event.code];
    if (action) held.delete(action);
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => held.clear());

  if (canvas) {
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', () => {
      mouse.down = true;
    });
    canvas.addEventListener('mouseup', () => {
      mouse.down = false;
    });
  }

  return {
    /** Whether an action's key is down. */
    down(action) {
      return held.has(action);
    },
    /** Whether an action's key went down since the last frame was drawn. */
    hit(action) {
      return pressed.has(action);
    },
    /** Clear the one-frame presses: the loop calls this after it has read them. */
    endFrame() {
      pressed.clear();
    },
    mouse,
    /** The sailing controls as one object, which stepShip reads. */
    controls() {
      return {
        sailUp: held.has('sailUp'),
        sailDown: held.has('sailDown'),
        left: held.has('left'),
        right: held.has('right'),
        anchor: false,
      };
    },
  };
}
