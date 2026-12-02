// Keyboard and mouse state. The game reads `held` every frame for smooth
// movement, and `pressed` for one-shot actions (dash, pause, start). The
// loop clears `pressed` at the end of each frame so an edge fires once.
export const input = {
  held: new Set(),
  pressed: new Set(),
  mouse: { x: 640, y: 560, inside: false, down: false },
  usingMouse: false,

  attach(canvas) {
    const keyName = (e) => {
      const k = e.key.toLowerCase();
      if (k === ' ') return 'space';
      return k;
    };
    window.addEventListener('keydown', (e) => {
      const k = keyName(e);
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) || k === 'space') {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(k);
      this.held.add(k);
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(keyName(e));
    });
    window.addEventListener('blur', () => {
      this.held.clear();
      this.pressed.clear();
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
      this.mouse.y = ((e.clientY - r.top) / r.height) * 720;
      this.mouse.inside = true;
      this.usingMouse = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 2) this.pressed.add('dash');
      this.mouse.down = true;
    });
    canvas.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  // Direction from arrows or WASD, normalised so diagonals are not faster.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.held.has('arrowleft') || this.held.has('a')) x -= 1;
    if (this.held.has('arrowright') || this.held.has('d')) x += 1;
    if (this.held.has('arrowup') || this.held.has('w')) y -= 1;
    if (this.held.has('arrowdown') || this.held.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  },

  dashWanted() {
    return this.pressed.has('shift') || this.pressed.has('dash');
  },
  pauseWanted() {
    return this.pressed.has('p') || this.pressed.has('escape');
  },
  startWanted() {
    return this.pressed.has('space') || this.pressed.has('enter');
  },
  muteWanted() {
    return this.pressed.has('m');
  },
  endFrame() {
    this.pressed.clear();
  },
};
