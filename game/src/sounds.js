// MOSSVALE's sounds: a few tiny WebAudio blips, no audio files. Everything is
// guarded so a browser without audio, or a screenshot run, stays silent.

export function createSounds() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (ctx !== null) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freq, dur, type, gain, when = 0) {
    if (!enabled) return;
    const ac = ensure();
    if (ac === null) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, ac.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(ac.currentTime + when);
      osc.stop(ac.currentTime + when + dur + 0.02);
    } catch {
      // Audio is a garnish: never let it break the game.
    }
  }

  return {
    plant() { blip(320, 0.12, 'sine', 0.12); },
    water() { blip(520, 0.18, 'sine', 0.08); blip(380, 0.2, 'sine', 0.06, 0.07); },
    harvest() { blip(660, 0.1, 'triangle', 0.12); blip(880, 0.14, 'triangle', 0.12, 0.08); },
    coin() { blip(990, 0.1, 'square', 0.05); blip(1320, 0.16, 'square', 0.05, 0.07); },
    error() { blip(160, 0.15, 'sawtooth', 0.05); },
    day() { blip(440, 0.12, 'sine', 0.09); blip(554, 0.16, 'sine', 0.09, 0.1); },
    unlock() { enabled = true; ensure(); },
  };
}
