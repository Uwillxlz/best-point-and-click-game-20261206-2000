// Sound, synthesised with WebAudio and nothing else: short blips and chimes, no audio files.
// The first pointer interaction unlocks the context (browsers demand a gesture); until then
// every call is a silent no-op, so the game never throws on a quiet load.

const NOTES = {
  click: [660, 0.05, 'triangle', 0.10],
  pickup: [880, 0.09, 'sine', 0.14, 1320, 0.12],
  unlock: [220, 0.10, 'square', 0.12, 330, 0.14],
  oil: [520, 0.08, 'sine', 0.10, 780, 0.10],
  hint: [330, 0.07, 'triangle', 0.07],
  talk: [440, 0.06, 'sine', 0.08, 587, 0.08],
  win: [523, 0.14, 'sine', 0.14, 659, 0.14, 784, 0.16, 1047, 0.30],
};

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, vol, when) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ctx.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + when);
      osc.stop(ctx.currentTime + when + dur + 0.02);
    } catch {
      // Audio is decoration: a failure here must never break the game.
    }
  }

  return {
    /** Call from any pointer handler: browsers only let audio start after a gesture. */
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    muted() {
      return muted;
    },
    play(name) {
      const spec = NOTES[name];
      if (!spec) return;
      let when = 0;
      for (let i = 0; i < spec.length; i += 4) {
        tone(spec[i], spec[i + 1], spec[i + 2], spec[i + 3], when);
        when += spec[i + 1] * 0.9;
      }
    },
  };
}
