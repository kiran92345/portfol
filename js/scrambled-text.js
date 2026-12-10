/* ==========================================================================
   js/scrambled-text.js — Vanilla JS Port of React Bits <ScrambledText />
   ==========================================================================
   Zero-dependency character-split pointer scramble, intro decode, physical
   falloff (scramble / lift / blur / magnify), and radial click-burst wave.
   ========================================================================== */

(function (app) {
  'use strict';

  const PHYSICAL = { lift: true, blur: true, magnify: true };

  const falloff = (distance, radius) => {
    if (distance >= radius) return 0;
    const f = 1 - Math.pow(distance / radius, 2);
    return f * f;
  };

  /**
   * Mount <ScrambledText /> onto `rootEl`.
   * @param {HTMLElement} rootEl
   * @param {Object} [options]
   * @returns {{ setText: (nextText: string) => void, destroy: () => void }}
   */
  app.mountScrambledText = function mountScrambledText(rootEl, options = {}) {
    if (!rootEl) return { setText: () => {}, destroy: () => {} };

    const opts = {
      text: rootEl.textContent.trim() || 'VIDEO CUM PHOTO/BROCHURE EDITOR',
      radius: 100,
      duration: 1.2,
      speed: 0.5,
      scrambleChars: '.:',
      scrambleColor: '#FFFFFF',
      effect: 'scramble',
      strength: 1,
      trail: 0.6,
      clickBurst: true,
      intro: true,
      ...options
    };

    const isReduced = () => document.documentElement.dataset.reducedEffects === 'true';

    let currentText = String(opts.text);
    let chars = [];
    let glyphs = [];
    let originals = [];
    let points = [];
    let charTimers = [];
    let waves = [];
    let measured = false;
    let fontPx = 16;
    let raf = 0;
    let last = 0;
    let moveFrame = 0;
    let io = null;
    let resizeObs = null;
    const pointer = { x: 0, y: 0, sx: 0, sy: 0, inside: false };

    rootEl.classList.add('scrambled-text');

    const srSpan = document.createElement('span');
    srSpan.className = 'scrambled-text-sr';
    const textWrap = document.createElement('span');
    textWrap.className = 'scrambled-text__inner';
    textWrap.setAttribute('aria-hidden', 'true');
    rootEl.replaceChildren(srSpan, textWrap);

    const stopCharScramble = (index) => {
      if (charTimers[index]) {
        cancelAnimationFrame(charTimers[index].raf);
        charTimers[index] = null;
      }
      const glyph = glyphs[index];
      if (glyph) {
        glyph.textContent = originals[index];
        glyph.classList.remove('is-scrambling');
        glyph.style.color = '';
      }
    };

    const triggerScramble = (index, totalDuration, revealDelay = 0) => {
      if (isReduced() || !glyphs[index] || originals[index] === ' ') return;
      const prev = charTimers[index];
      if (prev) cancelAnimationFrame(prev.raf);

      const glyph = glyphs[index];
      const orig = originals[index];
      const pool = opts.scrambleChars || '.:';
      const durMs = Math.max(120, totalDuration * 1000);
      const delayMs = Math.max(0, revealDelay * 1000);
      const stepMs = Math.max(22, 90 - Math.min(1, opts.speed) * 65);
      const start = performance.now();
      let lastSwap = 0;

      const state = { raf: 0 };
      charTimers[index] = state;

      const loop = (now) => {
        if (charTimers[index] !== state) return;
        const elapsed = now - start;
        if (elapsed >= durMs || isReduced()) {
          glyph.textContent = orig;
          glyph.classList.remove('is-scrambling');
          glyph.style.color = '';
          charTimers[index] = null;
          return;
        }
        if (elapsed >= delayMs) {
          // Reveal settled
          glyph.textContent = orig;
          glyph.classList.remove('is-scrambling');
          glyph.style.color = '';
          charTimers[index] = null;
          return;
        }
        if (now - lastSwap >= stepMs) {
          lastSwap = now;
          glyph.textContent = pool[Math.floor(Math.random() * pool.length)];
          glyph.classList.add('is-scrambling');
          if (opts.scrambleColor) glyph.style.color = opts.scrambleColor;
        }
        state.raf = requestAnimationFrame(loop);
      };

      state.raf = requestAnimationFrame(loop);
    };

    const buildChars = (text) => {
      charTimers.forEach((_, idx) => stopCharScramble(idx));
      currentText = String(text || '');
      srSpan.textContent = currentText;
      rootEl.setAttribute('aria-label', currentText);
      textWrap.innerHTML = '';

      chars = [];
      glyphs = [];
      originals = [];
      points = [];
      charTimers = [];
      measured = false;

      const words = currentText.split(/(\s+)/);
      words.forEach((segment) => {
        if (!segment) return;
        if (/^\s+$/.test(segment)) {
          textWrap.appendChild(document.createTextNode(' '));
          return;
        }
        const wordEl = document.createElement('span');
        wordEl.className = 'st-word';

        for (const ch of segment) {
          const charEl = document.createElement('span');
          charEl.className = 'st-char';

          const sizer = document.createElement('span');
          sizer.className = 'st-sizer';
          sizer.textContent = ch;

          const glyph = document.createElement('span');
          glyph.className = 'st-glyph';
          glyph.textContent = ch;

          charEl.append(sizer, glyph);
          wordEl.appendChild(charEl);

          chars.push(charEl);
          glyphs.push(glyph);
          originals.push(ch);
          points.push({ x: 0, y: 0, energy: 0, dx: 0, dy: 0, shown: false });
          charTimers.push(null);
        }

        textWrap.appendChild(wordEl);
      });
    };

    const measure = () => {
      fontPx = parseFloat(window.getComputedStyle(rootEl).fontSize) || 16;
      const rootRect = rootEl.getBoundingClientRect();
      const scaleX = rootEl.offsetWidth ? rootRect.width / rootEl.offsetWidth : 1;
      const scaleY = rootEl.offsetHeight ? rootRect.height / rootEl.offsetHeight : 1;
      chars.forEach((charEl, i) => {
        const r = charEl.getBoundingClientRect();
        points[i].x = (r.left - rootRect.left + r.width / 2) / (scaleX || 1);
        points[i].y = (r.top - rootRect.top + r.height / 2) / (scaleY || 1);
      });
      measured = true;
    };

    const toLocal = (e) => {
      const rect = rootEl.getBoundingClientRect();
      const scaleX = rootEl.offsetWidth ? rect.width / rootEl.offsetWidth : 1;
      const scaleY = rootEl.offsetHeight ? rect.height / rootEl.offsetHeight : 1;
      return [(e.clientX - rect.left) / (scaleX || 1), (e.clientY - rect.top) / (scaleY || 1)];
    };

    const clearCharFX = (i) => {
      const char = chars[i];
      if (!char) return;
      char.style.transform = '';
      char.style.filter = '';
      char.style.opacity = '';
      char.style.zIndex = '';
      points[i].shown = false;
    };

    const paint = (i, mode, amount) => {
      const p = points[i];
      const e = p.energy;
      if (e < 0.001) {
        if (p.shown) clearCharFX(i);
        return;
      }
      const char = chars[i];
      p.shown = true;
      if (mode === 'lift') {
        char.style.transform = `translate3d(0, ${(-e * fontPx * 0.75 * amount).toFixed(2)}px, 0)`;
      } else if (mode === 'blur') {
        char.style.filter = `blur(${(e * fontPx * 0.24 * amount).toFixed(2)}px)`;
        char.style.opacity = (1 - e * Math.min(0.7, 0.45 * amount)).toFixed(3);
        char.style.transform = `scale(${(1 + e * 0.15 * amount).toFixed(4)})`;
      } else {
        char.style.transform = `translate3d(${p.dx.toFixed(2)}px, ${p.dy.toFixed(2)}px, 0) scale(${(1 + e * 0.85 * amount).toFixed(4)})`;
        char.style.zIndex = `${Math.round(e * 10)}`;
      }
    };

    const tick = (now) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (!measured) measure();
      const mode = PHYSICAL[opts.effect] && !isReduced() ? opts.effect : '';
      const amount = Math.max(0, opts.strength);
      const reach = Math.max(1, opts.radius);
      const width = Math.max(fontPx * 1.3, 16);
      const swell = mode === 'magnify' ? 0.55 : 1;
      const follow = 1 - Math.exp(-dt / 0.06);
      const attack = 1 - Math.exp(-dt / 0.08);
      const release = 1 - Math.exp(-dt / Math.max(0.04, opts.trail / 3));

      pointer.sx += (pointer.x - pointer.sx) * follow;
      pointer.sy += (pointer.y - pointer.sy) * follow;

      for (const wave of waves) {
        wave.age += dt;
        const t = Math.min(1, wave.age / wave.life);
        wave.r = wave.reach * (1 - (1 - t) * (1 - t));
        wave.fade = t < 0.75 ? 1 : 1 - Math.pow((t - 0.75) / 0.25, 2);
      }

      let busy = waves.length > 0 || Math.abs(pointer.x - pointer.sx) + Math.abs(pointer.y - pointer.sy) > 0.2;
      for (let i = 0; i < chars.length; i += 1) {
        const p = points[i];
        let target = 0;
        let tx = 0;
        let ty = 0;
        if (mode && pointer.inside) {
          const ax = p.x - pointer.sx;
          const ay = p.y - pointer.sy;
          target = falloff(Math.hypot(ax, ay), reach);
          tx = ax * 0.5 * amount * target;
          ty = ay * 0.5 * amount * target;
        }
        for (const wave of waves) {
          const ax = p.x - wave.x;
          const ay = p.y - wave.y;
          const d = Math.hypot(ax, ay);
          const strengthAt = 1 - (0.6 * d) / wave.reach;
          if (!wave.hit[i] && d <= wave.r) {
            wave.hit[i] = 1;
            const dSec = Math.max(0.22, opts.duration * (0.2 + 0.5 * strengthAt));
            triggerScramble(i, dSec, dSec);
          }
          if (mode) {
            const band = swell * strengthAt * wave.fade * Math.exp(-Math.pow((d - wave.r) / width, 2));
            if (band > target) {
              const push = (fontPx * 0.6 * amount * band) / (d || 1);
              target = band;
              tx = ax * push;
              ty = ay * push;
            }
          }
        }
        const k = target > p.energy ? attack : release;
        p.energy += (target - p.energy) * k;
        if (Math.abs(target - p.energy) > 0.0005) busy = true;
        if (mode === 'magnify') {
          p.dx += (tx - p.dx) * k;
          p.dy += (ty - p.dy) * k;
        }
        if (!mode) {
          if (p.shown) clearCharFX(i);
          continue;
        }
        paint(i, mode, amount);
      }

      for (let j = waves.length - 1; j >= 0; j -= 1) {
        if (waves[j].age >= waves[j].life) waves.splice(j, 1);
      }

      if (busy) raf = requestAnimationFrame(tick);
      else last = 0;
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const scrambleNearPointer = () => {
      moveFrame = 0;
      if (!measured) measure();
      glyphs.forEach((_, index) => {
        const p = points[index];
        const dist = Math.hypot(pointer.x - p.x, pointer.y - p.y);
        if (dist < opts.radius) {
          const dSec = Math.max(0.18, opts.duration * (1 - dist / opts.radius));
          triggerScramble(index, dSec, dSec);
        }
      });
    };

    const playIntro = () => {
      if (!opts.intro || isReduced()) return;
      const total = opts.duration;
      glyphs.forEach((_, index) => {
        const reveal = 0.15 + total * (0.75 * (index / Math.max(1, glyphs.length)) + 0.25 * Math.random());
        triggerScramble(index, reveal + 0.05, reveal);
      });
    };

    const handleEnter = () => {
      measured = false;
    };

    const handleMove = (e) => {
      const [x, y] = toLocal(e);
      pointer.x = x;
      pointer.y = y;
      if (!pointer.inside) {
        pointer.sx = x;
        pointer.sy = y;
        pointer.inside = true;
      }
      if (PHYSICAL[opts.effect]) {
        if (!isReduced()) wake();
      } else if (!moveFrame) {
        moveFrame = requestAnimationFrame(scrambleNearPointer);
      }
    };

    const handleLeave = () => {
      pointer.inside = false;
      wake();
    };

    const handleDown = (e) => {
      if (!opts.clickBurst || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (!measured) measure();
      const [x, y] = toLocal(e);
      let reach = 0;
      for (const p of points) reach = Math.max(reach, Math.hypot(p.x - x, p.y - y));
      reach += fontPx;
      if (waves.length > 3) waves.shift();
      waves.push({
        x,
        y,
        age: 0,
        r: 0,
        fade: 1,
        reach,
        life: 0.45 + reach / 1100,
        hit: new Uint8Array(chars.length)
      });
      wake();
    };

    buildChars(currentText);

    if (opts.intro && !isReduced()) {
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          io.disconnect();
          playIntro();
        },
        { rootMargin: '0px 0px -5% 0px' }
      );
      io.observe(rootEl);
    }

    resizeObs = new ResizeObserver(() => {
      measured = false;
    });
    resizeObs.observe(rootEl);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measured = false;
      });
    }

    rootEl.addEventListener('pointerenter', handleEnter);
    rootEl.addEventListener('pointermove', handleMove);
    rootEl.addEventListener('pointerleave', handleLeave);
    rootEl.addEventListener('pointerdown', handleDown);

    return {
      setText(nextText) {
        const clean = String(nextText || '');
        if (clean === currentText) return;
        buildChars(clean);
        playIntro();
      },
      destroy() {
        charTimers.forEach((_, idx) => stopCharScramble(idx));
        cancelAnimationFrame(raf);
        cancelAnimationFrame(moveFrame);
        io?.disconnect();
        resizeObs?.disconnect();
        rootEl.removeEventListener('pointerenter', handleEnter);
        rootEl.removeEventListener('pointermove', handleMove);
        rootEl.removeEventListener('pointerleave', handleLeave);
        rootEl.removeEventListener('pointerdown', handleDown);
      }
    };
  };
})(window.Portfolio = window.Portfolio || {});
