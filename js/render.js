/* Builds the print images at 300 dpi.
   Strip:  600 x 1800 (2x6 in). Sheet: two strips side by side on 1200 x 1800 (4x6 in).
   Square: N x N inches, two copies with cut marks on a 4x6 sheet. */
const Render = (() => {
  const DPI = 300;
  const SHEET_W = 4 * DPI, SHEET_H = 6 * DPI;
  const STRIP_W = 600, STRIP_H = 1800;
  const TOP = 150, PHOTO = 450, GAP = 18;
  const FRAME_W = PHOTO + GAP * 2;                 // 486
  const FRAME_H = PHOTO * 3 + GAP * 4;             // 1422
  const FRAME_X = (STRIP_W - FRAME_W) / 2;         // 57

  const SCRIPT = '"Pinyon Script", "Snell Roundhand", cursive';
  const NUMS = '"Cormorant Infant", "Cormorant Garamond", Georgia, serif'; // even-height numbers

  function fontsReady() {
    if (!document.fonts) return Promise.resolve();
    return Promise.all([
      document.fonts.load(`100px ${SCRIPT}`),
      document.fonts.load(`600 40px ${NUMS}`),
    ]).catch(() => {});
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
  function strip(photos, design) {
    const c = document.createElement('canvas');
    c.width = STRIP_W; c.height = STRIP_H;
    const x = c.getContext('2d');

    x.fillStyle = design.background;
    x.fillRect(0, 0, STRIP_W, STRIP_H);
    if (design.stripe) {
      x.fillStyle = design.stripe;
      const w = design.stripeWidth || 30;
      for (let sx = 0; sx < STRIP_W; sx += w * 2) x.fillRect(sx, 0, w, STRIP_H);
    }

    // hole-punch guide, centred 75 px from the top
    x.strokeStyle = design.text;
    x.globalAlpha = 0.55;
    x.lineWidth = 2;
    x.beginPath(); x.arc(STRIP_W / 2, 75, 12, 0, Math.PI * 2); x.stroke();
    x.globalAlpha = 1;

    // frame + photos
    x.fillStyle = design.border;
    x.fillRect(FRAME_X, TOP, FRAME_W, FRAME_H);
    photos.forEach((p, i) => {
      x.drawImage(p, FRAME_X + GAP, TOP + GAP + i * (PHOTO + GAP), PHOTO, PHOTO);
    });

    // footer: headline + year
    const footTop = TOP + FRAME_H;            // 1572
    if (design.label) {
      x.fillStyle = design.label;
      x.fillRect(FRAME_X, footTop + 14, FRAME_W, STRIP_H - footTop - 28);
      x.strokeStyle = design.border; x.lineWidth = 4;
      x.strokeRect(FRAME_X + 2, footTop + 16, FRAME_W - 4, STRIP_H - footTop - 32);
    }
    x.fillStyle = design.text;
    x.textBaseline = 'alphabetic';
    const headline = design.headline || CONFIG.headline;
    let size = 92;
    x.font = `${size}px ${SCRIPT}`;
    while (x.measureText(headline).width > FRAME_W - 40 && size > 40) {
      size -= 2; x.font = `${size}px ${SCRIPT}`;
    }
    x.textAlign = 'center';
    x.fillText(headline, STRIP_W / 2, footTop + 118);
    x.font = `600 34px ${NUMS}`;
    spaced(x, CONFIG.year, STRIP_W / 2, footTop + 186, 12);
    return c;
  }

  /* 4x6 sheet with two identical strips and a cut line. */
  function stripSheet(photos, design) {
    const s = strip(photos, design);
    const c = document.createElement('canvas');
    c.width = SHEET_W; c.height = SHEET_H;
    const x = c.getContext('2d');
    x.drawImage(s, 0, 0);
    x.drawImage(s, STRIP_W, 0);
    x.strokeStyle = 'rgba(120,120,120,0.85)';
    x.lineWidth = 2;
    x.setLineDash([14, 10]);
    x.beginPath(); x.moveTo(STRIP_W, 0); x.lineTo(STRIP_W, SHEET_H); x.stroke();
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

  return { strip, stripSheet, squareSheet, fontsReady };
})();
