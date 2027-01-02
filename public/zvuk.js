'use strict';
// Zvučni efekti napravljeni od šuma i kratkih tonova. Namjerno nema melodija ni ritma: samo zvukovi.
const Zvuk = (() => {
  let ac, out, noise, muted = false;
  try { muted = localStorage.getItem('so-zvuk') === '0'; } catch {}
  const unlock = () => {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const lim = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = .7; out.connect(lim).connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch {}
  };
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  const env = (at, len, vol, attack) => { const g = ac.createGain(), t = ac.currentTime + at; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); return [g, t]; };
  function sum(at, len, vol, type, f0, f1 = f0, q = 1, attack = .005, shake = 0) {
    const [g, t] = env(at, len, vol, attack), s = ac.createBufferSource(), f = ac.createBiquadFilter();
    s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    s.connect(f);
    if (shake) { const a = ac.createGain(), o = ac.createOscillator(), d = ac.createGain(); a.gain.value = .6; d.gain.value = .4; o.frequency.value = shake; o.connect(d).connect(a.gain); f.connect(a).connect(g); o.start(t); o.stop(t + len); } else f.connect(g);
    s.start(t, Math.random()); s.stop(t + len);
  }
  function ton(at, len, vol, type, f0, f1 = f0, attack = .005) { const [g, t] = env(at, len, vol, attack), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(g); o.start(t); o.stop(t + len); }
  const fx = {
    klik: () => sum(0, .04, .25, 'highpass', 2500),
    tik: () => sum(0, .05, .3, 'bandpass', 1800, 1800, 6),
    zakljucaj: () => { sum(0, .06, .5, 'bandpass', 900, 900, 3); sum(.07, .1, .5, 'bandpass', 420, 420, 3); },
    faza: () => sum(0, .5, .22, 'bandpass', 500, 2600, 2, .25),
    tacno: () => ton(0, .3, .22, 'sine', 940),
    netacno: () => ton(0, .32, .14, 'sawtooth', 150, 85),
    obavijest: () => ton(0, .9, .25, 'sine', 620, 600, .02),
    pjesadija: (v = 1) => { for (let i = 0; i < 6; i++) { sum(i * .3, .13, .5 * v, 'lowpass', 420, 120); sum(i * .3 + .02, .06, .1 * v, 'highpass', 3000); } },
    tenk: (v = 1) => { sum(0, 2, .9 * v, 'lowpass', 150, 190, 2, .25, 13); sum(0, 2, .1 * v, 'bandpass', 1500, 1700, 5, .3, 17); },
    dron: (v = 1) => { ton(0, 1.9, .05 * v, 'sawtooth', 205, 235, .3); ton(0, 1.9, .05 * v, 'sawtooth', 212, 246, .3); sum(0, 1.9, .12 * v, 'bandpass', 1300, 1700, 4, .3, 31); },
    avion: (v = 1) => { sum(0, 1.9, .5 * v, 'bandpass', 500, 2600, 1, .8); sum(.5, 1.6, .5 * v, 'lowpass', 900, 160, 1, .4); },
    raketa: (v = 1) => { sum(0, 2.2, .8 * v, 'lowpass', 260, 2400, 1, .12, 23); sum(0, 2, .2 * v, 'highpass', 1800, 4200, 1, .5); },
    pucanj: (v = 1) => { sum(0, .5, .9 * v, 'lowpass', 1600, 110); ton(0, .25, .5 * v, 'sine', 130, 42); },
    eksplozija: (v = 1) => { sum(0, 1.7, 1.1 * v, 'lowpass', 1100, 50); ton(0, .7, .8 * v, 'sine', 88, 26); sum(.12, 1.2, .2 * v, 'bandpass', 2300, 500, 1); },
    odbijeno: (v = 1) => { sum(0, .35, .5 * v, 'bandpass', 2100, 1500, 9); sum(0, .6, .5 * v, 'lowpass', 500, 80); },
    zastava: () => sum(0, 1.6, .22, 'bandpass', 500, 900, 1.5, .3, 7),
  };
  return {
    play(n, ...a) { if (muted || !ac || ac.state !== 'running' || document.hidden && n !== 'obavijest') return; try { fx[n](...a); } catch {} },
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem('so-zvuk', muted ? '0' : '1'); } catch {} return muted; },
  };
})();
