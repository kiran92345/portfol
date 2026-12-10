/* ==========================================================================
   js/depth-carousel.js — Vanilla JS Port of React Bits <DepthCarousel />
   ==========================================================================
   Zero-dependency 3D depth-stack carousel adapted from React Bits for ES2020+
   IIFE architecture. Supports pointer drag & fling, mouse wheel scrub,
   keyboard arrows, autoplay (pause on hover/focus), loop wrapping, and
   focus-vs-background click handling.
   ========================================================================== */

(function (app) {
  'use strict';

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  /**
   * Mount a 3D <DepthCarousel /> onto `rootEl`.
   * @param {HTMLElement} rootEl
   * @param {Object} [options]
   * @returns {{ setItems: (items: Array, resetPos?: boolean) => void, goTo: (idx: number, animate?: boolean) => void, destroy: () => void }}
   */
  app.mountDepthCarousel = function mountDepthCarousel(rootEl, options = {}) {
    if (!rootEl) return { setItems: () => {}, goTo: () => {}, destroy: () => {} };

    const opts = {
      items: [],
      cardWidth: 320,
      cardHeight: 410,
      radius: 18,
      tint: '#0A0B0F',
      depth: 220,
      spread: 90,
      tilt: 22,
      tiltDirection: 'right',
      perspective: 1400,
      visibleCards: 4,
      falloff: 0.2,
      blur: 6,
      duration: 700,
      autoplay: true,
      autoplayDelay: 3500,
      loop: true,
      showControls: true,
      showIndicators: true,
      renderCard: null,
      onChange: null,
      onActiveClick: null,
      ...options
    };

    const isReduced = () => document.documentElement.dataset.reducedEffects === 'true';

    rootEl.classList.add('depth-carousel');
    rootEl.style.setProperty('--dc-perspective', `${opts.perspective}px`);
    rootEl.setAttribute('role', 'group');
    rootEl.setAttribute('aria-roledescription', 'carousel');
    rootEl.setAttribute('aria-label', 'Project showcase carousel');
    rootEl.tabIndex = 0;

    let items = Array.isArray(opts.items) ? opts.items : [];
    let cardEls = [];
    let overlayEls = [];
    let dotEls = [];
    let pos = 0;
    let focusIdx = 0;
    let scale = 1;
    let tweenRaf = 0;
    let wheelTimer = 0;
    let autoTimer = 0;
    let drag = null;
    let hovered = false;
    let focused = false;
    let inView = true;

    const stageEl = document.createElement('div');
    stageEl.className = 'depth-carousel__stage';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'depth-carousel__arrow depth-carousel__arrow--prev';
    prevBtn.setAttribute('aria-label', 'Previous project');
    prevBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'depth-carousel__arrow depth-carousel__arrow--next';
    nextBtn.setAttribute('aria-label', 'Next project');
    nextBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    const dotsEl = document.createElement('div');
    dotsEl.className = 'depth-carousel__dots';
    dotsEl.setAttribute('role', 'tablist');
    dotsEl.setAttribute('aria-label', 'Project slides');

    rootEl.replaceChildren(stageEl);
    if (opts.showControls) rootEl.append(prevBtn, nextBtn);
    if (opts.showIndicators) rootEl.append(dotsEl);

    const stopTween = () => {
      if (tweenRaf) {
        cancelAnimationFrame(tweenRaf);
        tweenRaf = 0;
      }
    };

    const layout = (currentPos) => {
      const n = items.length;
      if (!n) return;
      const dir = opts.tiltDirection === 'left' ? -1 : 1;
      const useLoop = opts.loop && n > 1;

      for (let i = 0; i < n; i++) {
        const el = cardEls[i];
        if (!el) continue;

        let d = i - currentPos;
        if (useLoop) {
          d = ((d % n) + n) % n;
          if (d > n / 2) d -= n;
        }

        const back = Math.max(0, d);
        const az = Math.abs(d);
        const shown = az <= opts.visibleCards + 0.5;

        const tz = -opts.depth * d;
        const tx = dir * opts.spread * d;
        const ry = dir * opts.tilt * clamp(d, 0, 1);

        let opacity = d < 0 ? Math.max(0, 1 + d) : 1;
        if (!shown) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          el.style.pointerEvents = 'none';
          continue;
        }

        const brightness = Math.max(0.18, 1 - back * opts.falloff);
        const blurPx = opts.blur > 0 ? Math.min(opts.blur, (back / Math.max(1, opts.visibleCards)) * opts.blur) : 0;
        const zi = Math.round(2000 - d * 20);

        el.style.visibility = 'visible';
        el.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(4)}) translateX(${tx.toFixed(2)}px) translateZ(${tz.toFixed(2)}px) rotateY(${ry.toFixed(3)}deg)`;
        el.style.opacity = opacity.toFixed(3);
        if (blurPx >= 0.05) {
          el.style.filter = `brightness(${brightness.toFixed(3)}) blur(${blurPx.toFixed(2)}px)`;
        } else if (brightness < 0.99) {
          el.style.filter = `brightness(${brightness.toFixed(3)})`;
        } else {
          el.style.filter = 'none';
        }
        el.style.zIndex = String(zi);
        el.style.pointerEvents = opacity > 0.05 ? 'auto' : 'none';

        const ov = overlayEls[i];
        if (ov) ov.style.opacity = clamp(back * opts.falloff * 1.25, 0, 0.86).toFixed(3);
      }
    };

    const syncUI = (idx) => {
      cardEls.forEach((el, i) => {
        const isFront = i === idx;
        el.setAttribute('aria-hidden', String(!isFront));
        el.classList.toggle('is-front', isFront);
      });
      dotEls.forEach((dot, i) => {
        const isFront = i === idx;
        dot.classList.toggle('is-active', isFront);
        dot.setAttribute('aria-selected', String(isFront));
      });
    };

    const tweenTo = (target, animate = true) => {
      stopTween();
      const n = items.length;
      if (!n) return;
      const durMs = animate && !isReduced() ? opts.duration : 0;

      if (durMs <= 0) {
        pos = ((target % n) + n) % n;
        layout(pos);
        return;
      }

      const startPos = pos;
      const startTime = performance.now();

      const tick = (now) => {
        const t = clamp((now - startTime) / durMs, 0, 1);
        pos = startPos + (target - startPos) * easeOutCubic(t);
        layout(pos);
        if (t < 1) {
          tweenRaf = requestAnimationFrame(tick);
        } else {
          tweenRaf = 0;
          pos = ((target % n) + n) % n;
          layout(pos);
        }
      };

      tweenRaf = requestAnimationFrame(tick);
    };

    const setFocus = (rawIndex, animate = true) => {
      const n = items.length;
      if (!n) return;
      const useLoop = opts.loop && n > 1;
      const idx = useLoop ? ((rawIndex % n) + n) % n : clamp(rawIndex, 0, n - 1);
      let delta = idx - pos;
      if (useLoop) {
        delta = ((delta % n) + n) % n;
        if (delta > n / 2) delta -= n;
      }
      tweenTo(pos + delta, animate);
      if (idx !== focusIdx) {
        focusIdx = idx;
        syncUI(idx);
        if (typeof opts.onChange === 'function') opts.onChange(idx, items[idx]);
      } else {
        syncUI(idx);
      }
    };

    const navigateBy = (step) => setFocus(focusIdx + step, true);

    const buildSlides = () => {
      stopTween();
      const n = items.length;
      stageEl.innerHTML = '';
      dotsEl.innerHTML = '';
      cardEls = [];
      overlayEls = [];
      dotEls = [];

      items.forEach((item, i) => {
        const card = document.createElement('article');
        card.className = 'depth-carousel__card';
        card.style.width = `${opts.cardWidth}px`;
        card.style.height = `${opts.cardHeight}px`;
        card.style.borderRadius = `${opts.radius}px`;
        card.setAttribute('aria-roledescription', 'slide');
        card.setAttribute('aria-label', `${i + 1} of ${n}: ${item.title || ''}`);

        if (typeof opts.renderCard === 'function') {
          card.innerHTML = opts.renderCard(item, i);
        } else {
          const img = document.createElement('img');
          img.className = 'depth-carousel__img';
          img.src = item.image || '';
          img.alt = item.alt || item.title || '';
          img.draggable = false;
          card.appendChild(img);
        }

        const tint = document.createElement('span');
        tint.className = 'depth-carousel__tint';
        tint.style.background = opts.tint;
        card.appendChild(tint);

        card.addEventListener('click', (e) => {
          if (drag && drag.moved) return;
          if (e.target.closest('[data-open-project]')) {
            if (typeof opts.onActiveClick === 'function') opts.onActiveClick(item, i, e.target);
            return;
          }
          if (i !== focusIdx) {
            setFocus(i, true);
          } else if (typeof opts.onActiveClick === 'function') {
            opts.onActiveClick(item, i, card);
          }
        });

        stageEl.appendChild(card);
        cardEls.push(card);
        overlayEls.push(tint);

        if (opts.showIndicators && n > 1) {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.role = 'tab';
          dot.className = 'depth-carousel__dot';
          dot.setAttribute('aria-label', `Go to project ${i + 1}`);
          dot.addEventListener('click', () => setFocus(i, true));
          dotsEl.appendChild(dot);
          dotEls.push(dot);
        }
      });

      prevBtn.hidden = !opts.showControls || n <= 1;
      nextBtn.hidden = !opts.showControls || n <= 1;
      dotsEl.hidden = !opts.showIndicators || n <= 1;

      pos = 0;
      focusIdx = 0;
      syncUI(0);
      layout(0);
    };

    const updateScale = () => {
      const w = rootEl.clientWidth || 320;
      const needed = opts.cardWidth + Math.abs(opts.spread) * 2 + 96;
      scale = clamp(w / needed, 0.56, 1);
      layout(pos);
    };

    const startAutoplay = () => {
      if (autoTimer) clearInterval(autoTimer);
      autoTimer = 0;
      if (!opts.autoplay || isReduced() || items.length < 2) return;
      autoTimer = window.setInterval(() => {
        if (!hovered && !focused && inView && !document.hidden && !isReduced()) {
          navigateBy(1);
        }
      }, Math.max(opts.autoplayDelay, 800));
    };

    const onWheel = (e) => {
      if (items.length < 2) return;
      const horizIntent = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!horizIntent && !e.shiftKey) return;
      e.preventDefault();
      stopTween();
      const raw = horizIntent ? e.deltaX : e.deltaY;
      const delta = e.deltaMode === 1 ? raw * 24 : raw;
      const step = clamp(delta / (opts.cardWidth * 0.9), -0.6, 0.6);
      pos += step;
      layout(pos);
      if (wheelTimer) clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => setFocus(Math.round(pos), true), 130);
    };

    const onPointerDown = (e) => {
      if (items.length < 2) return;
      if (e.target.closest('.depth-carousel__arrow, .depth-carousel__dot, [data-open-project]')) return;
      stopTween();
      drag = {
        x: e.clientX,
        startPos: pos,
        lastX: e.clientX,
        lastT: performance.now(),
        v: 0,
        moved: false,
        id: e.pointerId
      };
    };

    const onPointerMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const stepPx = Math.max(opts.cardWidth * 0.55 * scale, 40);
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) {
        drag.moved = true;
        try {
          rootEl.setPointerCapture(drag.id);
        } catch (_) {}
      }
      if (!drag.moved) return;
      const now = performance.now();
      const dt = Math.max(now - drag.lastT, 1);
      drag.v = (e.clientX - drag.lastX) / dt;
      drag.lastX = e.clientX;
      drag.lastT = now;
      pos = drag.startPos - dx / stepPx;
      layout(pos);
    };

    const onPointerEnd = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      // Delay clearing `moved` slightly so trailing click event knows a drag occurred
      if (d.moved) {
        window.setTimeout(() => {
          drag = null;
        }, 0);
        const stepPx = Math.max(opts.cardWidth * 0.55 * scale, 40);
        const projected = pos - (d.v * 180) / stepPx;
        setFocus(Math.round(projected), true);
      } else {
        drag = null;
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateBy(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateBy(1);
      }
    };

    prevBtn.addEventListener('click', () => navigateBy(-1));
    nextBtn.addEventListener('click', () => navigateBy(1));
    rootEl.addEventListener('wheel', onWheel, { passive: false });
    rootEl.addEventListener('pointerdown', onPointerDown);
    rootEl.addEventListener('pointermove', onPointerMove);
    rootEl.addEventListener('pointerup', onPointerEnd);
    rootEl.addEventListener('pointercancel', onPointerEnd);
    rootEl.addEventListener('keydown', onKeyDown);

    rootEl.addEventListener('mouseenter', () => { hovered = true; });
    rootEl.addEventListener('mouseleave', () => { hovered = false; });
    rootEl.addEventListener('focusin', () => { focused = true; });
    rootEl.addEventListener('focusout', () => { focused = false; });

    const resizeObserver = new ResizeObserver(updateScale);
    resizeObserver.observe(rootEl);

    const visObserver = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
    });
    visObserver.observe(rootEl);

    buildSlides();
    updateScale();
    startAutoplay();

    return {
      setItems(nextItems) {
        items = Array.isArray(nextItems) ? nextItems : [];
        buildSlides();
        updateScale();
        startAutoplay();
      },
      goTo: setFocus,
      setReduced(reduced) {
        if (reduced) {
          if (autoTimer) clearInterval(autoTimer);
          autoTimer = 0;
        } else {
          startAutoplay();
        }
      },
      destroy() {
        stopTween();
        if (wheelTimer) clearTimeout(wheelTimer);
        if (autoTimer) clearInterval(autoTimer);
        resizeObserver.disconnect();
        visObserver.disconnect();
        rootEl.removeEventListener('wheel', onWheel);
        rootEl.removeEventListener('pointerdown', onPointerDown);
        rootEl.removeEventListener('pointermove', onPointerMove);
        rootEl.removeEventListener('pointerup', onPointerEnd);
        rootEl.removeEventListener('pointercancel', onPointerEnd);
        rootEl.removeEventListener('keydown', onKeyDown);
      }
    };
  };
})(window.Portfolio = window.Portfolio || {});
