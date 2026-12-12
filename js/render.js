/* Builds the print images at 300 dpi.
   Strip:  600 x 1800 (2x6 in). Sheet: two strips side by side on 1200 x 1800 (4x6 in).
   Square: N x N inches, two copies with cut marks on a 4x6 sheet. */
const Render = (() => {
  const DPI = 300;
  const SHEET_W = 4 * DPI, SHEET_H = 6 * DPI;
  const STRIP_W = 600, STRIP_H = 1800;
  const TOP = 150, PHOTO = 450, GAP = 18;
  const PRINT_SAFE = 75;   // keep text at least 1/4 in from the bottom edge (borderless printing trims the edges)          // GAP = default frame thickness (design.borderWidth overrides)

  const SCRIPT = '"Pinyon Script", "Snell Roundhand", cursive';
  const NUMS = '"Cormorant Infant", "Cormorant Garamond", Georgia, serif'; // even-height numbers

  // artwork used by designs (e.g. the bow), loaded once up front
  const images = {};
  function loadImage(src) {
    return new Promise((resolve) => {
      const i = new Image();
      i.onload = () => { images[src] = i; resolve(); };
      i.onerror = () => resolve();
      i.src = src;
    });
  }

  function fontsReady() {
    const srcs = [];
    CONFIG.designs.forEach((d) => {
      if (d.bowImage) srcs.push(d.bowImage);
      (d.stickers || []).forEach((st) => srcs.push(st.src));
    });
    const art = srcs.filter((src, i) => srcs.indexOf(src) === i && !images[src]).map(loadImage);
    if (!document.fonts) return Promise.all(art);
    return Promise.all([
      document.fonts.load(`100px ${SCRIPT}`),
      document.fonts.load(`600 40px ${NUMS}`),
      ...art,
    ]).catch(() => {});
  }

  /* Small repeating patterns (seeded, so every print matches).
     Stars and sparkles skip the area under the photos where the headline sits. */
  function drawPattern(x, d, textLayer) {
    let seed = 1225;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const col = d.patternColor || '#f4ead8';
    // true if any lettering is within `pad` px of (px, py)
    const ink = textLayer.getContext('2d').getImageData(0, 0, STRIP_W, STRIP_H).data;
    const inkAt = (px, py) => {
      px = Math.round(px); py = Math.round(py);
      return px >= 0 && py >= 0 && px < STRIP_W && py < STRIP_H && ink[(py * STRIP_W + px) * 4 + 3] > 20;
    };
    const inText = (px, py, pad) => {
      if (inkAt(px, py)) return true;
      for (const rr of [pad * 0.5, pad]) for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        if (inkAt(px + Math.cos(a) * rr, py + Math.sin(a) * rr)) return true;
      }
      return false;
    };

    if (d.pattern === 'dots') {
      const step = 80, r = 5.5;
      x.fillStyle = col;
      for (let row = 0, y = 18; y < STRIP_H + step; y += step / 2, row++) {
        for (let px = (row % 2 ? step / 2 : 0) + 20; px < STRIP_W + step; px += step) {
          if (inText(px, y, r + 10)) continue;
          x.beginPath(); x.arc(px, y, r, 0, Math.PI * 2); x.fill();
        }
      }
    }

    if (d.pattern === 'stars') {
      // hand-drawn doodle stars: one continuous five-point line, slightly wobbly
      x.strokeStyle = col; x.lineWidth = 2.6; x.lineJoin = 'round'; x.lineCap = 'round';
      const step = 78;
      for (let gy = 0; gy < STRIP_H + step; gy += step) {
        for (let gx = 0; gx < STRIP_W + step; gx += step) {
          const px = gx + (rnd() - 0.5) * step * 0.8, py = gy + (rnd() - 0.5) * step * 0.8;
          const size = 14 + rnd() * 4, rot = rnd() * Math.PI * 2;
          if (inText(px, py, size + 8)) continue;
          x.save(); x.translate(px, py); x.rotate(rot); x.beginPath();
          for (let i = 0; i <= 5; i++) {
            const a = -Math.PI / 2 + i * (Math.PI * 4 / 5), w = 1 + (rnd() - 0.5) * 0.18;
            const X = Math.cos(a) * size * w, Y = Math.sin(a) * size * w;
            i ? x.lineTo(X, Y) : x.moveTo(X, Y);
          }
          x.stroke(); x.restore();
        }
      }
    }

    if (d.pattern === 'flakes' || d.pattern === 'softflakes') {
      // 'flakes': fine branched snowflakes with diamond tips, tiny sparkles and dots (pale blue on cream)
      // 'softflakes': simple six-arm flakes, little stars and dots in mixed beige tones (on white)
      const fine = d.pattern === 'flakes';
      const tones = d.patternTones || [col];
      const flake = (px, py, R, c, w) => {
        x.save(); x.translate(px, py); x.rotate(rnd() * Math.PI / 3);
        x.strokeStyle = c; x.fillStyle = c; x.lineWidth = w; x.lineCap = 'round';
        for (let k = 0; k < 6; k++) {
          x.save(); x.rotate((k * Math.PI) / 3);
          x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -R);
          const branch = (at, len) => { x.moveTo(0, -R * at); x.lineTo(-len, -R * at - len); x.moveTo(0, -R * at); x.lineTo(len, -R * at - len); };
          if (fine) { branch(0.42, R * 0.24); branch(0.66, R * 0.17); } else branch(0.58, R * 0.3);
          x.stroke();
          if (fine && R > 14) { x.beginPath(); x.moveTo(0, -R - 4); x.lineTo(3, -R); x.lineTo(0, -R + 4); x.lineTo(-3, -R); x.closePath(); x.fill(); }
          x.restore();
        }
        x.restore();
      };
      const step = fine ? 74 : 70;
      for (let gy = 10; gy < STRIP_H + step; gy += step) {
        for (let gx = 10; gx < STRIP_W + step; gx += step) {
          const px = gx + (rnd() - 0.5) * step * 0.85, py = gy + (rnd() - 0.5) * step * 0.85;
          const roll = rnd(), c = tones[Math.floor(rnd() * tones.length)];
          if (roll < 0.55) {                       // a snowflake
            const R = fine ? 9 + rnd() * 15 : 9 + rnd() * 13;
            if (inText(px, py, R + 8)) continue;
            flake(px, py, R, c, fine ? 1.6 : 2.6);
          } else if (roll < 0.8) {                 // a dot
            const r = fine ? 2 + rnd() * 1.5 : 2.5 + rnd() * 4;
            if (inText(px, py, r + 8)) continue;
            x.fillStyle = c; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
          } else {                                 // a tiny sparkle (fine) or little star (soft)
            const r = fine ? 5 + rnd() * 3 : 6 + rnd() * 4;
            if (inText(px, py, r + 8)) continue;
            x.fillStyle = c; x.strokeStyle = c; x.lineWidth = 2; x.lineCap = 'round';
            if (fine) {
              x.beginPath(); x.moveTo(px, py - r); x.quadraticCurveTo(px, py, px + r * 0.6, py); x.quadraticCurveTo(px, py, px, py + r);
              x.quadraticCurveTo(px, py, px - r * 0.6, py); x.quadraticCurveTo(px, py, px, py - r); x.fill();
            } else {
              x.beginPath(); for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3 + 0.3; x.moveTo(px - Math.cos(a) * r, py - Math.sin(a) * r); x.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } x.stroke();
            }
          }
        }
      }
    }

    if (d.pattern === 'sparkles') {
      // four-point sparkles in a few sizes, gold with a lighter centre line
      const step = 125;
      for (let gy = 40; gy < STRIP_H + step; gy += step) {
        for (let gx = 40; gx < STRIP_W + step; gx += step) {
          const px = gx + (rnd() - 0.5) * step * 0.7, py = gy + (rnd() - 0.5) * step * 0.7;
          const size = [16, 21, 29][Math.floor(rnd() * 3)];
          if (inText(px, py, size * 0.7 + 8)) continue;
          const g = x.createLinearGradient(px - size, py - size, px + size, py + size);
          g.addColorStop(0, d.patternLight || '#e9d48c'); g.addColorStop(1, col);
          x.fillStyle = g;
          const w = size * 0.18;
          x.beginPath();
          x.moveTo(px, py - size); x.quadraticCurveTo(px + w, py - w, px + size * 0.62, py);
          x.quadraticCurveTo(px + w, py + w, px, py + size); x.quadraticCurveTo(px - w, py + w, px - size * 0.62, py);
          x.quadraticCurveTo(px - w, py - w, px, py - size); x.fill();
        }
      }
    }
  }

  /* Strings of Christmas lights looping across the strip (seeded, so every print matches).
     Each string is a smooth curve through a few points; bulbs alternate sides of the wire. */
  function drawLights(x) {
    let seed = 2026;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const colours = ['#d7262b', '#f3c316', '#1f5fc0', '#f3ead8'];
    const strings = [
      [[-60, 40], [140, 150], [330, 60], [520, 170], [660, 90]],
      [[-60, 420], [90, 300], [40, 620], [220, 760], [120, 980], [-60, 1100]],
      [[660, 380], [500, 520], [590, 760], [430, 900], [560, 1120], [660, 1180]],
      // bottom strings stay at the sides so the headline and year stay clear
      [[-60, 1300], [100, 1240], [70, 1440], [40, 1620], [90, 1760], [-60, 1880]],
      [[660, 1280], [520, 1400], [560, 1560], [520, 1700], [580, 1780], [660, 1880]],
      [[660, 1420], [600, 1350], [620, 1250], [660, 1240]],
    ];
    // Catmull-Rom through the points, sampled densely
    const sample = (pts) => {
      const out = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        for (let t = 0; t < 1; t += 0.02) {
          const t2 = t * t, t3 = t2 * t;
          const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
          out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
        }
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    strings.forEach((pts) => {
      const line = sample(pts);
      x.strokeStyle = '#0f3a22'; x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); line.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
      // bulbs every ~30 px along the wire
      let dist = 0, side = 1;
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1], [bx, by] = line[i];
        const seg = Math.hypot(bx - ax, by - ay);
        dist += seg;
        if (dist < 30) continue;
        dist = 0; side = -side;
        const nx = (-(by - ay) / seg) * side, ny = ((bx - ax) / seg) * side;   // points away from the wire
        const ang = Math.atan2(ny, nx);
        x.save(); x.translate(bx, by); x.rotate(ang);
        x.fillStyle = '#0f3a22'; x.fillRect(1, -3.5, 7, 7);                   // socket
        x.fillStyle = colours[Math.floor(rnd() * colours.length)];
        x.beginPath(); x.moveTo(8, -5); x.quadraticCurveTo(22, -6, 25, 0); x.quadraticCurveTo(22, 6, 8, 5); x.closePath(); x.fill();
        x.restore();
      }
    });
  }

  /* Tartan: the same colour bands run across and down at half strength, so they
     mix where they cross like woven threads. `sett` is one repeat of [colour, width, opacity?]. */
  function drawPlaid(x, sett) {
    const total = sett.reduce((n, [, w]) => n + w, 0);
    const bands = (horizontal) => {
      for (let start = -total; start < STRIP_H + total; start += total) {
        let p = start;
        sett.forEach(([col, w, a]) => {
          x.globalAlpha = a == null ? 0.55 : a;
          x.fillStyle = col;
          if (horizontal) x.fillRect(0, p, STRIP_W, w); else x.fillRect(p, 0, w, STRIP_H);
          p += w;
        });
      }
    };
    bands(false);
    bands(true);
    x.globalAlpha = 1;
  }

  /* Character art placed in a corner. corner: 'top-right' | 'top-left' | 'bottom-left' | 'bottom-right';
     width in px; the drawing (not its empty margins) sits STICKER_SAFE px inside the strip's edges,
     so borderless printing doesn't trim it. Bottom stickers sit with their base at `base` px. */
  const STICKER_SAFE = 42;
  const inkBox = {};
  function contentBox(img) {
    if (inkBox[img.src]) return inkBox[img.src];
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let l = c.width, r = 0, t = c.height, b = 0;
    for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) {
      if (d[(y * c.width + xx) * 4 + 3] > 20) { l = Math.min(l, xx); r = Math.max(r, xx); t = Math.min(t, y); b = Math.max(b, y); }
    }
    return (inkBox[img.src] = { l: l / c.width, r: (r + 1) / c.width, t: t / c.height, b: (b + 1) / c.height });
  }
  function drawSticker(x, st) {
    const img = images[st.src];
    if (!img) return;
    const w = st.width, h = img.naturalHeight * (w / img.naturalWidth), box = contentBox(img);
    const left = st.corner.includes('left') ? STICKER_SAFE - box.l * w : STRIP_W - STICKER_SAFE - box.r * w;
    const top = st.corner.includes('top') ? STICKER_SAFE - box.t * h : (st.base || STRIP_H - STICKER_SAFE) - box.b * h;
    x.drawImage(img, left + (st.dx || 0), top + (st.dy || 0), w, h);
  }

  /* Hand-drawn bow from artwork (a shape mask, coloured here), with one ribbon that
     drapes from edge to edge, sagging to the knot. The drape tucks behind the loops. */
  function drawArtBow(x, d, frameTop) {
    const art = images[d.bowImage];
    if (!art) return;
    const bw = d.bowWidth || 230, bh = art.height * (bw / art.width);
    const knot = d.bowKnot || [0.49, 0.19];
    const tailScale = d.tailScale || 0.75;          // < 1 shortens the hanging tails
    const thick = d.bowThicken == null ? 2.2 : d.bowThicken;
    const kx = STRIP_W / 2, ky = frameTop;           // knot sits on the top edge of the first photo
    const bx = kx - knot[0] * bw, by = ky - knot[1] * bh;

    // 1) the drape, on its own layer
    const layer = document.createElement('canvas');
    layer.width = STRIP_W; layer.height = STRIP_H;
    const l = layer.getContext('2d');
    l.strokeStyle = d.ribbon; l.lineCap = 'round'; l.lineJoin = 'round';
    const lift = d.drapeLift == null ? 34 : d.drapeLift;
    const drape = (w, dy) => {
      l.lineWidth = w;
      l.beginPath(); l.moveTo(-14, ky - lift + dy);
      l.quadraticCurveTo(kx, ky + lift + dy, STRIP_W + 14, ky - lift + dy);
      l.stroke();
    };
    drape(19, 0);
    drape(15, 2.5);   // offset pass for a hand-drawn edge
    // 2) the bow: top part as drawn, tails squashed a little shorter
    const split = knot[1] + 0.07;                   // just below the knot
    const sh = Math.round(art.height * split);
    const topH = bh * split, tailH = (bh - topH) * tailScale;
    const t = document.createElement('canvas');
    t.width = Math.ceil(bw + thick * 2 + 2); t.height = Math.ceil(topH + tailH + thick * 2 + 2);
    const tx = t.getContext('2d');
    const stamp = (ox, oy) => {
      tx.drawImage(art, 0, 0, art.width, sh, thick + ox, thick + oy, bw, topH);
      tx.drawImage(art, 0, sh, art.width, art.height - sh, thick + ox, thick + oy + topH - 0.5, bw, tailH + 0.5);
    };
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; stamp(Math.cos(a) * thick, Math.sin(a) * thick); }
    stamp(0, 0);
    tx.globalCompositeOperation = 'source-in';
    tx.fillStyle = d.ribbon; tx.fillRect(0, 0, t.width, t.height);

    // 3) tuck the drape behind the loops: clear it inside the loops' openings
    //    (empty pixels the outside can't reach without crossing the ribbon)
    l.globalCompositeOperation = 'destination-out';
    l.drawImage(holes(t), bx - thick, by - thick);
    x.drawImage(layer, 0, 0);
    x.drawImage(t, bx - thick, by - thick);
  }

  function holes(c) {
    const w = c.width, h = c.height;
    const a = c.getContext('2d').getImageData(0, 0, w, h).data;
    const outside = new Uint8Array(w * h), stack = [];
    const push = (i) => { if (!outside[i] && a[i * 4 + 3] < 40) { outside[i] = 1; stack.push(i); } };
    for (let xx = 0; xx < w; xx++) { push(xx); push((h - 1) * w + xx); }
    for (let yy = 0; yy < h; yy++) { push(yy * w); push(yy * w + w - 1); }
    while (stack.length) {
      const i = stack.pop(), xx = i % w;
      if (xx > 0) push(i - 1);
      if (xx < w - 1) push(i + 1);
      if (i >= w) push(i - w);
      if (i < w * (h - 1)) push(i + w);
    }
    const m = document.createElement('canvas');
    m.width = w; m.height = h;
    const mx = m.getContext('2d'), img = mx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) if (!outside[i]) img.data[i * 4 + 3] = 255;
    mx.putImageData(img, 0, 0);
    return m;
  }

  /* Hand-painted ribbon + bow: open loops and wavy tails built from several soft,
     slightly offset brush passes plus thin light/dark streaks. Seeded, so every
     print looks the same. Drawn on its own layer, then placed on the strip. */
  function drawPaintedBow(x, d, bandBottom) {
    const H = 380, top = bandBottom - 200;
    const off = document.createElement('canvas');
    off.width = STRIP_W; off.height = H;
    const o = off.getContext('2d');
    const cx = STRIP_W / 2, cy = 190;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    const band = (c) => { c.moveTo(-10, cy + 1); c.bezierCurveTo(150, cy - 3, 450, cy + 3, STRIP_W + 10, cy - 1); };
    const loopL = (c) => { c.moveTo(cx - 16, cy - 8); c.bezierCurveTo(cx - 60, cy - 66, cx - 140, cy - 72, cx - 142, cy - 28); c.bezierCurveTo(cx - 144, cy + 10, cx - 76, cy + 16, cx - 16, cy + 6); };
    const loopR = (c) => { c.moveTo(cx + 16, cy - 8); c.bezierCurveTo(cx + 66, cy - 76, cx + 148, cy - 78, cx + 149, cy - 34); c.bezierCurveTo(cx + 150, cy + 8, cx + 78, cy + 16, cx + 16, cy + 6); };
    const tailL = (c) => { c.moveTo(cx - 10, cy + 10); c.bezierCurveTo(cx - 22, cy + 44, cx - 28, cy + 74, cx - 60, cy + 112); };
    const tailR = (c) => { c.moveTo(cx + 10, cy + 10); c.bezierCurveTo(cx + 28, cy + 40, cx + 50, cy + 60, cx + 54, cy + 88); c.bezierCurveTo(cx + 56, cy + 98, cx + 53, cy + 108, cx + 57, cy + 120); };

    const paint = (build, w) => {
      o.lineCap = 'butt'; o.lineJoin = 'round';
      for (let i = 0; i < 4; i++) {           // soft body
        o.save(); o.translate((rnd() - 0.5) * 2.4, (rnd() - 0.5) * 2.4);
        o.beginPath(); build(o);
        o.strokeStyle = d.ribbon; o.globalAlpha = 0.55; o.lineWidth = w * (0.86 + rnd() * 0.18); o.stroke();
        o.restore();
      }
      for (let i = 0; i < 10; i++) {          // brush streaks
        o.save(); const k = (rnd() - 0.5) * w * 0.5; o.translate(k * 0.35, k);
        o.beginPath(); build(o);
        o.strokeStyle = rnd() < 0.45 ? d.ribbonLight : d.ribbonShade;
        o.globalAlpha = 0.12 + rnd() * 0.16; o.lineWidth = 1.5 + rnd() * 3.5; o.stroke();
        o.restore();
      }
      o.globalAlpha = 1;
    };
    paint(band, 20);
    paint(tailL, 30);
    paint(tailR, 30);
    paint(loopL, 28);
    paint(loopR, 28);
    // knot
    o.save(); o.translate(cx, cy - 2); o.rotate(-0.06);
    for (let i = 0; i < 3; i++) {
      o.globalAlpha = 0.6; o.fillStyle = d.ribbon;
      o.beginPath(); o.roundRect(-21 + (rnd() - 0.5) * 2, -19 + (rnd() - 0.5) * 2, 42, 37, 7); o.fill();
    }
    for (let i = 0; i < 6; i++) {
      o.globalAlpha = 0.2 + rnd() * 0.2; o.strokeStyle = rnd() < 0.5 ? d.ribbonLight : d.ribbonShade; o.lineWidth = 1 + rnd() * 2;
      const yy = -14 + rnd() * 28; o.beginPath(); o.moveTo(-18, yy); o.lineTo(18, yy + (rnd() - 0.5) * 4); o.stroke();
    }
    o.restore();
    x.drawImage(off, 0, top);
  }

  /* Flat ribbon + bow (prints cleanly). One band runs edge to edge with its bottom
     on y = bandBottom; the bow sits in the middle with two short tails. */
  function drawBow(x, color, shade, bandBottom) {
    const cx = STRIP_W / 2, bh = 20, cy = bandBottom - bh / 2, S = 1.3;
    const shape = (pts, fill, curved) => {
      x.beginPath(); x.moveTo(pts[0], pts[1]);
      if (curved) for (let i = 2; i < pts.length; i += 6) x.bezierCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5]);
      else for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
      x.closePath(); x.fillStyle = fill; x.fill();
    };
    // the band
    x.fillStyle = color;
    x.fillRect(0, cy - bh / 2, STRIP_W, bh);

    x.save();
    x.translate(cx, cy);
    x.scale(S, S);
    // tails (behind the loops): single ribbons that fall and flare outward, with V-cut ends
    const tail = (d, fill) => {
      x.beginPath(); x.moveTo(d[0], d[1]);
      x.bezierCurveTo(d[2], d[3], d[4], d[5], d[6], d[7]);     // outer edge down to the tip
      x.lineTo(d[8], d[9]); x.lineTo(d[10], d[11]);            // V-cut
      x.bezierCurveTo(d[12], d[13], d[14], d[15], d[16], d[17]); // inner edge back up to the knot
      x.closePath(); x.fillStyle = fill; x.fill();
    };
    tail([-13, -2, -20, 26, -40, 54, -72, 72, -55, 75, -53, 96, -30, 68, -6, 36, 13, 8], color);
    tail([13, -2, 20, 28, 42, 56, 72, 76, 55, 78, 51, 98, 28, 70, 6, 36, -13, 8], color);
    // loops: one on each side
    shape([-6, -2, -32, -48, -88, -50, -86, -18, -84, 8, -40, 10, -6, 6], color, true);
    shape([6, -2, 32, -48, 88, -50, 86, -18, 84, 8, 40, 10, 6, 6], color, true);
    // inner fold of each loop, one shade darker
    shape([-8, 0, -32, -30, -66, -34, -70, -19, -53, -23, -30, -15, -8, 4], shade, true);
    shape([8, 0, 32, -30, 66, -34, 70, -19, 53, -23, 30, -15, 8, 4], shade, true);
    // knot
    x.fillStyle = shade;
    x.beginPath(); x.ellipse(0, 0, 14, 15, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = color;
    x.beginPath(); x.ellipse(0, -1, 11, 12, 0, 0, Math.PI * 2); x.fill();
    x.restore();
  }

  function spaced(x, text, cx, y, spacing) {
    const chars = [...text];
    const widths = chars.map((c) => x.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let px = cx - total / 2;
    x.textAlign = 'left';
    chars.forEach((c, i) => { x.fillText(c, px, y); px += widths[i] + spacing; });
  }

  /* One 2x6 strip from three square photo canvases. */
  /* Headline + year, drawn on their own layer so patterns can keep a small gap around the letters. */
  function drawFooterText(x, design, FRAME_W, footTop, footH, boxTop, boxH) {
    x.fillStyle = design.text;
    x.textBaseline = 'alphabetic';
    // a "/" or line break in the headline splits it onto two lines
    const lines = String(design.headline || CONFIG.headline).split(/\s*(?:\n|\/)\s*/).filter(Boolean);
    const widest = (sz) => { x.font = `${sz}px ${SCRIPT}`; return Math.max(...lines.map((l) => x.measureText(l).width)); };
    x.textAlign = 'center';
    let yearY;
    if (lines.length > 1) {
      // two centred lines, tucked up under the photos, year near the bottom
      if (design.label) {
        // inside the box: a little smaller, evenly padded
        let size = footH >= 260 ? 86 : 72;
        while (widest(size) > FRAME_W - 40 && size > 40) size -= 2;
        x.font = `${size}px ${SCRIPT}`;
        const y1 = boxTop + size * 0.98, y2 = y1 + size * 1.0;
        x.fillText(lines[0], STRIP_W / 2, y1);
        x.fillText(lines[1], STRIP_W / 2, y2);
        yearY = Math.min(boxTop + boxH - 22, STRIP_H - PRINT_SAFE, y2 + 50);
      } else {
        // Borderless 4x6 printing trims ~1/8 in off every edge, so everything stays at least
        // PRINT_SAFE px (1/4 in at 300 dpi) above the bottom; the headline size fits that space.
        const yearBase = STRIP_H - PRINT_SAFE;
        let size = Math.min(104, Math.floor((yearBase - 48 - footTop) / 1.74));
        while (widest(size) > FRAME_W - 20 && size > 40) size -= 2;
        x.font = `${size}px ${SCRIPT}`;
        const y1 = footTop + size * 0.88, y2 = y1 + size * 0.86;
        x.fillText(lines[0], STRIP_W / 2, y1);
        x.fillText(lines[1], STRIP_W / 2, y2);
        yearY = Math.min(yearBase, y2 + 48);
      }
    } else {
      let size = 92;
      while (widest(size) > FRAME_W - 40 && size > 40) size -= 2;
      x.font = `${size}px ${SCRIPT}`;
      x.fillText(lines[0] || '', STRIP_W / 2, footTop + footH * 0.52);
      yearY = Math.min(STRIP_H - PRINT_SAFE, footTop + footH * 0.82);
    }
    x.font = `600 34px ${NUMS}`;
    spaced(x, CONFIG.year, STRIP_W / 2, yearY, 12);
  }

  /* opts.shiftX moves everything but the base colour sideways (used to centre each strip on its
     cut piece of paper when the printer trims one edge more than the other). */
  function strip(photos, design, opts) {
    const shiftX = (opts && opts.shiftX) || 0;
    const c = document.createElement('canvas');
    c.width = STRIP_W; c.height = STRIP_H;
    const x = c.getContext('2d');

    // frame size (photos stay 450 px; the frame around and between them is `g` px)
    const g = design.borderWidth == null ? GAP : design.borderWidth;
    const FRAME_W = PHOTO + g * 2, FRAME_H = PHOTO * 3 + g * 4, FRAME_X = (STRIP_W - FRAME_W) / 2;

    // footer geometry + the headline/year layer (drawn onto the strip near the end)
    const footTop = TOP + FRAME_H, footH = STRIP_H - footTop;
    const boxTop = footTop + 16, boxH = footH - 32;
    const textLayer = document.createElement('canvas');
    textLayer.width = STRIP_W; textLayer.height = STRIP_H;
    drawFooterText(textLayer.getContext('2d'), design, FRAME_W, footTop, footH, boxTop, boxH);

    x.fillStyle = design.background;
    x.fillRect(0, 0, STRIP_W, STRIP_H);
    x.save();
    x.translate(shiftX, 0);
    if (design.plaid) drawPlaid(x, design.plaid);
    if (design.lights) drawLights(x);
    if (design.pattern) drawPattern(x, design, textLayer);
    if (design.stripe) {
      // Stripes are centred on the strip and sized so the frame's left and right edges
      // land in the middle of a stripe, never on a stripe edge (which looks uneven).
      const half = FRAME_W / 2;
      const w = half / Math.max(1, Math.round(half / (design.stripeWidth || 30)));
      const cx = STRIP_W / 2, k0 = Math.ceil(cx / w / 2) * 2 + 2;
      x.fillStyle = design.stripe;
      for (let k = -k0; k <= k0; k += 2) x.fillRect(cx + k * w - w / 2, 0, w, STRIP_H);
    }

    // frame + photos
    x.fillStyle = design.border;
    x.fillRect(FRAME_X, TOP, FRAME_W, FRAME_H);
    photos.forEach((p, i) => {
      x.drawImage(p, FRAME_X + g, TOP + g + i * (PHOTO + g), PHOTO, PHOTO);
    });

    // optional ribbon + bow resting on the top edge of the frame
    if (design.stickers) design.stickers.forEach((st) => drawSticker(x, st));
    if (design.ribbon) {
      if (design.bowImage) drawArtBow(x, design, TOP);
      else if (design.bowStyle === 'painted') drawPaintedBow(x, design, TOP + g);
      else drawBow(x, design.ribbon, design.ribbonShade || design.ribbon, TOP + g);
    }

    // optional box behind the text, as wide as the frame
    if (design.label) {
      x.fillStyle = design.label;
      x.fillRect(FRAME_X, boxTop, FRAME_W, boxH);
    }
    x.drawImage(textLayer, 0, 0);
    x.restore();
    return c;
  }

  /* 4x6 sheet with two identical strips and a cut line. */
  function stripSheet(photos, design) {
    return pairSheet({ photos, design }, { photos, design });
  }

  /* 4x6 sheet with two different strips side by side ({ photos, design } each) and a cut line. */
  // Borderless printing trims the paper's left and right edges unevenly (CONFIG.printTrim), so
  // the sheet is laid out inside the part that actually prints: the cut line sits in the middle
  // of that area and each strip is centred on its half, so both pieces come out identical.
  function printableArea() {
    const t = CONFIG.printTrim || { left: 0, right: 0 };
    const half = Math.round((SHEET_W - t.left - t.right) / 2);
    return { left: t.left, right: SHEET_W - t.right, cut: t.left + half, half };
  }

  function pairSheet(left, right) {
    const a = strip(left.photos, left.design);
    const b = right === left ? a : strip(right.photos, right.design);
    const P = printableArea();
    const ax = Math.round(P.left + P.half / 2 - STRIP_W / 2);
    const bx = Math.round(P.cut + P.half / 2 - STRIP_W / 2);
    const c = document.createElement('canvas');
    c.width = SHEET_W; c.height = SHEET_H;
    const x = c.getContext('2d');
    // base colours under everything (covers the slivers past each strip, which get trimmed anyway)
    x.fillStyle = left.design.background; x.fillRect(0, 0, P.cut, SHEET_H);
    x.fillStyle = right.design.background; x.fillRect(P.cut, 0, SHEET_W - P.cut, SHEET_H);
    x.save(); x.beginPath(); x.rect(0, 0, P.cut, SHEET_H); x.clip(); x.drawImage(a, ax, 0); x.restore();
    x.save(); x.beginPath(); x.rect(P.cut, 0, SHEET_W - P.cut, SHEET_H); x.clip(); x.drawImage(b, bx, 0); x.restore();
    x.strokeStyle = 'rgba(120,120,120,0.85)';
    x.lineWidth = 2;
    x.setLineDash([14, 10]);
    x.beginPath(); x.moveTo(P.cut, 0); x.lineTo(P.cut, SHEET_H); x.stroke();
    return c;
  }

  /* What the sheet looks like once printed: the trimmed left and right edges removed. */
  function asPrinted(sheet) {
    const P = printableArea();
    const c = document.createElement('canvas');
    c.width = P.right - P.left; c.height = sheet.height;
    c.getContext('2d').drawImage(sheet, -P.left, 0);
    return c;
  }

  /* 4x6 sheet with two square photos (no border) and corner cut marks. */
  function squareSheet(photo) {
    const S = Math.round(Math.min(CONFIG.squareSizeInches * DPI, SHEET_W - 120, (SHEET_H - 180) / 2));
    const gap = Math.min(180, SHEET_H - 2 * S - 60);
    const c = document.createElement('canvas');
    c.width = SHEET_W; c.height = SHEET_H;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, SHEET_W, SHEET_H);
    const left = (SHEET_W - S) / 2, top = (SHEET_H - (2 * S + gap)) / 2;
    const off = 10, len = 40;
    x.strokeStyle = '#555'; x.lineWidth = 2;
    [top, top + S + gap].forEach((y) => {
      x.drawImage(photo, left, y, S, S);
      [[left, y], [left + S, y], [left, y + S], [left + S, y + S]].forEach(([px, py]) => {
        const sx = px === left ? -1 : 1, sy = py === y ? -1 : 1;
        x.beginPath();
        x.moveTo(px + sx * off, py); x.lineTo(px + sx * (off + len), py);           // horizontal mark
        x.moveTo(px, py + sy * off); x.lineTo(px, py + sy * (off + len));           // vertical mark
        x.stroke();
      });
    });
    return c;
  }

  return { strip, stripSheet, pairSheet, squareSheet, asPrinted, fontsReady };
})();
