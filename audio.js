// Every sound is generated here. No samples, so nothing to license.
(function (root) {
  let ctx, out, noise, on = true;
  function ready() {
    if (!on) return false;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = .55;
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = .002; out.connect(limit).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  function env(at, peak, decay, soft = .002) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + soft); g.gain.exponentialRampToValueAtTime(.0001, at + decay); g.connect(out); return g; }
  function tone(wait, freq, peak, decay, to = freq, type = 'sine', soft) { const at = ctx.currentTime + wait, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(to, at + decay); o.connect(env(at, peak, decay, soft)); o.start(at); o.stop(at + decay); }
  function hiss(wait, peak, decay, freq, to = freq, q = 1, soft, kind = 'bandpass') { const at = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(to, at + decay); s.connect(f).connect(env(at, peak, decay, soft)); s.start(at, Math.random() * .5); s.stop(at + decay); }
  /** A saw through the nose of a duck. */
  function quack(wait = 0, pitch = 1, long = .17) {
    const at = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(255 * pitch, at); o.frequency.linearRampToValueAtTime(300 * pitch, at + long * .25); o.frequency.exponentialRampToValueAtTime(175 * pitch, at + long);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.5, at + .012); g.gain.setValueAtTime(.5, at + long * .6); g.gain.exponentialRampToValueAtTime(.0001, at + long); g.connect(out);
    for (const [f, q, k] of [[950, 7, 1], [1700, 9, .8], [2900, 8, .3]]) { const b = ctx.createBiquadFilter(), m = ctx.createGain(); b.type = 'bandpass'; b.frequency.setValueAtTime(f * .75, at); b.frequency.linearRampToValueAtTime(f * 1.12, at + long * .4); b.frequency.linearRampToValueAtTime(f * .8, at + long); b.Q.value = q; m.gain.value = k; o.connect(b).connect(m).connect(g); }
    o.start(at); o.stop(at + long);
  }
  const drip = (wait, f = 500, peak = .3) => tone(wait, f, peak, .11, f * 2.6);
  const NOTES = [523, 587, 659, 784, 880, 1047];
  const play = (f) => (...a) => { if (ready()) f(...a); };
  root.Sound = {
    set on(v) { on = v; if (!v && ctx) ctx.suspend(); }, ready,
    /** Climbs a step with the heat. */
    jot: play((heat) => { drip(0, 380); drip(.07, 560, .22); tone(.05, NOTES[heat - 1], .2, .5, NOTES[heat - 1], 'triangle'); tone(.12, NOTES[heat - 1] * 1.5, .1, .5, NOTES[heat - 1] * 1.5, 'triangle'); hiss(0, .1, .22, 1800, 600); }),
    pop: play(() => { tone(0, 900, .22, .06, 1900); hiss(0, .14, .05, 3500); }),
    grab: play(() => drip(0, 700, .12)),
    plop: play(() => { tone(0, 190, .4, .2, 520); hiss(0, .2, .3, 900, 400); quack(.12, 1.2, .1); }),
    quack: play(() => { const p = .92 + Math.random() * .2; quack(0, p); if (Math.random() < .4) quack(.2, p * .95, .13); }),
    charge: play((sec) => { tone(0, 60, .3, sec, 420, 'sawtooth', sec * .9); hiss(0, .22, sec, 300, 3800, 2, sec * .9); for (let t = .1; t < sec; t += .11 - t * .05) hiss(t, .16, .04, 5000 + Math.random() * 3000, 2500, 3); quack(sec * .55, 1.5, .1); quack(sec * .75, 1.7, .1); }),
    boom: play(() => { tone(0, 130, .9, .8, 28); hiss(0, .8, .9, 1800, 90, .5, .002, 'lowpass'); hiss(.02, .3, .4, 4200, 1200); for (let i = 0; i < 9; i++) drip(.35 + Math.random() * .7, 350 + Math.random() * 600, .13); [523, 659, 784, 1047].forEach((f, i) => tone(.42 + i * .06, f, .16, .7, f, 'triangle')); quack(.75, .8, .3); }),
    stamp: play(() => { tone(0, 95, .9, .22, 45); hiss(0, .45, .1, 900, 300); hiss(.0, .2, .03, 4000); tone(.18, 1568, .14, .9, 1568, 'triangle'); tone(.26, 2093, .12, 1, 2093, 'triangle'); }),
    genius: play((k) => { const n = k > 5 ? 8 : k > 2 ? 5 : 3; for (let i = 0; i < n; i++) { const f = 523 * 2 ** ([0, 4, 7, 12, 16, 19, 24, 28][i] / 12); tone(.08 + i * .055, f, .18, .7, f, 'triangle'); } hiss(.05, .12, .5, 6000, 9000, 2); if (k > 5) { tone(0, 110, .7, .7, 30); quack(.6, 1.1, .2); quack(.85, 1.3, .3); } }),
    drain: play(() => { for (let i = 0; i < 7; i++) tone(i * .085, 420 - i * 38, .22, .1, 250 - i * 22); hiss(0, .2, .8, 900, 180, 3); quack(.75, .7, .14); }),
    tick: play((last) => tone(0, last ? 1500 : 1000, .1, .04)),
    fire: play(() => { hiss(0, .3, .6, 500, 1600, .8, .2); tone(0, 80, .3, .5, 140); }),
  };
})(globalThis);
