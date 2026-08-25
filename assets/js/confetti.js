/* ==========================================================================
   confetti.js — a tiny dependency-free canvas confetti engine
   Exposes a global `Confetti` with:
     Confetti.burst(x, y, opts)  -> one-shot spray from a point
     Confetti.rain(ms)           -> gentle fall from the top for `ms` millis
   ========================================================================== */
(function (global) {
  "use strict";

  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas.getContext("2d");

  let particles = [];
  let rafId = null;
  let dpr = 1;
  const rainUntil = { t: 0 }; // timestamp until which we keep dropping confetti

  const PALETTE = [
    "#ff5fa2", "#ffd166", "#4cc9f0", "#b388ff",
    "#ff8fab", "#8affc1", "#ffffff",
  ];
  const SHAPES = ["rect", "circle", "ribbon", "star", "heart"];

  function rand(min, max) { return Math.random() * (max - min) + min; }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  /* Keep the canvas matched to the viewport (and crisp on retina). */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
    canvas.style.width = innerWidth + "px";
    canvas.style.height = innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function makeParticle(x, y, o) {
    const angle = rand(o.dir - o.spread / 2, o.dir + o.spread / 2);
    const speed = rand(o.power * 0.35, o.power);
    return {
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      g: rand(0.12, 0.26),
      size: rand(6, 12),
      color: pick(o.colors),
      shape: o.shape || pick(SHAPES),
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.25, 0.25),
      swayAmp: rand(0.3, 1.4),
      swayFreq: rand(0.02, 0.06),
      life: 0,
      maxLife: rand(140, 240),
    };
  }

  function ensureLoop() {
    if (rafId == null) rafId = requestAnimationFrame(tick);
  }

  /* ---- public: burst from a point ---- */
  function burst(x, y, opts) {
    opts = opts || {};
    const o = {
      count: opts.count || 90,
      colors: opts.colors || PALETTE,
      power: opts.power || 13,
      spread: opts.spread != null ? opts.spread : Math.PI * 2, // full circle
      dir: opts.dir != null ? opts.dir : -Math.PI / 2,          // upward
      shape: opts.shape || null,
    };
    for (let i = 0; i < o.count; i++) particles.push(makeParticle(x, y, o));
    if (particles.length > 1400) particles.splice(0, particles.length - 1400);
    ensureLoop();
  }

  /* ---- public: gentle rain from the top ---- */
  function rain(ms) {
    rainUntil.t = performance.now() + (ms || 1200);
    ensureLoop();
  }

  function spawnRain() {
    const o = { colors: PALETTE, power: 4, spread: 0.6, dir: Math.PI / 2, shape: null };
    for (let i = 0; i < 3; i++) {
      const p = makeParticle(rand(0, innerWidth), -20, o);
      p.vy = rand(1.5, 3.5);
      p.vx = rand(-1, 1);
      particles.push(p);
    }
  }

  /* ---- shape drawing ---- */
  function drawShape(p) {
    const s = p.size;
    ctx.beginPath();
    switch (p.shape) {
      case "circle":
        ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "ribbon":
        ctx.fillRect(-s / 2, -s / 6, s, s / 3);
        break;
      case "star":
        for (let i = 0; i < 5; i++) {
          const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
          const r = s / 2;
          i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
                  : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        break;
      case "heart": {
        const h = s * 0.9;
        ctx.moveTo(0, h * 0.3);
        ctx.bezierCurveTo(h * 0.5, -h * 0.35, h * 0.9, h * 0.15, 0, h * 0.75);
        ctx.bezierCurveTo(-h * 0.9, h * 0.15, -h * 0.5, -h * 0.35, 0, h * 0.3);
        ctx.fill();
        break;
      }
      default: // rect
        ctx.fillRect(-s / 2, -s / 2, s, s * 0.66);
    }
  }

  function tick(now) {
    rafId = null;
    ctx.clearRect(0, 0, innerWidth, innerHeight);

    if (now < rainUntil.t) spawnRain();

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life++;
      p.vy += p.g;
      p.vx *= 0.99;
      p.x += p.vx + Math.sin(p.life * p.swayFreq) * p.swayAmp;
      p.y += p.vy;
      p.rot += p.vr;

      const fade = Math.max(0, 1 - p.life / p.maxLife);
      if (fade <= 0 || p.y > innerHeight + 40) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = fade;
      ctx.fillStyle = p.color;
      drawShape(p);
      ctx.restore();
    }

    if (particles.length > 0 || now < rainUntil.t) {
      ensureLoop();
    } else {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
    }
  }

  global.Confetti = { burst, rain };
})(window);
