// Sound, synthesized live with the Web Audio API: no audio files, no
// network, just a few short notes for planting, watering, harvesting and
// coins. Created lazily on the first user gesture, muted with M.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch { context = null; }
    return context;
  }

  function note(freq, when, dur, type, gain) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, ctx.currentTime + when);
    amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + when + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + dur + 0.05);
  }

  return {
    unlock() { const ctx = ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; return muted; },
    plant() { note(392, 0, 0.12, 'triangle', 0.12); note(523, 0.07, 0.14, 'triangle', 0.10); },
    water() { note(660, 0, 0.08, 'sine', 0.08); note(587, 0.06, 0.08, 'sine', 0.07); note(523, 0.12, 0.12, 'sine', 0.07); },
    harvest() { note(523, 0, 0.1, 'triangle', 0.12); note(659, 0.08, 0.1, 'triangle', 0.12); note(784, 0.16, 0.18, 'triangle', 0.12); },
    coin() { note(988, 0, 0.1, 'square', 0.05); note(1319, 0.08, 0.16, 'square', 0.05); },
    denied() { note(196, 0, 0.15, 'sawtooth', 0.05); },
    season() { note(440, 0, 0.12, 'triangle', 0.10); note(554, 0.1, 0.12, 'triangle', 0.10); note(659, 0.2, 0.2, 'triangle', 0.10); },
  };
}
