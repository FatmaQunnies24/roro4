'use strict';
// All instrument sounds are synthesised with the Web Audio API (no audio files).
// Every function takes a start time `t` (AudioContext time) and a destination node,
// so sequences can be scheduled ahead and silenced by disconnecting their bus.

const Sound = (() => {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  const ksCache = new Map();

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  const now = () => ensure().currentTime;

  // A private gain node for one sequence; disconnect it to stop everything on it.
  function bus(volume = 1) {
    ensure();
    const g = ctx.createGain();
    g.gain.value = volume;
    g.connect(master);
    return g;
  }

  function noise() {
    if (!noiseBuf) {
      const len = ctx.sampleRate;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  // --- Darbuka -----------------------------------------------------------
  function dum(t, dest, vol = 1) {
    ensure(); t = t || ctx.currentTime; dest = dest || master;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(58, t + 0.22);
    env(g, t, 0.95 * vol, 0.004, 0.45);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + 0.5);

    const n = ctx.createBufferSource();
    n.buffer = noise();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 500;
    const ng = ctx.createGain();
    env(ng, t, 0.35 * vol, 0.002, 0.07);
    n.connect(f).connect(ng).connect(dest);
    n.start(t); n.stop(t + 0.1);
  }

  function tak(t, dest, vol = 1) {
    ensure(); t = t || ctx.currentTime; dest = dest || master;
    const n = ctx.createBufferSource();
    n.buffer = noise();
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 1.1;
    const ng = ctx.createGain();
    env(ng, t, 0.8 * vol, 0.001, 0.07);
    n.connect(f).connect(ng).connect(dest);
    n.start(t); n.stop(t + 0.1);

    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(820, t);
    o.frequency.exponentialRampToValueAtTime(520, t + 0.05);
    env(g, t, 0.3 * vol, 0.001, 0.06);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + 0.08);
  }

  function drum(type, t, dest, vol = 1) {
    if (type === 'D') dum(t, dest, vol);
    else if (type === 'T') tak(t, dest, vol);
  }

  function click(t, dest, accent = false) {
    ensure(); t = t || ctx.currentTime; dest = dest || master;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = accent ? 1600 : 1100;
    env(g, t, accent ? 0.22 : 0.13, 0.001, 0.04);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + 0.06);
  }

  // --- Oud: Karplus-Strong plucked string --------------------------------
  function ksBuffer(freq) {
    const key = Math.round(freq * 10);
    if (ksCache.has(key)) return ksCache.get(key);
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 1.8);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const N = Math.max(2, Math.round(sr / freq));
    const ring = new Float32Array(N);
    let prev = 0;
    for (let i = 0; i < N; i++) { // softened noise burst = felt-like pick
      const r = Math.random() * 2 - 1;
      ring[i] = 0.6 * r + 0.4 * prev;
      prev = ring[i];
    }
    let idx = 0;
    for (let i = 0; i < len; i++) {
      const a = ring[idx];
      const b = ring[(idx + 1) % N];
      d[i] = a;
      ring[idx] = 0.4985 * (a + b);
      idx = (idx + 1) % N;
    }
    ksCache.set(key, buf);
    return buf;
  }

  function oud(freq, t, dest, vol = 1) {
    ensure(); t = t || ctx.currentTime; dest = dest || master;
    const src = ctx.createBufferSource();
    src.buffer = ksBuffer(freq);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 2600;
    const body = ctx.createBiquadFilter(); // wooden body resonance
    body.type = 'peaking'; body.frequency.value = 220; body.gain.value = 5; body.Q.value = 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9 * vol, t);
    g.gain.setTargetAtTime(0.0001, t + 1.2, 0.15);
    src.connect(f).connect(body).connect(g).connect(dest);
    src.start(t); src.stop(t + 1.8);
  }

  // --- Shababa: breathy end-blown flute ----------------------------------
  function shababa(freq, t, dur, dest, vol = 1) {
    ensure(); t = t || ctx.currentTime; dest = dest || master; dur = dur || 0.5;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.5 * vol, t + 0.06);
    out.gain.setValueAtTime(0.5 * vol, t + dur);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 3000;
    out.connect(lp).connect(dest);

    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = 'sine'; o2.frequency.value = freq * 2;
    const g2 = ctx.createGain(); g2.gain.value = 0.15;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.5;
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0, t);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.009, t + 0.25);
    lfo.connect(lfoGain);
    lfoGain.connect(o.frequency);
    lfoGain.connect(o2.frequency);

    const n = ctx.createBufferSource();
    n.buffer = noise(); n.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass'; nf.frequency.value = freq * 2; nf.Q.value = 1.5;
    const ng = ctx.createGain(); ng.gain.value = 0.12;

    o.connect(out);
    o2.connect(g2).connect(out);
    n.connect(nf).connect(ng).connect(out);
    const end = t + dur + 0.15;
    [o, o2, lfo, n].forEach((s) => { s.start(t); s.stop(end); });
  }

  // --- Organ pipe: additive harmonics plus a short "chiff" ---------------
  function organ(freq, t, dur, dest, vol = 1) {
    ensure(); t = t || ctx.currentTime; dest = dest || master; dur = dur || 1;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.32 * vol, t + 0.06);
    out.gain.setValueAtTime(0.32 * vol, t + dur);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);
    out.connect(dest);
    const partials = [[1, 1], [2, 0.5], [3, 0.32], [4, 0.18], [5, 0.1], [6, 0.08]];
    const end = t + dur + 0.4;
    partials.forEach(([mult, amp], i) => {
      if (freq * mult > 12000) return;
      const o = ctx.createOscillator();
      o.frequency.value = freq * mult;
      o.detune.value = i % 2 ? 2 : -2;
      const g = ctx.createGain(); g.gain.value = amp;
      o.connect(g).connect(out);
      o.start(t); o.stop(end);
    });
    const n = ctx.createBufferSource();
    n.buffer = noise();
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass'; nf.frequency.value = Math.min(freq * 3, 8000); nf.Q.value = 3;
    const ng = ctx.createGain();
    env(ng, t, 0.25 * vol, 0.01, 0.08);
    n.connect(nf).connect(ng).connect(dest);
    n.start(t); n.stop(t + 0.15);
  }

  // Old church bell: inharmonic partials with long decay.
  function bell(freq, t, dest, vol = 1) {
    ensure(); t = t || ctx.currentTime; dest = dest || master;
    [[0.5, 0.5], [1, 0.8], [1.19, 0.35], [1.56, 0.25], [2, 0.3], [2.74, 0.15], [3.76, 0.08]].forEach(([r, a]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq * r;
      env(g, t, 0.18 * a * vol, 0.005, 2.6 / Math.sqrt(r));
      o.connect(g).connect(dest);
      o.start(t); o.stop(t + 3);
    });
  }

  // Held organ tone (drone). Returns {stop()}.
  function sustain(freq, vol = 0.7) {
    ensure();
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.22 * vol, t + 0.3);
    out.connect(master);
    const oscs = [[1, 1], [2, 0.45], [3, 0.25], [4, 0.12]].map(([m, a]) => {
      const o = ctx.createOscillator();
      o.frequency.value = freq * m;
      const g = ctx.createGain(); g.gain.value = a;
      o.connect(g).connect(out);
      o.start(t);
      return o;
    });
    let stopped = false;
    return {
      stop() {
        if (stopped) return;
        stopped = true;
        const n = ctx.currentTime;
        out.gain.cancelScheduledValues(n);
        out.gain.setValueAtTime(Math.max(out.gain.value, 0.0002), n);
        out.gain.exponentialRampToValueAtTime(0.0001, n + 0.4);
        oscs.forEach((o) => o.stop(n + 0.45));
      },
    };
  }

  function instrument(name, freq, t, dur, dest, vol = 1) {
    if (name === 'oud') oud(freq, t, dest, vol);
    else if (name === 'shababa') shababa(freq, t, dur, dest, vol);
    else organ(freq, t, dur, dest, vol);
  }

  return { ensure, now, bus, dum, tak, drum, click, oud, shababa, organ, bell, sustain, instrument };
})();
