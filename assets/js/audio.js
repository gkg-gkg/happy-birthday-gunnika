/* ==========================================================================
   audio.js — plays the "Happy Birthday" melody with the Web Audio API.
   No audio files: every note is synthesised on the fly. Also provides a
   short "pop" sound effect for the balloons.
   Exposes global `BdayMusic` = { start, stop, toggle, isPlaying, pop }.
   ========================================================================== */
(function (global) {
  "use strict";

  let ctx = null;
  let master = null;
  let playing = false;
  let loopTimer = null;

  // Note frequencies (Hz)
  const N = {
    G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25,
    D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
  };

  // The classic tune as [frequency, beats]
  const MELODY = [
    [N.G4, 0.75], [N.G4, 0.25], [N.A4, 1], [N.G4, 1], [N.C5, 1], [N.B4, 2],
    [N.G4, 0.75], [N.G4, 0.25], [N.A4, 1], [N.G4, 1], [N.D5, 1], [N.C5, 2],
    [N.G4, 0.75], [N.G4, 0.25], [N.G5, 1], [N.E5, 1], [N.C5, 1], [N.B4, 1], [N.A4, 2],
    [N.F5, 0.75], [N.F5, 0.25], [N.E5, 1], [N.C5, 1], [N.D5, 1], [N.C5, 2],
  ];
  const BEAT = 0.42; // seconds per beat

  function ensureCtx() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
  }

  // A soft, bell-like note built from two oscillators + a gentle envelope.
  function playNote(freq, start, dur) {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();

    o1.type = "triangle";
    o2.type = "sine";
    o1.frequency.value = freq;
    o2.frequency.value = freq * 2;
    o2.detune.value = 4;

    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.5, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.95);

    o1.connect(g);
    o2.connect(g);
    g.connect(master);

    o1.start(start);
    o2.start(start);
    o1.stop(start + dur);
    o2.stop(start + dur);
  }

  // Schedule one pass of the melody; returns its total length in seconds.
  function scheduleMelody() {
    let t = ctx.currentTime + 0.12;
    for (const [freq, beats] of MELODY) {
      const dur = beats * BEAT;
      if (freq) playNote(freq, t, dur * 0.9);
      t += dur;
    }
    return t - ctx.currentTime;
  }

  function fadeTo(value, time) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(value, ctx.currentTime, time || 0.25);
  }

  function start() {
    ensureCtx();
    if (playing) return;
    playing = true;
    fadeTo(0.26, 0.4);

    const loop = () => {
      if (!playing) return;
      const total = scheduleMelody();
      loopTimer = setTimeout(loop, (total + 0.7) * 1000);
    };
    loop();
  }

  function stop() {
    if (!playing) return;
    playing = false;
    if (loopTimer) clearTimeout(loopTimer);
    if (master) fadeTo(0.0001, 0.2);
  }

  function toggle() {
    playing ? stop() : start();
    return playing;
  }

  // Quick "pop" for balloons — a short pitch-dropping blip.
  function pop() {
    ensureCtx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const now = ctx.currentTime;
    o.type = "sine";
    o.frequency.setValueAtTime(700, now);
    o.frequency.exponentialRampToValueAtTime(180, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.35, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    o.connect(g);
    g.connect(ctx.destination); // pop is independent of the music volume
    o.start(now);
    o.stop(now + 0.18);
  }

  global.BdayMusic = { start, stop, toggle, isPlaying: () => playing, pop };
})(window);
