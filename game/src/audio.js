// Verdant Hollow — tiny WebAudio synth: no audio files, just soft plucks.

const TONES = {
  till: [180, 0.08, 'triangle'],
  plant: [520, 0.12, 'sine'],
  water: [880, 0.10, 'sine'],
  harvest: [660, 0.14, 'triangle'],
  weed: [240, 0.08, 'square'],
  buy: [740, 0.10, 'sine'],
  sell: [990, 0.16, 'triangle'],
  day: [440, 0.20, 'sine'],
  tool: [600, 0.05, 'sine'],
  start: [523, 0.25, 'triangle'],
};

export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  return {
    blip(kind) {
      const ac = ensure();
      if (!ac) return;
      const tone = TONES[kind] || TONES.tool;
      const [freq, dur, type] = tone;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    },
  };
}
