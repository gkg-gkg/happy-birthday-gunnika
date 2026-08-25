/* ==========================================================================
   main.js — wires up all the interactive bits:
   gift-open gate, floating/poppable balloons, the blow-out cake,
   the letter reveal, and the music toggle.
   ========================================================================== */
(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);

  document.addEventListener("DOMContentLoaded", () => {
    const gate = $("#gate");
    const giftbox = $("#giftbox");
    const site = $("#site");
    const musicToggle = $("#music-toggle");

    /* ----------------------------------------------------------------
       1. OPENING GATE — tap the gift to reveal the site
    ---------------------------------------------------------------- */
    let opened = false;
    function openGate() {
      if (opened) return;
      opened = true;

      Confetti.burst(innerWidth / 2, innerHeight * 0.62, {
        count: 200, power: 16, spread: Math.PI * 2,
      });
      Confetti.rain(1600);

      gate.classList.add("open");
      site.classList.add("revealed");
      document.body.classList.add("unlocked");

      try {
        BdayMusic.start();
        musicToggle.classList.add("on");
      } catch (e) { /* audio may need a further gesture on some browsers */ }

      setTimeout(() => {
        gate.style.display = "none";
        startHero();
      }, 850);
    }
    giftbox.addEventListener("click", openGate);

    /* ----------------------------------------------------------------
       2. MUSIC TOGGLE
    ---------------------------------------------------------------- */
    musicToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const on = BdayMusic.toggle();
      musicToggle.classList.toggle("on", on);
    });

    /* ----------------------------------------------------------------
       3. HERO — count-up age + floating, poppable balloons
    ---------------------------------------------------------------- */
    let heroStarted = false;
    function startHero() {
      if (heroStarted) return;
      heroStarted = true;
      countUpAge();
      startBalloons();
    }

    function countUpAge() {
      const el = $("#age-num");
      if (!el) return;
      let n = 0;
      const target = 16;
      const step = () => {
        n += 1;
        el.textContent = n;
        if (n < target) setTimeout(step, 70);
      };
      step();
    }

    // ---- Balloons ----
    const layer = $("#balloon-layer");
    const BALLOON_COLORS = [
      ["#ff5fa2", "#c81e6a"], ["#ffd166", "#f0932b"], ["#4cc9f0", "#1b8bbd"],
      ["#b388ff", "#7a4fe0"], ["#8affc1", "#28b487"], ["#ff8fab", "#e05780"],
    ];
    const balloons = [];
    let balloonRAF = null;

    function spawnBalloon() {
      const el = document.createElement("button");
      el.className = "balloon";
      el.setAttribute("aria-label", "Pop the balloon");
      const [c1, c2] = BALLOON_COLORS[(Math.random() * BALLOON_COLORS.length) | 0];
      el.style.setProperty("--c1", c1);
      el.style.setProperty("--c2", c2);
      el.innerHTML = '<span class="balloon-string"></span>';

      const size = 46 + Math.random() * 34;
      const b = {
        el,
        size,
        x: 20 + Math.random() * (innerWidth - 80),
        y: innerHeight + 60,
        speed: 0.5 + Math.random() * 0.9,
        swayAmp: 12 + Math.random() * 26,
        swayFreq: 0.008 + Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2,
        popped: false,
      };
      el.style.width = size + "px";
      el.style.height = size * 1.22 + "px";

      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        popBalloon(b);
      });

      layer.appendChild(el);
      balloons.push(b);
    }

    function popBalloon(b) {
      if (b.popped) return;
      b.popped = true;
      const rect = b.el.getBoundingClientRect();
      Confetti.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, {
        count: 34, power: 10, spread: Math.PI * 2,
        colors: [b.el.style.getPropertyValue("--c1"), b.el.style.getPropertyValue("--c2"), "#fff"],
      });
      try { BdayMusic.pop(); } catch (e) {}
      b.el.classList.add("pop");
      setTimeout(() => removeBalloon(b), 260);
    }

    function removeBalloon(b) {
      const i = balloons.indexOf(b);
      if (i !== -1) balloons.splice(i, 1);
      if (b.el.parentNode) b.el.parentNode.removeChild(b.el);
    }

    function updateBalloons() {
      for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        if (b.popped) continue;
        b.y -= b.speed;
        b.phase += b.swayFreq;
        const drawX = b.x + Math.sin(b.phase) * b.swayAmp;
        b.el.style.transform = `translate(${drawX}px, ${b.y}px)`;
        if (b.y < -160) removeBalloon(b);
      }
      balloonRAF = requestAnimationFrame(updateBalloons);
    }

    function startBalloons() {
      for (let i = 0; i < 5; i++) setTimeout(spawnBalloon, i * 500);
      setInterval(() => {
        if (balloons.length < 9 && !document.hidden) spawnBalloon();
      }, 1400);
      if (balloonRAF == null) balloonRAF = requestAnimationFrame(updateBalloons);
    }

    // ---- Celebrate button ----
    $("#celebrate-btn").addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      Confetti.burst(r.left + r.width / 2, r.top, {
        count: 140, power: 17, spread: Math.PI * 0.7, dir: -Math.PI / 2,
      });
    });

    /* ----------------------------------------------------------------
       4. CAKE — click candles to blow them out, then make a wish
    ---------------------------------------------------------------- */
    const NUM_CANDLES = 8;
    const candlesWrap = $("#candles");
    const cakeSub = $("#cake-sub");
    const wishMsg = $("#wish-msg");
    const relightBtn = $("#relight-btn");
    let litCount = NUM_CANDLES;

    function buildCake() {
      candlesWrap.innerHTML = "";
      litCount = NUM_CANDLES;
      for (let i = 0; i < NUM_CANDLES; i++) {
        const candle = document.createElement("button");
        candle.className = "candle lit";
        candle.setAttribute("aria-label", "Blow out this candle");
        candle.innerHTML =
          '<span class="flame"></span><span class="smoke"></span><span class="wick"></span>';
        candle.addEventListener("click", (ev) => {
          ev.stopPropagation();
          blowCandle(candle);
        });
        candlesWrap.appendChild(candle);
      }
      wishMsg.classList.remove("show");
      wishMsg.textContent = "";
      cakeSub.textContent = "Click the candles to blow them out…";
      relightBtn.hidden = true;
    }

    function blowCandle(candle) {
      if (!candle.classList.contains("lit")) return;
      candle.classList.remove("lit");
      candle.classList.add("out");
      litCount--;
      if (litCount <= 0) allCandlesOut();
    }

    function allCandlesOut() {
      cakeSub.textContent = "";
      wishMsg.innerHTML = "You did it! 🌠<br>Make a wish, Gunnika…";
      wishMsg.classList.add("show");
      relightBtn.hidden = false;
      const r = $(".cake").getBoundingClientRect();
      Confetti.burst(r.left + r.width / 2, r.top + 20, {
        count: 160, power: 15, spread: Math.PI * 1.2, dir: -Math.PI / 2,
      });
      Confetti.rain(1400);
    }

    relightBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      buildCake();
    });

    buildCake();

    /* ----------------------------------------------------------------
       5. LETTER — tap the envelope to reveal the message
    ---------------------------------------------------------------- */
    const envelope = $("#envelope");
    const letterCard = $("#letter-card");
    let letterOpen = false;

    function openLetter() {
      if (letterOpen) return;
      letterOpen = true;
      envelope.classList.add("opened");
      setTimeout(() => {
        letterCard.classList.add("show");
        letterCard.setAttribute("aria-hidden", "false");
        const r = letterCard.getBoundingClientRect();
        Confetti.burst(innerWidth / 2, Math.max(r.top, 120), {
          count: 120, power: 13, spread: Math.PI * 2,
          colors: ["#ffd166", "#ff5fa2", "#b388ff", "#fff"],
        });
      }, 480);
    }
    envelope.addEventListener("click", openLetter);
    envelope.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLetter(); }
    });

    // Auto-open once the letter scrolls into view (so it isn't missed).
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setTimeout(openLetter, 900);
            io.disconnect();
          }
        });
      }, { threshold: 0.5 });
      io.observe(envelope);
    }
  });
})();
