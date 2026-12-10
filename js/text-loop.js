/* ==========================================================================
   js/text-loop.js — Vanilla JS Port of React Bits <TextLoop />
   ==========================================================================
   Zero-dependency SVG <textPath> ribbon ticker adapted from React Bits for
   ES2020+ IIFE architecture. Supports shape ("line", "wave", "circle",
   "infinity", "arch"), ribbon, cross, edgeFade, draggable fling, scrollBoost,
   and continuous rAF rolling.
   ========================================================================== */

(function (app) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VIEW_W = 1200;
  const EDGE_PAD = 6;
  const FADE_STEPS = 8;
  const MAX_FLING = 2600;
  const MAX_BOOST = 1600;

  let instanceCounter = 0;

  const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const wrap = (v, length) => ((v % length) + length) % length;

  const circleRadius = (curviness, ribbonWidth, cy) =>
    Math.min(90 + Math.max(0, curviness) * 0.95, Math.max(20, cy - Math.max(0, ribbonWidth) / 2 - EDGE_PAD));

  const buildPath = (shape, curviness, ribbonWidth, cy, mirrored = false) => {
    const cx = VIEW_W / 2;
    const c = Math.max(0, curviness);
    const room = Math.max(20, cy - Math.max(0, ribbonWidth) / 2 - EDGE_PAD);
    const flip = mirrored ? -1 : 1;

    switch (shape) {
      case 'circle': {
        const r = circleRadius(curviness, ribbonWidth, cy);
        if (mirrored) {
          const rx = r * 1.22;
          const ry = r * 0.42;
          return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} Z`;
        }
        return `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} Z`;
      }
      case 'infinity': {
        const r = 150 + c * 1.4;
        const h = Math.min(60 + c * 0.95, room);
        return [
          `M ${cx} ${cy}`,
          `C ${cx + r * 0.55} ${cy - h} ${cx + r} ${cy - h} ${cx + r} ${cy}`,
          `C ${cx + r} ${cy + h} ${cx + r * 0.55} ${cy + h} ${cx} ${cy}`,
          `C ${cx - r * 0.55} ${cy - h} ${cx - r} ${cy - h} ${cx - r} ${cy}`,
          `C ${cx - r} ${cy + h} ${cx - r * 0.55} ${cy + h} ${cx} ${cy}`,
          'Z'
        ].join(' ');
      }
      case 'arch': {
        const rise = Math.min(120 + c * 1.1, room * 2) * flip;
        return `M 120 ${cy + rise / 2} Q ${cx} ${cy - rise * 1.5} ${VIEW_W - 120} ${cy + rise / 2}`;
      }
      case 'line':
        return `M -320 ${cy} L ${VIEW_W + 320} ${cy}`;
      case 'wave':
      default: {
        const a = Math.min(c * 2.2, room * 2) * flip;
        return `M -320 ${cy} Q -160 ${cy - a} 0 ${cy} T 320 ${cy} T 640 ${cy} T 960 ${cy} T 1280 ${cy} T ${VIEW_W + 320} ${cy}`;
      }
    }
  };

  const buildFade = (edgeFade) => {
    const width = Math.min(1, Math.max(0, edgeFade)) * 0.3;
    if (width <= 0) return [];
    const stops = [];
    for (let i = 0; i <= FADE_STEPS; i++) {
      const t = i / FADE_STEPS;
      stops.push({ offset: t * width, opacity: smootherstep(t) });
    }
    for (let i = FADE_STEPS; i >= 0; i--) {
      const t = i / FADE_STEPS;
      stops.push({ offset: 1 - t * width, opacity: smootherstep(t) });
    }
    return stops;
  };

  const parseHex = (value) => {
    const match = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(value || '').trim());
    if (!match) return null;
    const hex = match[1].length === 3 ? match[1].replace(/./g, (ch) => ch + ch) : match[1];
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  };

  const tint = (color, amount) => {
    const rgb = parseHex(color);
    if (!rgb) return color;
    return `#${rgb
      .map((v) =>
        Math.round(v + (255 - v) * amount)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')}`;
  };

  const inkOn = (color) => {
    const rgb = parseHex(color);
    if (!rgb) return '#ffffff';
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#120f17' : '#ffffff';
  };

  const svgEl = (tag, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    });
    return el;
  };

  /**
   * Mount a Vanilla JS <TextLoop /> inside `rootEl`.
   * @param {HTMLElement} rootEl
   * @param {Object} [options]
   * @returns {{ setPaused: (paused: boolean) => void, destroy: () => void }}
   */
  app.mountTextLoop = function mountTextLoop(rootEl, options = {}) {
    if (!rootEl) return { setPaused: () => {}, destroy: () => {} };

    const opts = {
      text: 'Web Development ✦ Website UI/UX Design',
      shape: 'line',
      path: undefined,
      speed: 90,
      direction: 'forward',
      separator: '✦',
      curviness: 90,
      tilt: 0,
      fontSize: 24,
      fontWeight: 800,
      letterSpacing: 2,
      uppercase: true,
      color: undefined,
      ribbon: true,
      ribbonColor: '#D95300',
      ribbonWidth: 64,
      edgeFade: 0,
      pauseOnHover: false,
      cross: false,
      crossColor: undefined,
      crossAngle: 16,
      draggable: false,
      scrollBoost: 0,
      outline: false,
      outlineWidth: 1.5,
      ...options
    };

    const compactLine = !opts.path && opts.shape === 'line' && !opts.cross && !opts.tilt;
    const viewH = compactLine ? Math.max(84, Math.round(opts.ribbonWidth + 24)) : 520;
    const cx = VIEW_W / 2;
    const cy = viewH / 2;

    const uid = `text-loop-${++instanceCounter}`;
    const pathId = `${uid}-path`;
    const crossId = `${uid}-cross`;
    const fadeId = `${uid}-fade`;
    const maskId = `${uid}-mask`;
    const shadowId = `${uid}-shadow`;
    const underId = `${uid}-under`;

    const d = opts.path || buildPath(opts.shape, opts.curviness, opts.ribbonWidth, cy);
    const crossD = opts.cross
      ? opts.path ||
        buildPath(
          opts.shape,
          opts.curviness,
          opts.ribbonWidth,
          cy,
          opts.shape === 'wave' || opts.shape === 'arch' || opts.shape === 'circle'
        )
      : '';
    const fadeStops = buildFade(opts.edgeFade);
    const fill = opts.color || (opts.ribbon ? '#ffffff' : 'currentColor');

    const half = opts.cross ? opts.crossAngle / 2 : 0;
    const mainAngle = opts.tilt + half;
    const crossAngleDeg = opts.tilt - half;
    const mainTransform = mainAngle ? `rotate(${mainAngle} ${cx} ${cy})` : undefined;
    const crossTransform = crossAngleDeg ? `rotate(${crossAngleDeg} ${cx} ${cy})` : undefined;
    const crossTape = opts.crossColor || tint(opts.ribbonColor, 0.62);
    const crossFill = opts.ribbon ? inkOn(crossTape) : opts.crossColor || 'currentColor';
    const crossDim = !opts.ribbon && !opts.crossColor ? 0.45 : 1;

    const baseText = opts.uppercase ? String(opts.text).toUpperCase() : String(opts.text);
    const gap = opts.separator ? `\u00A0${opts.separator}\u00A0` : '\u00A0\u00A0\u00A0';
    const unit = `${baseText}${gap}`;
    const textStyle = `font-size:${opts.fontSize}px;font-weight:${opts.fontWeight};letter-spacing:${opts.letterSpacing}px;`;

    const paintAttrs = (ink, opacity) =>
      opts.outline
        ? {
            fill: 'none',
            stroke: ink,
            'stroke-opacity': opacity,
            'stroke-width': opts.outlineWidth,
            'stroke-linejoin': 'round'
          }
        : { fill: ink, 'fill-opacity': opacity };

    rootEl.classList.add('text-loop');
    if (opts.draggable) rootEl.classList.add('text-loop--draggable');
    rootEl.innerHTML = '';

    const svg = svgEl('svg', {
      class: 'text-loop-svg',
      viewBox: `0 0 ${VIEW_W} ${viewH}`,
      preserveAspectRatio: compactLine ? 'xMidYMid slice' : 'xMidYMid meet',
      role: 'img',
      'aria-label': opts.text
    });

    const defs = svgEl('defs');
    if (fadeStops.length) {
      const grad = svgEl('linearGradient', { id: fadeId, x1: 0, y1: 0, x2: 1, y2: 0 });
      fadeStops.forEach((s) =>
        grad.appendChild(svgEl('stop', { offset: s.offset, 'stop-color': '#ffffff', 'stop-opacity': s.opacity }))
      );
      defs.appendChild(grad);

      const mask = svgEl('mask', { id: maskId, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: VIEW_W, height: viewH });
      mask.appendChild(svgEl('rect', { width: VIEW_W, height: viewH, fill: `url(#${fadeId})` }));
      defs.appendChild(mask);
    }

    if (opts.cross && opts.ribbon) {
      const filter = svgEl('filter', {
        id: shadowId,
        filterUnits: 'userSpaceOnUse',
        x: -VIEW_W,
        y: -viewH,
        width: VIEW_W * 3,
        height: viewH * 3
      });
      filter.appendChild(svgEl('feGaussianBlur', { stdDeviation: Math.max(4, opts.ribbonWidth * 0.11) }));
      defs.appendChild(filter);

      const underMask = svgEl('mask', {
        id: underId,
        maskUnits: 'userSpaceOnUse',
        x: -VIEW_W,
        y: -viewH,
        width: VIEW_W * 3,
        height: viewH * 3
      });
      const underG = svgEl('g', { transform: crossTransform });
      underG.appendChild(
        svgEl('path', {
          d: crossD,
          fill: 'none',
          stroke: '#ffffff',
          'stroke-width': opts.ribbonWidth,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        })
      );
      underMask.appendChild(underG);
      defs.appendChild(underMask);
    }

    svg.appendChild(defs);

    const measureEl = svgEl('text', { class: 'text-loop-measure', style: textStyle, 'aria-hidden': 'true' });
    measureEl.textContent = unit;
    svg.appendChild(measureEl);

    const maskedGroup = svgEl('g', { mask: fadeStops.length ? `url(#${maskId})` : undefined });

    let crossPathEl = null;
    let crossHeadEl = null;
    let crossTailEl = null;
    let crossHeadText = null;
    let crossTailText = null;

    if (opts.cross) {
      const crossG = svgEl('g', { transform: crossTransform });
      crossPathEl = svgEl('path', {
        id: crossId,
        d: crossD,
        fill: 'none',
        stroke: opts.ribbon ? crossTape : 'none',
        'stroke-width': opts.ribbon ? opts.ribbonWidth : 0,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      });
      crossG.appendChild(crossPathEl);

      const cp = paintAttrs(crossFill, crossDim);
      crossHeadText = svgEl('text', {
        class: 'text-loop-text',
        style: textStyle,
        ...cp,
        'dominant-baseline': 'central',
        'aria-hidden': 'true',
        lengthAdjust: 'spacing'
      });
      crossHeadEl = svgEl('textPath', { href: `#${crossId}`, startOffset: 0 });
      crossHeadText.appendChild(crossHeadEl);

      crossTailText = svgEl('text', {
        class: 'text-loop-text',
        style: textStyle,
        ...cp,
        'dominant-baseline': 'central',
        'aria-hidden': 'true',
        lengthAdjust: 'spacing'
      });
      crossTailEl = svgEl('textPath', { href: `#${crossId}`, startOffset: 0 });
      crossTailText.appendChild(crossTailEl);

      crossG.appendChild(crossHeadText);
      crossG.appendChild(crossTailText);
      maskedGroup.appendChild(crossG);
    }

    if (opts.cross && opts.ribbon) {
      const shadowWrap = svgEl('g', { mask: `url(#${underId})` });
      const shadowFilterG = svgEl('g', {
        filter: `url(#${shadowId})`,
        transform: `translate(0 ${Math.max(4, opts.ribbonWidth * 0.08)})`
      });
      const shadowMainG = svgEl('g', { transform: mainTransform });
      shadowMainG.appendChild(
        svgEl('path', {
          d,
          fill: 'none',
          stroke: '#000000',
          'stroke-opacity': 0.42,
          'stroke-width': opts.ribbonWidth,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        })
      );
      shadowFilterG.appendChild(shadowMainG);
      shadowWrap.appendChild(shadowFilterG);
      maskedGroup.appendChild(shadowWrap);
    }

    const mainG = svgEl('g', { transform: mainTransform });
    const pathEl = svgEl('path', {
      id: pathId,
      d,
      fill: 'none',
      stroke: opts.ribbon ? opts.ribbonColor : 'none',
      'stroke-width': opts.ribbon ? opts.ribbonWidth : 0,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
    mainG.appendChild(pathEl);

    const mp = paintAttrs(fill, 1);
    const headText = svgEl('text', {
      class: 'text-loop-text',
      style: textStyle,
      ...mp,
      'dominant-baseline': 'central',
      'aria-hidden': 'true',
      lengthAdjust: 'spacing'
    });
    const headEl = svgEl('textPath', { href: `#${pathId}`, startOffset: 0 });
    headText.appendChild(headEl);

    const tailText = svgEl('text', {
      class: 'text-loop-text',
      style: textStyle,
      ...mp,
      'dominant-baseline': 'central',
      'aria-hidden': 'true',
      lengthAdjust: 'spacing'
    });
    const tailEl = svgEl('textPath', { href: `#${pathId}`, startOffset: 0 });
    tailText.appendChild(tailEl);

    mainG.appendChild(headText);
    mainG.appendChild(tailText);
    maskedGroup.appendChild(mainG);
    svg.appendChild(maskedGroup);
    rootEl.appendChild(svg);

    let length = 0;
    let crossLength = 0;
    let progress = 0;
    let travel = 0;
    let manuallyPaused = document.documentElement.dataset.reducedEffects === 'true';

    const measure = () => {
      try {
        const unitWidth = measureEl.getComputedTextLength();
        if (!opts.path && opts.shape === 'line' && unitWidth > 0) {
          const reps = Math.max(2, Math.ceil((VIEW_W + unitWidth) / unitWidth));
          const span = reps * unitWidth;
          const startX = -unitWidth;
          const endX = startX + span;
          pathEl.setAttribute('d', `M ${startX.toFixed(2)} ${cy} L ${endX.toFixed(2)} ${cy}`);
          length = span;
          const loopStr = unit.repeat(reps);
          headEl.textContent = loopStr;
          tailEl.textContent = loopStr;
          headText.setAttribute('textLength', String(length));
          tailText.setAttribute('textLength', String(length));
          travel = progress * length;
          return;
        }

        length = pathEl.getTotalLength();
        crossLength = crossPathEl ? crossPathEl.getTotalLength() : 0;
        if (!length) return;

        const repsFor = (total) => (unitWidth > 0 ? Math.max(1, Math.round(total / unitWidth)) : 1);
        const loopStr = unit.repeat(repsFor(length));
        headEl.textContent = loopStr;
        tailEl.textContent = loopStr;
        headText.setAttribute('textLength', String(length));
        tailText.setAttribute('textLength', String(length));

        if (crossHeadEl && crossTailEl && crossLength > 0) {
          const crossStr = unit.repeat(repsFor(crossLength));
          crossHeadEl.textContent = crossStr;
          crossTailEl.textContent = crossStr;
          crossHeadText.setAttribute('textLength', String(crossLength));
          crossTailText.setAttribute('textLength', String(crossLength));
        }

        travel = progress * length;
      } catch (_) {}
    };

    const apply = () => {
      if (!length) return;
      const offset = wrap(travel, length);
      progress = offset / length;
      headEl.setAttribute('startOffset', offset.toFixed(2));
      tailEl.setAttribute('startOffset', (offset - length).toFixed(2));
      if (opts.cross && crossHeadEl && crossTailEl && crossLength > 0) {
        const crossOffset = wrap(-travel, crossLength);
        crossHeadEl.setAttribute('startOffset', crossOffset.toFixed(2));
        crossTailEl.setAttribute('startOffset', (crossOffset - crossLength).toFixed(2));
      }
    };

    const sign = opts.direction === 'reverse' ? -1 : 1;
    const baseSpeed = Math.max(0, opts.speed) * sign;
    const angle = (mainAngle * Math.PI) / 180;
    const circular = !opts.path && opts.shape === 'circle';
    const radius = circleRadius(opts.curviness, opts.ribbonWidth, cy);
    const boosting = opts.scrollBoost > 0;

    let hoverScale = 1;
    let hoverTarget = 1;
    let fling = 0;
    let boost = 0;
    let scrollVelocity = 0;
    let scrollAt = 0;
    let scrollPos = 0;
    let scrollSource = null;
    let dragging = false;
    let pointerId = null;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    let dragVelocity = 0;
    let center = { x: 0, y: 0 };
    let visible = true;
    let rafId = 0;
    let lastFrame = 0;

    const tick = (now) => {
      rafId = 0;
      if (!visible || document.hidden || manuallyPaused) {
        lastFrame = 0;
        return;
      }
      const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 1 / 60;
      lastFrame = now;

      if (!dragging) {
        hoverScale += (hoverTarget - hoverScale) * (1 - Math.exp(-dt / 0.25));
        fling *= Math.exp(-dt / 0.55);
        if (boosting) {
          if (now - scrollAt > 90) scrollVelocity *= Math.exp(-dt / 0.12);
          const target = clamp(scrollVelocity * opts.scrollBoost * 0.35 * sign, -MAX_BOOST, MAX_BOOST);
          boost += (target - boost) * (1 - Math.exp(-dt / 0.18));
        }
        const v = baseSpeed * hoverScale + fling + boost;
        if (Math.abs(v) >= 0.01) {
          travel += v * dt;
          apply();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!rafId && visible && !document.hidden && !manuallyPaused) {
        lastFrame = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        lastFrame = 0;
      }
    };

    const onEnter = (e) => {
      if (e.pointerType !== 'touch') hoverTarget = 0;
    };
    const onLeave = () => {
      hoverTarget = 1;
    };

    const onDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      pointerId = e.pointerId;
      try {
        rootEl.setPointerCapture(e.pointerId);
      } catch (_) {}
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
      dragVelocity = baseSpeed * hoverScale + fling + boost;
      const rect = svg.getBoundingClientRect();
      center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      rootEl.style.cursor = 'grabbing';
    };

    const onMove = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const now = performance.now();
      let delta;
      if (circular) {
        let turn =
          Math.atan2(e.clientY - center.y, e.clientX - center.x) -
          Math.atan2(lastY - center.y, lastX - center.x);
        if (turn > Math.PI) turn -= Math.PI * 2;
        if (turn < -Math.PI) turn += Math.PI * 2;
        delta = turn * radius;
      } else {
        const scale = VIEW_W / (svg.getBoundingClientRect().width || VIEW_W);
        delta = ((e.clientX - lastX) * Math.cos(angle) + (e.clientY - lastY) * Math.sin(angle)) * scale;
      }
      travel += delta;
      apply();
      const dt = Math.max(1, now - lastT) / 1000;
      dragVelocity = dragVelocity * 0.6 + (delta / dt) * 0.4;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = now;
    };

    const onUp = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      rootEl.style.cursor = '';
      const release = performance.now() - lastT > 90 ? 0 : clamp(dragVelocity, -MAX_FLING, MAX_FLING);
      fling = release - (baseSpeed * hoverScale + boost);
    };

    const onScroll = (e) => {
      if (!visible || document.hidden || manuallyPaused) return;
      const source = e.target;
      const isPage = source === document || source === document.documentElement || source === document.body;
      if (!isPage && !(source instanceof Node && source.contains(rootEl))) return;
      const pos = isPage ? window.scrollY : source.scrollTop;
      const now = performance.now();
      if (source !== scrollSource || now - scrollAt > 200) {
        scrollSource = source;
        scrollPos = pos;
        scrollAt = now;
        return;
      }
      const instant = (pos - scrollPos) / (Math.max(8, now - scrollAt) / 1000);
      scrollVelocity = scrollVelocity * 0.5 + instant * 0.5;
      scrollPos = pos;
      scrollAt = now;
    };

    if (opts.pauseOnHover) {
      rootEl.addEventListener('pointerenter', onEnter);
      rootEl.addEventListener('pointerleave', onLeave);
    }
    if (opts.draggable) {
      rootEl.addEventListener('pointerdown', onDown);
      rootEl.addEventListener('pointermove', onMove);
      rootEl.addEventListener('pointerup', onUp);
      rootEl.addEventListener('pointercancel', onUp);
    }
    if (boosting) window.addEventListener('scroll', onScroll, { capture: true, passive: true });

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    observer.observe(rootEl);

    const onVisChange = () => {
      if (!document.hidden) start();
      else stop();
    };
    document.addEventListener('visibilitychange', onVisChange);

    measure();
    apply();
    start();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measure();
        apply();
      });
    }

    return {
      setPaused(paused) {
        manuallyPaused = Boolean(paused);
        if (manuallyPaused) stop();
        else start();
      },
      destroy() {
        stop();
        observer.disconnect();
        document.removeEventListener('visibilitychange', onVisChange);
        rootEl.style.cursor = '';
        rootEl.removeEventListener('pointerenter', onEnter);
        rootEl.removeEventListener('pointerleave', onLeave);
        rootEl.removeEventListener('pointerdown', onDown);
        rootEl.removeEventListener('pointermove', onMove);
        rootEl.removeEventListener('pointerup', onUp);
        rootEl.removeEventListener('pointercancel', onUp);
        if (boosting) window.removeEventListener('scroll', onScroll, { capture: true });
      }
    };
  };
})(window.Portfolio = window.Portfolio || {});
