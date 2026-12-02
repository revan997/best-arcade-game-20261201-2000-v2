// Keyboard + mouse + touch input. The ship follows the pointer when the pointer
// moves, and the arrow keys / WASD steer it too; whichever moved last wins.
// Space, click or tap confirms (start / restart) and Shift / right-click dashes.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let pointerX = null;
  let pointerY = null;
  let pointerActive = false;
  let lastPointerMove = 0;

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.key.toLowerCase());
    if (e.key === ' ' || e.key === 'Enter') actions |= ACTION_CONFIRM;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') actions |= ACTION_PAUSE;
    if (e.key === 'Shift') actions |= ACTION_DASH;
  }
  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }
  function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  function onPointerMove(e) {
    const p = pointerPos(e);
    pointerX = p.x;
    pointerY = p.y;
    pointerActive = true;
    lastPointerMove = performance.now();
  }
  function onPointerDown(e) {
    const p = pointerPos(e);
    pointerX = p.x;
    pointerY = p.y;
    pointerActive = true;
    lastPointerMove = performance.now();
    if (e.button === 2) actions |= ACTION_DASH;
    else actions |= ACTION_CONFIRM;
  }
  function onContextMenu(e) {
    e.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    // Movement vector from keys, -1..1 on each axis.
    keyVector() {
      let x = 0;
      let y = 0;
      if (keys.has('arrowleft') || keys.has('a')) x -= 1;
      if (keys.has('arrowright') || keys.has('d')) x += 1;
      if (keys.has('arrowup') || keys.has('w')) y -= 1;
      if (keys.has('arrowdown') || keys.has('s')) y += 1;
      return { x, y };
    },
    // Where the pointer wants the ship, or null when the pointer has not moved.
    // A pointer move within the last 120 ms steers; older pointer positions are stale
    // (the mouse resting after a click should not drag the ship).
    pointerTarget(now) {
      if (!pointerActive || pointerX === null) return null;
      if (now - lastPointerMove > 120) return null;
      return { x: pointerX, y: pointerY };
    },
  };
}
