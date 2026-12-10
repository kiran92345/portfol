/* ==========================================================================
   js/rubber-segment.js — Vanilla JS Port of React Bits <RubberSegment />
   ==========================================================================
   Zero-dependency elastic segmented control with real-time spring physics,
   stretch-and-squash dilation, pointer drag/flick/rubber-overdrag, clip-path
   text reveal, and full keyboard support.
   ========================================================================== */

(function (app) {
  'use strict';

  const DILATE = 0.19;
  const HANDOFF = 0.15;
  const FLICK = 110;
  const MAX_VELOCITY = 2000;
  const DEADZONE = 4;
  const SLOP = 10;
  const RUBBER = 0.55;

  const SIZES = {
    sm: { height: 28, font: 12, pad: 10, min: 36 },
    md: { height: 36, font: 13, pad: 14, min: 44 },
    lg: { height: 44, font: 14, pad: 18, min: 48 }
  };

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const rubber = (over, dim) => (over * dim * RUBBER) / (dim + RUBBER * Math.abs(over));
  const easeOutQuint = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3.2);

  const project = (v, glide) => {
    const d = 1 - 0.1 * Math.pow(0.05, glide / 100);
    return ((v / 1000) * d) / (1 - d);
  };

  const velocityOf = (hist, now) => {
    const recent = hist.filter(([t]) => now - t <= 100);
    if (recent.length < 2) return 0;
    const [t0, x0] = recent[0];
    const [t1, x1] = recent[recent.length - 1];
    return t1 - t0 >= 8 ? ((x1 - x0) / (t1 - t0)) * 1000 : 0;
  };

  const nearestSlot = (slots, x) => {
    let best = 0;
    for (let i = 1; i < slots.length; i++) {
      if (Math.abs((slots[i].l + slots[i].r) / 2 - x) < Math.abs((slots[best].l + slots[best].r) / 2 - x)) {
        best = i;
      }
    }
    return best;
  };

  function createMotionValue(initial = 0) {
    let value = initial;
    let velocity = 0;
    let raf = 0;
    const listeners = new Set();

    const notify = () => listeners.forEach((fn) => fn(value));

    return {
      get: () => value,
      getVelocity: () => velocity,
      set(next) {
        value = next;
        notify();
      },
      jump(next) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        value = next;
        velocity = 0;
        notify();
      },
      stop() {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
      _setRaf(id) {
        raf = id;
      },
      _setVel(v) {
        velocity = v;
      }
    };
  }

  function animateValue(mv, target, opts = {}) {
    mv.stop();
    const startVal = mv.get();
    const startTime = performance.now();

    return new Promise((resolve) => {
      if (opts.type === 'tween') {
        const durMs = Math.max(16, (opts.duration || 0.19) * 1000);
        const tick = (now) => {
          const t = clamp((now - startTime) / durMs, 0, 1);
          const prev = mv.get();
          const next = startVal + (target - startVal) * easeOutQuint(t);
          mv._setVel((next - prev) * 60);
          mv.set(next);
          if (t < 1) {
            mv._setRaf(requestAnimationFrame(tick));
          } else {
            mv._setVel(0);
            mv._setRaf(0);
            resolve(true);
          }
        };
        mv._setRaf(requestAnimationFrame(tick));
        return;
      }

      const duration = Math.max(0.08, opts.duration || 0.3);
      const bounce = clamp(opts.bounce ?? 0, 0, 0.5);
      const zeta = 1 - bounce * 1.15;
      const omega = (2 * Math.PI) / (duration * 1.15);
      const stiffness = omega * omega;
      const damping = 2 * zeta * omega;

      let x = startVal;
      let v = clamp(opts.velocity ?? mv.getVelocity(), -MAX_VELOCITY, MAX_VELOCITY);
      let last = startTime;

      const step = (now) => {
        const dt = clamp((now - last) / 1000, 0.001, 0.032);
        last = now;
        const subSteps = 2;
        const h = dt / subSteps;
        for (let i = 0; i < subSteps; i++) {
          const force = (target - x) * stiffness - v * damping;
          v += force * h;
          x += v * h;
        }
        mv._setVel(v);
        mv.set(x);

        if (Math.abs(target - x) < 0.15 && Math.abs(v) < 2.5) {
          mv._setVel(0);
          mv.set(target);
          mv._setRaf(0);
          resolve(true);
        } else {
          mv._setRaf(requestAnimationFrame(step));
        }
      };

      mv._setRaf(requestAnimationFrame(step));
    });
  }

  /**
   * Mount a Vanilla JS <RubberSegment /> onto `trackEl`.
   * @param {HTMLElement} trackEl
   * @param {Object} [options]
   */
  app.mountRubberSegment = function mountRubberSegment(trackEl, options = {}) {
    if (!trackEl) return { setValue: () => {}, measure: () => {}, destroy: () => {} };

    const opts = {
      trackColor: '#161616',
      thumbColor: '#D95300',
      textColor: '#D4D4D4',
      activeTextColor: '#FFFFFF',
      size: 'md',
      radius: 10,
      inset: 3,
      equalSlots: false,
      stretch: 100,
      squash: 3,
      speed: 1,
      glide: 75,
      draggable: true,
      disabled: false,
      defaultValue: undefined,
      onChange: null,
      ...options
    };

    const itemEls = Array.from(trackEl.querySelectorAll('.rubber-segment__item'));
    if (!itemEls.length) return { setValue: () => {}, measure: () => {}, destroy: () => {} };

    const list = itemEls.map((el, idx) => ({
      el,
      value: el.dataset.rsValue || el.getAttribute('href') || String(idx),
      label: el.textContent.trim()
    }));

    const isReduced = () => document.documentElement.dataset.reducedEffects === 'true';

    const preset = SIZES[opts.size] || SIZES.md;
    const thumbRadius = Math.max(0, opts.radius - opts.inset);

    trackEl.classList.add('rubber-segment');
    trackEl.setAttribute('role', 'radiogroup');
    if (opts.equalSlots) trackEl.setAttribute('data-equal', '');
    else trackEl.removeAttribute('data-equal');
    if (opts.draggable && !opts.disabled) trackEl.setAttribute('data-draggable', '');
    if (opts.disabled) trackEl.setAttribute('aria-disabled', 'true');

    trackEl.style.setProperty('--rs-track', opts.trackColor);
    trackEl.style.setProperty('--rs-thumb', opts.thumbColor);
    trackEl.style.setProperty('--rs-ink', opts.textColor);
    trackEl.style.setProperty('--rs-ink-active', opts.activeTextColor);
    trackEl.style.setProperty('--rs-radius', `${opts.radius}px`);
    trackEl.style.setProperty('--rs-inset', `${opts.inset}px`);
    trackEl.style.setProperty('--rs-thumb-radius', `${thumbRadius}px`);
    trackEl.style.setProperty('--rs-h', `${preset.height}px`);
    trackEl.style.setProperty('--rs-font', `${preset.font}px`);
    trackEl.style.setProperty('--rs-pad', `${preset.pad}px`);
    trackEl.style.setProperty('--rs-min', `${preset.min}px`);

    let thumbEl = trackEl.querySelector('.rubber-segment__thumb');
    if (!thumbEl) {
      thumbEl = document.createElement('div');
      thumbEl.className = 'rubber-segment__thumb';
      thumbEl.setAttribute('aria-hidden', 'true');
      list.forEach((item) => {
        const copy = document.createElement('span');
        copy.className = 'rubber-segment__item rubber-segment__copy';
        copy.textContent = item.label;
        thumbEl.appendChild(copy);
      });
      trackEl.appendChild(thumbEl);
    }

    let currentIndex = Math.max(
      0,
      list.findIndex((item) => item.value === (opts.defaultValue ?? list[0].value))
    );
    let slots = [];
    let box = null;
    let handoffTimer = 0;
    let drag = null;
    let gen = 0;

    const edgeL = createMotionValue(0);
    const edgeR = createMotionValue(0);
    let innerW = 0;

    const syncClipPath = () => {
      const rightInset = Math.max(0, innerW - edgeR.get());
      const leftInset = Math.max(0, edgeL.get());
      thumbEl.style.clipPath = `inset(0 ${rightInset.toFixed(2)}px 0 ${leftInset.toFixed(2)}px round ${thumbRadius}px)`;
    };

    const unsubL = edgeL.subscribe(syncClipPath);
    const unsubR = edgeR.subscribe(syncClipPath);

    const t = (seconds) => seconds / Math.max(0.1, opts.speed);

    const syncItemAttrs = (activeIdx) => {
      list.forEach((item, i) => {
        const active = i === activeIdx;
        item.el.setAttribute('role', 'radio');
        item.el.setAttribute('aria-checked', String(active));
        item.el.tabIndex = active ? 0 : -1;
        if (active) item.el.setAttribute('aria-current', 'page');
        else item.el.removeAttribute('aria-current');
      });
    };

    const jumpTo = (i) => {
      const s = slots[i];
      if (!s) return;
      clearTimeout(handoffTimer);
      gen += 1;
      edgeL.jump(s.l);
      edgeR.jump(s.r);
    };

    const measure = () => {
      const rect = trackEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      box = rect;
      slots = list.map((item) => {
        const r = item.el.getBoundingClientRect();
        return { l: r.left - rect.left - opts.inset, r: r.right - rect.left - opts.inset };
      });
      innerW = Math.max(0, rect.width - opts.inset * 2);
      jumpTo(currentIndex);
    };

    const land = (to, v, flick, withSquash) => {
      const b = slots[to];
      if (!b) return;
      const g = ++gen;
      const dir = Math.sign((b.l + b.r) / 2 - (edgeL.get() + edgeR.get()) / 2) || 1;
      const [lead, leadTo, trail, trailTo] = dir > 0 ? [edgeR, b.r, edgeL, b.l] : [edgeL, b.l, edgeR, b.r];
      const velFor = (mv) => clamp(v === null ? mv.getVelocity() : v, -MAX_VELOCITY, MAX_VELOCITY);

      animateValue(lead, leadTo, {
        type: 'spring',
        duration: t(flick ? 0.4 : 0.3),
        bounce: flick ? 0.2 : 0,
        velocity: velFor(lead)
      });

      const trailVel = velFor(trail);
      if (!withSquash || opts.squash <= 0) {
        animateValue(trail, trailTo, {
          type: 'spring',
          duration: t(0.3),
          bounce: 0,
          velocity: trailVel
        });
        return;
      }

      animateValue(trail, trailTo + dir * opts.squash, {
        type: 'spring',
        duration: t(0.3),
        bounce: 0,
        velocity: trailVel
      }).then(() => {
        if (gen === g) {
          animateValue(trail, trailTo, {
            type: 'spring',
            duration: t(0.16),
            bounce: 0
          });
        }
      });
    };

    const travel = (from, to) => {
      const a = slots[from];
      const b = slots[to];
      if (!a || !b) return;
      clearTimeout(handoffTimer);
      gen += 1;
      if (isReduced()) {
        edgeL.jump(b.l);
        edgeR.jump(b.r);
        return;
      }
      const u = opts.stretch / 100;
      const tween = { type: 'tween', duration: t(DILATE) };
      animateValue(edgeL, b.l + (Math.min(a.l, b.l) - b.l) * u, tween);
      animateValue(edgeR, b.r + (Math.max(a.r, b.r) - b.r) * u, tween);
      handoffTimer = window.setTimeout(() => land(to, null, false, true), t(HANDOFF) * 1000);
    };

    const commit = (i, emit = true) => {
      const prev = currentIndex;
      currentIndex = i;
      syncItemAttrs(i);
      if (emit && i !== prev && typeof opts.onChange === 'function') {
        opts.onChange(list[i].value, i, list[i].el);
      }
      return prev;
    };

    const localX = (e) => e.clientX - (box ? box.left : 0) - opts.inset;

    const onPointerDown = (e, i) => {
      if (opts.disabled || drag || e.button !== 0) return;
      box = trackEl.getBoundingClientRect();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (_) {}
      const x = localX(e);
      const onThumb = opts.draggable && x >= edgeL.get() && x <= edgeR.get();
      drag = {
        id: e.pointerId,
        x0: x,
        slot: i,
        onThumb,
        live: false,
        offset: 0,
        w: 0,
        hist: [[e.timeStamp, x]]
      };
      if (onThumb) {
        clearTimeout(handoffTimer);
        gen += 1;
        edgeL.stop();
        edgeR.stop();
      } else if (!isReduced()) {
        e.currentTarget.dataset.pressed = '';
      }
    };

    const onPointerMove = (e) => {
      if (!drag || e.pointerId !== drag.id || !drag.onThumb) return;
      const x = localX(e);
      drag.hist.push([e.timeStamp, x]);
      if (drag.hist.length > 8) drag.hist.shift();
      if (!drag.live) {
        if (Math.abs(x - drag.x0) < DEADZONE) return;
        drag.live = true;
        drag.offset = x - edgeL.get();
        drag.w = edgeR.get() - edgeL.get();
        trackEl.dataset.held = '';
      }
      const l = x - drag.offset;
      const maxL = innerW - drag.w;
      if (isReduced()) {
        const c = clamp(l, 0, maxL);
        edgeL.set(c);
        edgeR.set(c + drag.w);
      } else if (l < 0) {
        edgeL.set(0);
        edgeR.set(drag.w - rubber(-l, drag.w));
      } else if (l > maxL) {
        edgeR.set(innerW);
        edgeL.set(maxL + rubber(l - maxL, drag.w));
      } else {
        edgeL.set(l);
        edgeR.set(l + drag.w);
      }
    };

    const release = () => {
      const d = drag;
      drag = null;
      delete trackEl.dataset.held;
      if (d && list[d.slot]) delete list[d.slot].el.dataset.pressed;
      return d;
    };

    const onPointerUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = release();
      const x = localX(e);
      if (!d.live) {
        if (Math.abs(x - d.x0) <= SLOP && d.slot !== currentIndex) {
          const from = commit(d.slot, true);
          travel(from, d.slot);
        }
        return;
      }
      const v = velocityOf(d.hist, e.timeStamp);
      const flick = Math.abs(v) > FLICK;
      let to = nearestSlot(slots, (edgeL.get() + edgeR.get()) / 2 + project(v, opts.glide));
      if (flick && to === currentIndex) to = clamp(to + Math.sign(v), 0, list.length - 1);
      commit(to, true);
      if (isReduced()) jumpTo(to);
      else land(to, v, flick, flick);
    };

    const onPointerCancel = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = release();
      if (!d || !d.live) return;
      if (isReduced()) jumpTo(currentIndex);
      else land(currentIndex, null, false, false);
    };

    const onKeyDown = (e) => {
      if (opts.disabled) return;
      const last = list.length - 1;
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = Math.min(last, currentIndex + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = Math.max(0, currentIndex - 1);
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = last;
      if (next === null) return;
      e.preventDefault();
      if (next === currentIndex) return;
      const from = commit(next, true);
      travel(from, next);
      list[next].el.focus();
    };

    const onItemClick = (e, i) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (e.detail === 0) {
        if (i !== currentIndex) {
          const from = commit(i, true);
          travel(from, i);
        } else if (typeof opts.onChange === 'function') {
          opts.onChange(list[i].value, i, list[i].el);
        }
      }
    };

    list.forEach((item, i) => {
      item.el.addEventListener('pointerdown', (e) => onPointerDown(e, i));
      item.el.addEventListener('keydown', onKeyDown);
      item.el.addEventListener('click', (e) => onItemClick(e, i));
      item.el.addEventListener('dragstart', (e) => e.preventDefault());
    });

    trackEl.addEventListener('pointermove', onPointerMove);
    trackEl.addEventListener('pointerup', onPointerUp);
    trackEl.addEventListener('pointercancel', onPointerCancel);
    trackEl.addEventListener('lostpointercapture', onPointerCancel);

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(trackEl);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure);
    }

    syncItemAttrs(currentIndex);
    measure();

    return {
      setValue(val, { animate = true } = {}) {
        if (drag) return;
        const nextIdx = list.findIndex((item) => item.value === val);
        if (nextIdx === -1 || nextIdx === currentIndex) return;
        const from = commit(nextIdx, false);
        if (animate && !isReduced()) travel(from, nextIdx);
        else jumpTo(nextIdx);
      },
      measure,
      destroy() {
        clearTimeout(handoffTimer);
        unsubL();
        unsubR();
        edgeL.stop();
        edgeR.stop();
        resizeObserver.disconnect();
        trackEl.removeEventListener('pointermove', onPointerMove);
        trackEl.removeEventListener('pointerup', onPointerUp);
        trackEl.removeEventListener('pointercancel', onPointerCancel);
        trackEl.removeEventListener('lostpointercapture', onPointerCancel);
      }
    };
  };
})(window.Portfolio = window.Portfolio || {});
