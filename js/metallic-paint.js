/* ==========================================================================
   js/metallic-paint.js — Vanilla JS Port of React Bits <MetallicPaint />
   ==========================================================================
   Rasterizes a solid-filled SVG (e.g. thunderbolt) on a transparent field,
   computes a smooth Poisson depth field + interior normal gradients from the
   silhouette boundary, and renders a liquid-metal WebGL2 shader.
   ========================================================================== */

(function (app) {
  'use strict';

  const THUNDER_SVG = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><path d="M37 4L13 35H31L27 60L51 29H33L37 4Z" fill="#000000" /></svg>'
  )}`;

  const SOLVER_SIZE = 192;

  const VERTEX = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  vUv.y = 1.0 - vUv.y;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uField;
uniform vec2 uResolution;
uniform vec3 uColor;
uniform vec2 uTilt;
uniform float uTime;
uniform float uEdgeBend;
uniform float uDensity;
uniform float uSoftness;
uniform float uDispersion;
uniform float uDistortion;
uniform float uAngle;
uniform float uOpacity;
in vec2 vUv;
out vec4 fragColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = rot * p * 2.05;
    a *= 0.5;
  }
  return v;
}

float metalBand(vec2 p, float dirOffset, float edgeFactor, float softness) {
  float wave = p.x * uDensity * 3.14159265 + p.y * 0.65 + dirOffset;
  float s = sin(wave);
  float c = cos(wave * 0.5 - 0.8);
  float raw = s * 0.62 + c * 0.38;
  float crisp = smoothstep(-0.18 - softness * 0.65, 0.24 + softness * 0.65, raw);
  float highlight = pow(clamp(raw * 0.5 + 0.5, 0.0, 1.0), mix(5.5, 1.6, softness));
  float darkCore = smoothstep(0.55, 0.92, -raw) * 0.72;
  float shade = mix(0.14, 1.0, crisp) + highlight * 0.42 - darkCore * 0.12;
  // Strong bright chrome rim near beveled boundaries
  float rim = pow(clamp(1.0 - edgeFactor, 0.0, 1.0), 2.2) * (0.28 + 0.35 * crisp);
  return clamp(shade + rim, 0.04, 1.25);
}

void main() {
  vec4 data = texture(uField, vUv);
  float mask = data.r;
  if (mask < 0.01) discard;

  float depth = data.g;
  vec2 grad = data.ba * 2.0 - 1.0;

  float rad = radians(uAngle);
  float ca = cos(rad);
  float sa = sin(rad);
  mat2 rot = mat2(ca, -sa, sa, ca);

  vec2 centered = vUv - 0.5;
  vec2 flow = rot * centered;

  // Poisson edge refraction bends surface reflections cleanly along boundaries
  float bendWeight = (1.0 - depth) * uEdgeBend;
  vec2 bentGrad = rot * grad;
  vec2 ripple = vec2(
    fbm(flow * 3.4 + vec2(uTime * 0.28, -uTime * 0.19)) - 0.5,
    fbm(flow * 3.4 + vec2(-uTime * 0.21, uTime * 0.26 + 4.3)) - 0.5
  );

  vec2 sampleUv = flow + bentGrad * bendWeight * 0.55 + ripple * uDistortion * 1.45 + uTilt * 0.18;
  float phase = uTime * 0.9 + depth * 0.45 * uEdgeBend;

  float r = metalBand(sampleUv, phase + uDispersion * 0.22 * (1.0 - depth * 0.5), depth, uSoftness);
  float g = metalBand(sampleUv, phase, depth, uSoftness);
  float b = metalBand(sampleUv, phase - uDispersion * 0.22 * (1.0 - depth * 0.5), depth, uSoftness);

  vec3 metal = vec3(r, g, b) * uColor;
  // Crisp micro-specular glints on upper-left ridge normals
  float spec = clamp(dot(normalize(vec3(grad * 1.35, 0.55)), normalize(vec3(-0.45 + uTilt.x, -0.65 + uTilt.y, 0.8))), 0.0, 1.0);
  metal += uColor * pow(spec, 5.0) * 0.32 * (0.35 + 0.65 * (1.0 - depth));

  float alpha = clamp(mask * uOpacity, 0.0, 1.0);
  fragColor = vec4(metal * alpha, alpha);
}`;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  const parseHex = (color) => {
    const raw = String(color || '#ffffff').trim();
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
    if (!m) return [1, 1, 1];
    const hex = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  };

  const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  };

  const linkProgram = (gl) => {
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = vs && fs ? gl.createProgram() : null;
    if (!vs || !fs || !program) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i);
      if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
    return { program, uniforms };
  };

  /**
   * Solve smooth interior Poisson depth + boundary normals from rasterized alpha mask.
   * Boundary outside pixels have u = 0; interior pixels satisfy ∇²u = -1 normalized to [0, 1].
   */
  const solvePoissonField = (imageData, width, height) => {
    const total = width * height;
    const alpha = new Float32Array(total);
    const mask = new Uint8Array(total);
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        const a = imageData.data[idx * 4 + 3] / 255;
        alpha[idx] = a;
        if (a > 0.12) {
          mask[idx] = 1;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX <= minX || maxY <= minY) {
      return new Uint8Array(total * 4);
    }

    minX = Math.max(1, minX - 1);
    minY = Math.max(1, minY - 1);
    maxX = Math.min(width - 2, maxX + 1);
    maxY = Math.min(height - 2, maxY + 1);

    // Warm-start with fast 2-pass Chamfer distance transform
    const dist = new Float32Array(total);
    const INF = 1e6;
    for (let i = 0; i < total; i++) dist[i] = mask[i] ? INF : 0;

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = y * width + x;
        if (!mask[idx]) continue;
        let d = dist[idx];
        d = Math.min(d, dist[idx - 1] + 1);
        d = Math.min(d, dist[idx - width] + 1);
        d = Math.min(d, dist[idx - width - 1] + 1.414);
        d = Math.min(d, dist[idx - width + 1] + 1.414);
        dist[idx] = d;
      }
    }
    for (let y = maxY; y >= minY; y--) {
      for (let x = maxX; x >= minX; x--) {
        const idx = y * width + x;
        if (!mask[idx]) continue;
        let d = dist[idx];
        d = Math.min(d, dist[idx + 1] + 1);
        d = Math.min(d, dist[idx + width] + 1);
        d = Math.min(d, dist[idx + width + 1] + 1.414);
        d = Math.min(d, dist[idx + width - 1] + 1.414);
        dist[idx] = d;
      }
    }

    // Poisson relaxation (∇²u = -1) over bounding box for smooth C² interior gradient
    const u = new Float32Array(total);
    for (let i = 0; i < total; i++) u[i] = dist[i] * 0.7;

    const iterations = 48;
    const sor = 1.65;
    for (let iter = 0; iter < iterations; iter++) {
      for (let y = minY; y <= maxY; y++) {
        const row = y * width;
        for (let x = minX; x <= maxX; x++) {
          const idx = row + x;
          if (!mask[idx]) continue;
          const target = 0.25 * (u[idx - 1] + u[idx + 1] + u[idx - width] + u[idx + width] + 1.0);
          u[idx] += sor * (target - u[idx]);
        }
      }
    }

    let maxU = 1e-4;
    for (let i = 0; i < total; i++) {
      if (u[i] > maxU) maxU = u[i];
    }

    // Pack RGBA8: R = anti-aliased shape alpha, G = Poisson height, B/A = normalized gradient
    const out = new Uint8Array(total * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        const o = idx * 4;
        const a = clamp(alpha[idx], 0, 1);
        const hNorm = clamp(Math.pow(u[idx] / maxU, 0.78), 0, 1);

        let gx = 0;
        let gy = 0;
        if (x > 0 && x < width - 1 && y > 0 && y < height - 1) {
          gx = (u[idx + 1] - u[idx - 1]) * 0.5;
          gy = (u[idx + width] - u[idx - width]) * 0.5;
          const mag = Math.hypot(gx, gy);
          if (mag > 1e-5) {
            gx /= mag;
            gy /= mag;
          }
        }

        out[o] = Math.round(a * 255);
        out[o + 1] = Math.round(hNorm * 255);
        out[o + 2] = Math.round((gx * 0.5 + 0.5) * 255);
        out[o + 3] = Math.round((gy * 0.5 + 0.5) * 255);
      }
    }
    return out;
  };

  /**
   * Mount a WebGL2 <MetallicPaint /> icon inside `container`.
   * @param {HTMLElement} container
   * @param {Object} [options]
   */
  app.mountMetallicPaint = function mountMetallicPaint(container, options = {}) {
    if (!container) return { update: () => {}, setPaused: () => {}, destroy: () => {} };

    let settings = {
      imageSrc: THUNDER_SVG,
      color: '#ffffff',
      scale: 0.72,
      edgeBend: 0.7,
      density: 2.5,
      softness: 0.12,
      dispersion: 0.3,
      distortion: 0.07,
      angle: 70,
      speed: 0.85,
      opacity: 1,
      paused: false,
      ...options
    };

    container.classList.add('metallic-paint');
    let canvas = container.querySelector('.metallic-paint__canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'metallic-paint__canvas';
      canvas.setAttribute('aria-hidden', 'true');
      container.appendChild(canvas);
    }

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    });
    const shader = gl ? linkProgram(gl) : null;

    if (!gl || !shader) {
      // Crisp static SVG fallback when WebGL2 is unavailable
      const fallback = document.createElement('img');
      fallback.src = settings.imageSrc;
      fallback.alt = '';
      fallback.className = 'metallic-paint__fallback';
      container.replaceChildren(fallback);
      return { update: () => {}, setPaused: () => {}, destroy: () => {} };
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(shader.program, 'aPosition');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const fieldTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    let fieldReady = false;
    let loadedKey = '';
    let raf = 0;
    let last = 0;
    let elapsed = 0.85;
    let visible = true;
    let pageVisible = document.visibilityState !== 'hidden';
    let lost = false;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    const size = { w: 1, h: 1 };

    const loadMask = () => {
      const key = `${settings.imageSrc}|${settings.scale}`;
      if (key === loadedKey) return;
      loadedKey = key;

      const img = new Image();
      if (!String(settings.imageSrc).startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        const off = document.createElement('canvas');
        off.width = SOLVER_SIZE;
        off.height = SOLVER_SIZE;
        const ctx = off.getContext('2d');
        if (!ctx) return;

        const targetScale = clamp(Number(settings.scale) || 0.65, 0.25, 0.95);
        const aspect = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
        let dw = SOLVER_SIZE * targetScale;
        let dh = dw / aspect;
        if (dh > SOLVER_SIZE * targetScale) {
          dh = SOLVER_SIZE * targetScale;
          dw = dh * aspect;
        }
        ctx.clearRect(0, 0, SOLVER_SIZE, SOLVER_SIZE);
        ctx.drawImage(img, (SOLVER_SIZE - dw) * 0.5, (SOLVER_SIZE - dh) * 0.5, dw, dh);

        try {
          const imageData = ctx.getImageData(0, 0, SOLVER_SIZE, SOLVER_SIZE);
          const packed = solvePoissonField(imageData, SOLVER_SIZE, SOLVER_SIZE);
          gl.bindTexture(gl.TEXTURE_2D, fieldTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SOLVER_SIZE, SOLVER_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, packed);
          fieldReady = true;
          drawOnce();
          wake();
        } catch (_) {
          fieldReady = false;
        }
      };
      img.src = settings.imageSrc;
    };

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      size.w = w;
      size.h = h;
    };

    const drawOnce = () => {
      if (lost || !fieldReady) return;
      syncSize();
      gl.viewport(0, 0, size.w, size.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(shader.program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldTex);

      const u = shader.uniforms;
      const rgb = parseHex(settings.color);
      gl.uniform1i(u.uField, 0);
      gl.uniform2f(u.uResolution, size.w, size.h);
      gl.uniform3f(u.uColor, rgb[0], rgb[1], rgb[2]);
      gl.uniform2f(u.uTilt, tilt.x, tilt.y);
      gl.uniform1f(u.uTime, elapsed);
      gl.uniform1f(u.uEdgeBend, clamp(settings.edgeBend, 0, 1.5));
      gl.uniform1f(u.uDensity, clamp(settings.density, 0.5, 6));
      gl.uniform1f(u.uSoftness, clamp(settings.softness, 0, 1));
      gl.uniform1f(u.uDispersion, clamp(settings.dispersion, 0, 1));
      gl.uniform1f(u.uDistortion, clamp(settings.distortion, 0, 0.5));
      gl.uniform1f(u.uAngle, Number(settings.angle) || 70);
      gl.uniform1f(u.uOpacity, clamp(settings.opacity, 0, 1));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const frame = (now) => {
      raf = 0;
      if (lost || !visible || !pageVisible) return;
      const dt = clamp((now - last) / 1000 || 0, 0, 1 / 20);
      last = now;
      if (!settings.paused) {
        elapsed += dt * (Number(settings.speed) || 0.85);
      }
      tilt.x += (tilt.tx - tilt.x) * clamp(dt * 8, 0, 1);
      tilt.y += (tilt.ty - tilt.y) * clamp(dt * 8, 0, 1);
      drawOnce();
      if (!settings.paused || Math.abs(tilt.tx - tilt.x) > 0.002 || Math.abs(tilt.ty - tilt.y) > 0.002) {
        raf = requestAnimationFrame(frame);
      }
    };

    const wake = () => {
      if (raf || lost || !visible || !pageVisible || !fieldReady) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clamp((e.clientX - cx) / 160, -1, 1);
      const dy = clamp((e.clientY - cy) / 160, -1, 1);
      tilt.tx = dx * 0.35;
      tilt.ty = dy * 0.35;
      wake();
    };

    const ro = new ResizeObserver(() => {
      syncSize();
      drawOnce();
    });
    ro.observe(container);

    const io = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        drawOnce();
        wake();
      }
    });
    io.observe(container);

    const onVis = () => {
      pageVisible = document.visibilityState !== 'hidden';
      if (pageVisible) wake();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onLost = (e) => {
      e.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onRestored = () => {
      lost = false;
      loadedKey = '';
      loadMask();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    loadMask();

    return {
      update(next = {}) {
        settings = { ...settings, ...next };
        loadMask();
        drawOnce();
        wake();
      },
      setPaused(paused) {
        settings.paused = Boolean(paused);
        drawOnce();
        if (!settings.paused) wake();
      },
      destroy() {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('webglcontextlost', onLost);
        canvas.removeEventListener('webglcontextrestored', onRestored);
        if (!gl.isContextLost()) {
          gl.deleteBuffer(vbo);
          gl.deleteTexture(fieldTex);
          gl.deleteVertexArray(vao);
          gl.deleteProgram(shader.program);
        }
      }
    };
  };

  app.THUNDER_SVG = THUNDER_SVG;
})(window.Portfolio = window.Portfolio || {});
