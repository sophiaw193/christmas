/* Countdown chime and shutter click, synthesised with Web Audio (no sound files).
   iPad Safari only allows audio after a tap, so Sound.unlock() runs on the first touch. */
const Sound = (() => {
  let ctx = null;

  function unlock() {
    try {
      if (ctx && ctx.state === 'running') return;   // already unlocked: leave later taps alone
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state !== 'running') ctx.resume();
      // a silent blip fully unlocks iOS audio
      const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
      s.buffer = b; s.connect(ctx.destination); s.start(0);
    } catch (e) { /* audio is optional */ }
  }

  function ready() {
    if (!ctx) return false;
    if (ctx.state !== 'running') ctx.resume();
    return true;
  }

  // soft bell: a few inharmonic partials with a quick strike and long decay
  function chime(high) {
    if (!ready()) return;
    const t = ctx.currentTime, f = high ? 1318.5 : 987.8;
    const out = ctx.createGain();
    out.gain.value = 0.32;
    out.connect(ctx.destination);
    [[1, 1], [2.01, 0.35], [3.02, 0.12], [4.17, 0.06]].forEach(([m, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(a, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3 / m + 0.2);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + 1.6);
    });
  }

  // mechanical shutter: two filtered noise clicks and a low thunk
  function shutter() {
    if (!ready()) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    [[0, 0.9, 3200], [0.085, 0.6, 2400]].forEach(([dt, vol, freq]) => {
      const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buf;
      bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 0.9;
      g.gain.value = vol;
      s.connect(bp); bp.connect(g); g.connect(ctx.destination);
      s.start(t + dt);
    });
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.08);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.12);
  }

  return { unlock, chime, shutter };
})();
