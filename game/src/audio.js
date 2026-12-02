// Tiny synthesized sound effects (WebAudio, no files). Created lazily on the
// first user gesture, so autoplay rules never block the game; every call is
// guarded so a missing AudioContext is silent, never an error.
export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    shoot() {
      tone(880, 0.06, 'square', 0.03, 440);
    },
    collect(combo) {
      tone(520 + Math.min(combo, 8) * 60, 0.09, 'sine', 0.06, 1040 + Math.min(combo, 8) * 60);
    },
    graze() {
      tone(1320, 0.07, 'triangle', 0.05, 1760);
    },
    hit() {
      tone(160, 0.25, 'sawtooth', 0.09, 60);
    },
    wave() {
      tone(392, 0.12, 'triangle', 0.06, 784);
    },
    over() {
      tone(392, 0.5, 'sawtooth', 0.07, 98);
    },
    setEnabled(v) {
      enabled = v;
    },
  };
}
