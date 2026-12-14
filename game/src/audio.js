// Every sound is synthesized with WebAudio: cast whoosh, plop, nibbles, the bite
// alarm, reel clicks that quicken with tension, splashes, coin and fanfare.
// Ambience is filtered noise for water plus occasional bird chirps.
export function makeAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambienceOn = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, { gain = 0.2, freq = 800, q = 0.8, slide = 0, delay = 0, type = 'bandpass' } = {}) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
    if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    uiClick() { tone(660, 0.07, { type: 'triangle', gain: 0.12 }); },
    uiMove() { tone(440, 0.05, { type: 'triangle', gain: 0.07 }); },
    castWhoosh() { noise(0.45, { gain: 0.16, freq: 500, slide: 1400, q: 1.4 }); },
    plop() {
      tone(320, 0.16, { gain: 0.22, slide: -220 });
      noise(0.18, { gain: 0.1, freq: 900, slide: -500 });
    },
    nibble() { tone(880, 0.06, { type: 'triangle', gain: 0.1 }); },
    biteAlarm() {
      // The kerplunk: bobber gone under, distinct from every nibble tick.
      tone(420, 0.18, { gain: 0.26, slide: -300 });
      noise(0.4, { gain: 0.26, freq: 620, slide: -320 });
      tone(1180, 0.12, { type: 'square', gain: 0.08, delay: 0.05 });
    },
    twitch() { noise(0.12, { gain: 0.07, freq: 1100, slide: -400 }); },
    creak() { tone(190, 0.16, { type: 'sawtooth', gain: 0.05, slide: 90 }); },
    golden() {
      [880, 1174, 1568].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.15, delay: i * 0.09 }));
    },
    // Cast meter release: pitch climbs with the zone.
    castZone(zone) {
      const base = { MISS: 392, GOOD: 587, AMAZING: 880, PERFECT: 1174 }[zone] || 587;
      tone(base, 0.16, { type: 'triangle', gain: 0.16 });
      if (zone === 'PERFECT' || zone === 'AMAZING') {
        tone(base * 1.5, 0.22, { type: 'triangle', gain: 0.14, delay: 0.08 });
      }
    },
    rainbow() {
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => {
        tone(f, 0.32, { type: 'triangle', gain: 0.15, delay: i * 0.07 });
      });
    },
    snag() { noise(0.3, { gain: 0.14, freq: 420, slide: -160, q: 1.6 }); },
    lift() { tone(740, 0.16, { type: 'triangle', gain: 0.14, slide: 320 }); },
    hookSet(perfect) {
      tone(perfect ? 990 : 740, 0.12, { type: 'triangle', gain: 0.18 });
      if (perfect) tone(1480, 0.18, { type: 'triangle', gain: 0.16, delay: 0.08 });
    },
    reelClick(tension) {
      tone(1500 + tension * 900, 0.03, { type: 'square', gain: 0.045 });
    },
    splash(big) {
      noise(big ? 0.6 : 0.3, { gain: big ? 0.3 : 0.16, freq: 650, slide: -350, q: 0.6 });
    },
    lineSnap() {
      tone(1900, 0.2, { type: 'sawtooth', gain: 0.16, slide: -1500 });
      noise(0.25, { gain: 0.14, freq: 2400, q: 2 });
    },
    escape() { tone(520, 0.35, { type: 'triangle', gain: 0.14, slide: -260 }); },
    coin() {
      tone(1320, 0.09, { type: 'square', gain: 0.08 });
      tone(1760, 0.16, { type: 'square', gain: 0.08, delay: 0.07 });
    },
    fanfare(rarity) {
      const base = [523, 659, 784, 1046];
      const notes = rarity >= 3 ? [...base, 1318, 1568] : base;
      notes.forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.17, delay: i * 0.11 }));
      if (rarity >= 4) noise(0.9, { gain: 0.08, freq: 3200, q: 0.5, delay: 0.2 });
    },
    dayEnd(win) {
      const notes = win ? [523, 659, 784, 1046, 784, 1046] : [392, 370, 349, 330];
      notes.forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.16, delay: i * 0.16 }));
    },
    /** Looping water wash + sparse birds; started once after the first gesture. */
    startAmbience() {
      if (ambienceOn || !ensure()) return;
      ambienceOn = true;
      const len = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        last = last * 0.94 + white * 0.06;
        data[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 520;
      const g = ctx.createGain(); g.gain.value = 0.16;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.06;
      lfo.connect(lfoGain).connect(g.gain);
      src.connect(filter).connect(g).connect(master);
      src.start(); lfo.start();
      const chirp = () => {
        if (!muted) {
          const f = 2200 + Math.random() * 1400;
          tone(f, 0.09, { gain: 0.035, slide: 500 });
          tone(f * 1.12, 0.08, { gain: 0.03, slide: -400, delay: 0.13 });
        }
        setTimeout(chirp, 3500 + Math.random() * 7000);
      };
      setTimeout(chirp, 1500);
    },
  };
}
