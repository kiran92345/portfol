/* ==========================================================================
   js/effects.js — Motion, Canvas Constellation, Spotlight, Tilt, Command Palette
   ========================================================================== */

(function (app) {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.reducedEffects === 'true';

  const isFineHover = () =>
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const isLowPowerDevice = () => {
    const cores = navigator.hardwareConcurrency || 4;
    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    return cores <= 2 || saveData;
  };

  /**
   * 1. Preloader: draws initials monogram, lifts curtain in ~1.2s.
   * Skippable and bypassed for reduced-motion or repeat visits in session.
   * @param {boolean} enabled
   */
  function initPreloader(enabled) {
    const el = document.getElementById('preloader');
    if (!el) return;

    const SEEN_KEY = 'nn_preloader_seen';
    const skip = () => {
      el.classList.add('is-done');
      el.setAttribute('aria-hidden', 'true');
      try {
        sessionStorage.setItem(SEEN_KEY, '1');
      } catch (_) {
        /* ignore storage restrictions */
      }
      window.setTimeout(() => {
        el.hidden = true;
      }, 650);
    };

    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SEEN_KEY) === '1';
    } catch (_) {
      alreadySeen = false;
    }

    if (!enabled || prefersReducedMotion() || alreadySeen) {
      el.hidden = true;
      el.setAttribute('aria-hidden', 'true');
      return;
    }

    const skipBtn = el.querySelector('#preloader-skip');
    if (skipBtn) {
      skipBtn.addEventListener('click', skip, { once: true });
    }
    const timer = window.setTimeout(skip, 1200);
    el.addEventListener('click', (e) => {
      if (e.target === el) {
        window.clearTimeout(timer);
        skip();
      }
    });
  }

  /**
   * 2. Headline split-word markup & rotating scramble subtitle.
   * @param {string} fullName
   * @param {string[]} titles
   * @param {string} fallbackTitle
   */
  function initHeadlineFX(fullName, titles, fallbackTitle) {
    const nameEl = document.getElementById('hero-name');
    if (nameEl) {
      nameEl.textContent = fullName || 'AMILINENI YASWANTH';
    }

    const subtitle = document.getElementById('hero-rotating-title');
    if (subtitle && !subtitle.classList.contains('scrambled-text')) {
      subtitle.setAttribute('aria-label', fallbackTitle || 'VIDEO CUM PHOTO/BROCHURE EDITOR');
      subtitle.textContent = fallbackTitle || 'VIDEO CUM PHOTO/BROCHURE EDITOR';
    }
  }

  /**
   * 4. Pointer Spotlight, 3D Tilt & Magnetic Buttons (desktop fine pointer only).
   */
  function initPointerCardEffects() {
    // Ripple on click works everywhere
    document.querySelectorAll('.btn').forEach((btn) => {
      if (btn.dataset.rippleBound) return;
      btn.dataset.rippleBound = '1';
      btn.addEventListener('click', (e) => {
        if (prefersReducedMotion()) return;
        const rect = btn.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const ripple = document.createElement('span');
        ripple.className = 'btn__ripple';
        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${(e.clientX || rect.left + rect.width / 2) - rect.left - size / 2}px`;
        ripple.style.top = `${(e.clientY || rect.top + rect.height / 2) - rect.top - size / 2}px`;
        btn.appendChild(ripple);
        window.setTimeout(() => ripple.remove(), 600);
      });
    });

    if (!isFineHover()) return;

    // Spotlight + 3D Tilt throttled with rAF
    document.querySelectorAll('.spotlight-card, .tilt-card').forEach((card) => {
      if (card.dataset.fxBound) return;
      card.dataset.fxBound = '1';

      if (card.classList.contains('tilt-card') && !card.querySelector('.tilt-card__glare')) {
        const glare = document.createElement('span');
        glare.className = 'tilt-card__glare';
        glare.setAttribute('aria-hidden', 'true');
        card.appendChild(glare);
      }

      let rafPending = false;
      let lastEvt = null;

      const update = () => {
        rafPending = false;
        if (!lastEvt || prefersReducedMotion()) return;
        const rect = card.getBoundingClientRect();
        const x = lastEvt.clientX - rect.left;
        const y = lastEvt.clientY - rect.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);

        if (card.classList.contains('tilt-card')) {
          const px = x / rect.width - 0.5;
          const py = y / rect.height - 0.5;
          const rx = (-py * 6).toFixed(2);
          const ry = (px * 6).toFixed(2);
          card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;
          card.style.setProperty('--gx', `${(x / rect.width) * 100}%`);
          card.style.setProperty('--gy', `${(y / rect.height) * 100}%`);
        }
      };

      card.addEventListener('pointermove', (e) => {
        if (prefersReducedMotion()) return;
        lastEvt = e;
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(update);
        }
      });

      card.addEventListener('pointerleave', () => {
        lastEvt = null;
        if (card.classList.contains('tilt-card')) {
          card.style.transform = '';
        }
      });
    });

    // Magnetic primary buttons (max 8px drift)
    document.querySelectorAll('.magnetic-btn').forEach((btn) => {
      if (btn.dataset.magBound) return;
      btn.dataset.magBound = '1';
      let rafPending = false;
      let targetX = 0;
      let targetY = 0;
      let cachedRect = null;

      btn.addEventListener('pointerenter', () => {
        cachedRect = btn.getBoundingClientRect();
      });

      btn.addEventListener('pointermove', (e) => {
        if (prefersReducedMotion()) return;
        const rect = cachedRect || btn.getBoundingClientRect();
        cachedRect = rect;
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;
        targetX = Math.max(-8, Math.min(8, relX * 16));
        targetY = Math.max(-8, Math.min(8, relY * 16));
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(() => {
            rafPending = false;
            btn.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;
          });
        }
      });

      btn.addEventListener('pointerleave', () => {
        cachedRect = null;
        btn.style.transform = '';
      });
    });
  }

  /**
   * 5. Custom Cursor (dot + trailing ring, desktop fine-pointer only).
   * Restorable via toggle; native cursor stays intact on text inputs.
   * @param {boolean} initialEnabled
   */
  function initCustomCursor(initialEnabled) {
    const cursorEl = document.getElementById('custom-cursor');
    if (!cursorEl || !isFineHover()) return { setEnabled: () => {} };

    const dot = cursorEl.querySelector('.custom-cursor__dot');
    const ring = cursorEl.querySelector('.custom-cursor__ring');
    let enabled = initialEnabled && !prefersReducedMotion();

    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let rafId = null;

    const loop = () => {
      if (!enabled || prefersReducedMotion()) {
        rafId = null;
        cursorEl.classList.remove('is-active');
        return;
      }
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      rafId = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      if (!enabled || prefersReducedMotion()) return;
      mx = e.clientX;
      my = e.clientY;
      cursorEl.classList.add('is-active');

      const target = e.target;
      const isText =
        target &&
        (target.matches('input[type="text"], input[type="email"], input[type="url"], textarea') ||
          target.isContentEditable);
      cursorEl.classList.toggle('is-text-input', Boolean(isText));

      const isInteractive =
        target && Boolean(target.closest('a, button, summary, select, [role="button"], .compare-handle'));
      cursorEl.classList.toggle('is-hovering', isInteractive);

      if (!rafId) rafId = requestAnimationFrame(loop);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', () => cursorEl.classList.remove('is-active'));

    return {
      setEnabled(next) {
        enabled = Boolean(next) && isFineHover() && !prefersReducedMotion();
        document.documentElement.dataset.customCursor = String(enabled);
        if (!enabled) {
          cursorEl.classList.remove('is-active');
        }
      },
      isEnabled: () => enabled
    };
  }

  /**
   * 6. Scroll Choreography: Reveal observer, counters, skill meters,
   * sticky header shrink, progress bar, process line draw, and active nav.
   */
  function initScrollChoreography() {
    // Reveal elements + stat counters + skill groups
    const revealEls = document.querySelectorAll('[data-reveal], .skill-group');
    const animateCounter = (el) => {
      if (el.dataset.counted) return;
      el.dataset.counted = '1';
      const target = Number(el.dataset.countTo || 0);
      const suffix = el.dataset.countSuffix || '';
      if (prefersReducedMotion()) {
        el.textContent = `${target}${suffix}`;
        return;
      }
      const duration = 1100;
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const revealObs = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el.hasAttribute('data-reveal')) el.classList.add('is-revealed');
          if (el.classList.contains('skill-group')) el.classList.add('is-visible');
          el.querySelectorAll('[data-count-to]').forEach(animateCounter);
          observer.unobserve(el);
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    revealEls.forEach((el) => revealObs.observe(el));
    document.querySelectorAll('#hero-stats [data-count-to]').forEach(animateCounter);

    // Active section nav highlighting
    const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
    const sections = navLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          navLinks.forEach((a) => {
            if (a.getAttribute('href') === id) {
              a.setAttribute('aria-current', 'page');
            } else {
              a.removeAttribute('aria-current');
            }
          });
          if (typeof app.onActiveSectionChange === 'function') {
            app.onActiveSectionChange(id);
          }
        });
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );
    sections.forEach((s) => navObs.observe(s));

    // Scroll progress bar, sticky nav shrink, and process timeline rail
    const header = document.getElementById('site-header');
    const progressBar = document.getElementById('scroll-progress-bar');
    const timeline = document.getElementById('process-timeline');
    const timelineFill = document.getElementById('timeline-progress');

    let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    let timelineInView = false;
    const updateScrollExtent = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };
    const docResizeObs = new ResizeObserver(updateScrollExtent);
    docResizeObs.observe(document.documentElement);
    window.addEventListener('resize', updateScrollExtent, { passive: true });

    if (timeline && timelineFill) {
      const timelineObs = new IntersectionObserver(
        (entries) => {
          timelineInView = entries.some((entry) => entry.isIntersecting);
        },
        { rootMargin: '180px 0px' }
      );
      timelineObs.observe(timeline);
    }

    let scrollRaf = false;
    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = true;
      requestAnimationFrame(() => {
        scrollRaf = false;
        const y = window.scrollY || window.pageYOffset;
        if (header) header.classList.toggle('is-scrolled', y > 40);

        if (progressBar) {
          progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, y / maxScroll))})`;
        }

        if (timelineInView && timeline && timelineFill) {
          const rect = timeline.getBoundingClientRect();
          const vh = window.innerHeight;
          const pct = Math.min(1, Math.max(0, (vh * 0.72 - rect.top) / Math.max(1, rect.height)));
          timelineFill.style.transform = `scaleY(${pct})`;
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /**
   * 7. Before / After Draggable & Keyboard-Accessible Comparison Slider.
   */
  function initBeforeAfterSlider() {
    const stage = document.getElementById('compare-stage');
    const handle = document.getElementById('compare-handle');
    if (!stage || !handle) return;

    let value = 52;
    const setPercent = (next) => {
      value = Math.max(4, Math.min(96, Math.round(next)));
      stage.style.setProperty('--pos', `${value}%`);
      handle.setAttribute('aria-valuenow', String(value));
    };

    const updateFromClientX = (clientX) => {
      const rect = stage.getBoundingClientRect();
      const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
      setPercent(pct);
    };

    let dragging = false;
    handle.addEventListener('pointerdown', (e) => {
      dragging = true;
      handle.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    stage.addEventListener('pointerdown', (e) => {
      if (e.target !== handle && !handle.contains(e.target)) {
        updateFromClientX(e.clientX);
      }
    });

    handle.addEventListener('pointermove', (e) => {
      if (dragging) updateFromClientX(e.clientX);
    });

    handle.addEventListener('pointerup', () => {
      dragging = false;
    });

    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 3;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPercent(value - step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPercent(value + step);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setPercent(4);
      } else if (e.key === 'End') {
        e.preventDefault();
        setPercent(96);
      }
    });

    setPercent(52);
  }

  /**
   * 8. Command Palette (Ctrl/Cmd + K) Dialog.
   * @param {Object} handlers
   */
  function initCommandPalette(handlers) {
    const dialog = document.getElementById('command-palette');
    const input = document.getElementById('cmd-input');
    const list = document.getElementById('cmd-list');
    const openBtn = document.getElementById('cmd-trigger');
    if (!dialog || !input || !list) return;

    const actions = [
      { label: 'Jump to Home & Hero', group: 'Section', run: () => handlers.jump('#home') },
      { label: 'Jump to Services', group: 'Section', run: () => handlers.jump('#services') },
      { label: 'Jump to About Me & Skills', group: 'Section', run: () => handlers.jump('#about') },
      { label: 'Jump to Portfolio', group: 'Section', run: () => handlers.jump('#projects') },
      { label: 'Jump to Process', group: 'Section', run: () => handlers.jump('#process') },
      { label: 'Jump to Contact Me', group: 'Section', run: () => handlers.jump('#contact') },
      { label: 'Filter: All Projects', group: 'Filter', run: () => handlers.filter('all') },
      { label: 'Filter: Web Development & UI/UX', group: 'Filter', run: () => handlers.filter('web') },
      { label: 'Filter: Brochure Design', group: 'Filter', run: () => handlers.filter('brochure') },
      { label: 'Filter: Video Editing', group: 'Filter', run: () => handlers.filter('video') },
      { label: 'Filter: Photo Editing', group: 'Filter', run: () => handlers.filter('photo') },
      { label: 'Filter: Poster Design', group: 'Filter', run: () => handlers.filter('poster') },
      { label: 'Copy Contact Email', group: 'Action', run: () => handlers.copyEmail() },
      { label: 'Download Resume', group: 'Action', run: () => handlers.downloadResume() },
      { label: 'Toggle Reduce Effects', group: 'Prefs', run: () => handlers.toggleReducedEffects() },
      { label: 'Toggle Custom Cursor', group: 'Prefs', run: () => handlers.toggleCursor() },
      { label: 'Open Local Edit Mode (Ctrl+Shift+E)', group: 'CMS', run: () => handlers.openEditMode() }
    ];

    let activeIdx = 0;
    let filtered = actions;

    const render = (query = '') => {
      const q = query.trim().toLowerCase();
      filtered = q
        ? actions.filter(
            (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
          )
        : actions;
      activeIdx = 0;

      if (!filtered.length) {
        list.innerHTML = '<p class="text-muted" style="padding:1rem;">No matching commands.</p>';
        return;
      }

      list.innerHTML = filtered
        .map(
          (item, i) => `
          <button type="button" class="cmd-item" role="option" data-cmd-idx="${i}" aria-selected="${i === 0 ? 'true' : 'false'}">
            <span>${item.label}</span>
            <span class="cmd-item__group">${item.group}</span>
          </button>`
        )
        .join('');
    };

    const runAt = (idx) => {
      const item = filtered[idx];
      if (!item) return;
      dialog.close();
      item.run();
    };

    const open = () => {
      render('');
      input.value = '';
      dialog.showModal();
      input.focus();
    };

    if (openBtn) openBtn.addEventListener('click', open);

    input.addEventListener('input', () => render(input.value));

    input.addEventListener('keydown', (e) => {
      if (!filtered.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % filtered.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        runAt(activeIdx);
        return;
      } else {
        return;
      }
      list.querySelectorAll('.cmd-item').forEach((btn, i) => {
        btn.setAttribute('aria-selected', i === activeIdx ? 'true' : 'false');
        if (i === activeIdx) btn.scrollIntoView({ block: 'nearest' });
      });
    });

    list.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cmd-idx]');
      if (btn) runAt(Number(btn.dataset.cmdIdx));
    });

    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialog.open) dialog.close();
        else open();
      }
    });
  }

  app.effects = {
    initPreloader,
    initHeadlineFX,
    initPointerCardEffects,
    initCustomCursor,
    initScrollChoreography,
    initBeforeAfterSlider,
    initCommandPalette
  };
})(window.Portfolio = window.Portfolio || {});
