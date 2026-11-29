/* Procedural artwork: velvet curtains, wood veneer, film grain.
   Everything is drawn in code so the booth works with no image files. */
const Art = (() => {
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function noise2D(seed) {
    const r = rng(seed), N = 256, p = new Float32Array(N * N);
    for (let i = 0; i < p.length; i++) p[i] = r();
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) * N, y1 = ((yi + 1) & 255) * N;
      const a = p[y0 + x0], b = p[y0 + x1], c = p[y1 + x0], d = p[y1 + x1];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  }

  function fbm(n, x, y, oct) {
    let s = 0, a = 0.5, f = 1, t = 0;
    for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f); t += a; a *= 0.5; f *= 2.03; }
    return s / t;
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* Velvet: folds are a sum of sines; shading uses the fold slope.
     Velvet pile is brightest where the cloth turns away from you (sheen at the
     fold edges) and darkest in the valleys. */
  function velvet(cv, o) {
    const W = cv.width, H = cv.height;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H), d = img.data;
    const r = rng(o.seed || 1), n = noise2D((o.seed || 1) * 31 + 7);
    const folds = o.folds || 12, K = 6, waves = [];
    let ampSum = 0, slopeSum = 0;
    for (let i = 0; i < K; i++) {
      const f = ((Math.PI * 2 * folds) / W) * (i === 0 ? 1 : 0.4 + r() * (o.detail || 1.3));
      const a = (1 / (1 + i * 1.05)) * (0.6 + r() * 0.6);
      waves.push({ f, a, p: r() * Math.PI * 2, drift: ((r() - 0.5) * Math.PI * 0.7) / H });
      ampSum += a; slopeSum += a * f;
    }
    const base = o.base || [112, 14, 30];
    const sheenC = o.sheen || [214, 74, 92];
    const depth = o.depth || 2.5, lightX = o.lightX || 0;
    const fall = o.vertFall == null ? 0.5 : o.vertFall;
    const lamp = o.lamp;
    const ph = new Float32Array(K);

    for (let y = 0; y < H; y++) {
      const t = y / H;
      let x0 = 0, x1 = W;
      if (o.profile) { const pr = o.profile(t); x0 = pr[0] * W; x1 = pr[1] * W; }
      const span = Math.max(1, x1 - x0), comp = W / span;
      for (let k = 0; k < K; k++) ph[k] = waves[k].p + waves[k].drift * y;
      const vert = 1 - fall * Math.pow(t, 1.25);
      const wob = (fbm(n, 3.1, y * 0.004, 3) - 0.5) * W * 0.02;
      // pleats bunch up right under the rail
      const pleat = 1 + 0.6 * Math.max(0, 1 - t / 0.06);
      const hem = o.hem && t > 0.975 ? 0.55 : 1;
      const xs = Math.max(0, Math.floor(x0) - 1), xe = Math.min(W, Math.ceil(x1) + 1);
      for (let x = xs; x < xe; x++) {
        const cov = clamp(Math.min(x + 1 - x0, x1 - x), 0, 1);
        if (cov <= 0) continue;
        const u = (x - x0) * comp + wob;
        let h = 0, dh = 0;
        for (let k = 0; k < K; k++) {
          const w = waves[k], arg = w.f * u + ph[k];
          h += w.a * Math.sin(arg);
          dh += w.a * w.f * Math.cos(arg);
        }
        const hs = h / ampSum;
        const s = (dh / slopeSum) * depth * comp * pleat;
        const nz = 1 / Math.sqrt(1 + s * s), nx = -s * nz;
        const diff = clamp(nz * 0.78 + nx * lightX * 0.55, 0, 1);
        const sheen = Math.pow(1 - nz, 1.7);
        const occl = 0.5 + 0.5 * (hs * 0.5 + 0.5);
        const mott = 0.86 + 0.28 * n(u * 0.035, y * 0.0035);
        let L = 0;
        if (lamp) {
          const dx = x / W - lamp.x, dy = (y / H - lamp.y) * (H / W);
          L = Math.exp(-(dx * dx + dy * dy) / (lamp.r * lamp.r)) * lamp.k;
        }
        const lum = ((0.1 + 0.95 * diff * occl) * vert * mott + L * diff) * hem;
        const sh = sheen * (vert * 0.7 + L) * 0.75 * hem;
        const grain = 1 + (r() - 0.5) * 0.14;
        const i = (y * W + x) * 4;
        d[i] = clamp((base[0] * lum + sheenC[0] * sh) * grain, 0, 255);
        d[i + 1] = clamp((base[1] * lum + sheenC[1] * sh) * grain, 0, 255);
        d[i + 2] = clamp((base[2] * lum + sheenC[2] * sh) * grain, 0, 255);
        d[i + 3] = 255 * cov;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /* Teak-style veneer with vertical grain, like the booth's lower panels. */
  function wood(cv, o) {
    const W = cv.width, H = cv.height, sc = o.scale || 1;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H), d = img.data;
    const n = noise2D(o.seed || 3), r = rng((o.seed || 3) + 99);
    const light = o.light || [206, 116, 60], dark = o.dark || [118, 52, 22];
    const lines = o.lines || 0.05;
    for (let y = 0; y < H; y++) {
      const py = y / sc;
      const shade = 0.78 + 0.3 * (1 - y / H);
      for (let x = 0; x < W; x++) {
        const px = x / sc;
        const warp = fbm(n, px * 0.01, py * 0.0018, 4);
        const g = Math.sin((px * lines + warp * 7) * Math.PI * 2);
        const ring = Math.pow(0.5 + 0.5 * g, 2.6);
        const streak = fbm(n, px * 0.35 + 50, py * 0.006, 2);
        const m = clamp(ring * 0.55 + streak * 0.5 - 0.1, 0, 1);
        const k = shade * (1 + (r() - 0.5) * 0.05);
        const i = (y * W + x) * 4;
        d[i] = (light[0] + (dark[0] - light[0]) * m) * k;
        d[i + 1] = (light[1] + (dark[1] - light[1]) * m) * k;
        d[i + 2] = (light[2] + (dark[2] - light[2]) * m) * k;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /* Room wall with square raised moulding panels, lit warmly from above. */
  function wall(cv, o) {
    const W = cv.width, H = cv.height;
    const ctx = cv.getContext('2d');
    const base = o.base || '#d2bd98';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    const P = W * (o.panel || 0.26);        // panel size
    const g = W * (o.gap || 0.045);          // wall between panels
    const m = W * 0.011;                     // moulding width
    const cols = Math.ceil(W / (P + g)) + 1;
    const x0 = (W - (cols * (P + g) - g)) / 2;
    const y0 = -P * 0.35;
    const rows = Math.ceil((H - y0) / (P + g)) + 1;

    const quad = (pts, c) => {
      ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = x0 + c * (P + g), y = y0 + r * (P + g), X = x + P, Y = y + P;
        // outer raised moulding: lit from the top-left
        quad([x, y, X, y, X - m, y + m, x + m, y + m], 'rgba(255,240,205,0.55)');
        quad([x, y, x + m, y + m, x + m, Y - m, x, Y], 'rgba(255,235,195,0.30)');
        quad([X, y, X, Y, X - m, Y - m, X - m, y + m], 'rgba(60,35,10,0.30)');
        quad([x, Y, x + m, Y - m, X - m, Y - m, X, Y], 'rgba(50,28,8,0.45)');
        // recessed field
        const f = ctx.createLinearGradient(x, y, x, Y);
        f.addColorStop(0, 'rgba(70,40,10,0.18)');
        f.addColorStop(0.12, 'rgba(70,40,10,0.05)');
        f.addColorStop(1, 'rgba(255,240,210,0.06)');
        ctx.fillStyle = f;
        ctx.fillRect(x + m, y + m, P - 2 * m, P - 2 * m);
        // inner bead line
        const b = m * 2.2;
        ctx.lineWidth = Math.max(1, m * 0.22);
        ctx.strokeStyle = 'rgba(255,238,200,0.35)';
        ctx.strokeRect(x + b, y + b, P - 2 * b, P - 2 * b);
        ctx.strokeStyle = 'rgba(60,35,10,0.25)';
        ctx.strokeRect(x + b + ctx.lineWidth, y + b + ctx.lineWidth, P - 2 * b, P - 2 * b);
      }
    }

    // warm, dim lamp light from above the sign
    ctx.globalCompositeOperation = 'multiply';
    const L = ctx.createRadialGradient(W * 0.5, H * 0.1, 0, W * 0.5, H * 0.25, H * 0.85);
    L.addColorStop(0, 'rgb(255,246,228)');
    L.addColorStop(0.45, 'rgb(170,130,95)');
    L.addColorStop(1, 'rgb(55,36,24)');
    ctx.fillStyle = L;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';

    // plaster texture
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    const n = noise2D(o.seed || 9), r = rng((o.seed || 9) + 5);
    const sc = o.scale || 1;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const k = (0.95 + 0.08 * n(x / sc * 0.02, y / sc * 0.02)) * (1 + (r() - 0.5) * 0.05);
        const i = (y * W + x) * 4;
        d[i] = clamp(d[i] * k, 0, 255); d[i + 1] = clamp(d[i + 1] * k, 0, 255); d[i + 2] = clamp(d[i + 2] * k, 0, 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ---------- flat, graphic-style versions ---------- */

  // Curtain in three crisp tones; folds follow the tied-back profile.
  function flatCurtain(cv, o) {
    const W = cv.width, H = cv.height;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H), d = img.data;
    const folds = o.folds || 4;
    const base = o.base || [122, 20, 38], dark = o.dark || [92, 12, 28], light = o.light || [150, 36, 56];
    for (let y = 0; y < H; y++) {
      const t = y / H;
      const pr = o.profile ? o.profile(t) : [0, 1];
      const x0 = pr[0] * W, x1 = pr[1] * W, span = Math.max(1, x1 - x0);
      const hem = t > 0.982;
      for (let x = Math.max(0, Math.floor(x0) - 1); x < Math.min(W, Math.ceil(x1) + 1); x++) {
        const cov = clamp(Math.min(x + 1 - x0, x1 - x), 0, 1);
        if (cov <= 0) continue;
        const u = (x - x0) / span;
        const v = (Math.sin(u * folds * 6.283 + (o.phase || 0)) + 0.35 * Math.sin(u * folds * 2.3 * 6.283 + 1.7)) / 1.35;
        const c = hem ? dark : v > 0.5 ? light : v < -0.25 ? dark : base;
        const i = (y * W + x) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255 * cov;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  // Wood: flat colour with a few thin grain lines.
  function flatWood(cv, o) {
    const W = cv.width, H = cv.height, sc = o.scale || 1;
    const ctx = cv.getContext('2d'), r = rng(o.seed || 3);
    ctx.fillStyle = o.base || '#b9773f';
    ctx.fillRect(0, 0, W, H);
    const step = 9 * sc;
    for (let x = -step; x < W + step; x += step * (0.6 + r() * 0.9)) {
      const amp = (1 + r() * 4) * sc, freq = 0.004 + r() * 0.01, ph = r() * 6.28;
      ctx.beginPath();
      for (let y = 0; y <= H; y += 6 * sc) {
        const xx = x + Math.sin(y / sc * freq + ph) * amp;
        y ? ctx.lineTo(xx, y) : ctx.moveTo(xx, y);
      }
      ctx.lineWidth = (0.8 + r() * 1.2) * sc;
      ctx.strokeStyle = r() < 0.7 ? 'rgba(25,12,5,0.45)' : 'rgba(125,80,48,0.35)';
      ctx.stroke();
    }
  }

  // Wall: flat colour with square panels drawn as simple lines.
  function flatWall(cv, o) {
    const W = cv.width, H = cv.height, sc = o.scale || 1;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = o.base || '#d9c6a3';
    ctx.fillRect(0, 0, W, H);
    const P = W * 0.26, g = W * 0.045;
    const cols = Math.ceil(W / (P + g)) + 1;
    const x0 = (W - (cols * (P + g) - g)) / 2, y0 = -P * 0.35;
    const rows = Math.ceil((H - y0) / (P + g)) + 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = x0 + c * (P + g), y = y0 + r * (P + g);
        ctx.fillStyle = o.field || '#d1bc97';
        ctx.fillRect(x, y, P, P);
        ctx.lineWidth = 3 * sc;
        ctx.strokeStyle = o.line || '#bda47b';
        ctx.strokeRect(x, y, P, P);
        ctx.lineWidth = 1.5 * sc;
        ctx.strokeStyle = o.inner || '#e8dbc0';
        const b = W * 0.022;
        ctx.strokeRect(x + b, y + b, P - 2 * b, P - 2 * b);
      }
    }
  }

  function grainURL(size) {
    const c = document.createElement('canvas');
    c.width = c.height = size || 180;
    const ctx = c.getContext('2d'), img = ctx.createImageData(c.width, c.height);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 26 + Math.random() * 30;
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  return { velvet, wood, wall, flatCurtain, flatWood, flatWall, grainURL, rng };
})();
