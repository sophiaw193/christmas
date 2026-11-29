/* Home screen: paints the flat graphic art (curtains, wood).
   Only paints while the home screen is visible (a hidden screen measures 0x0, which
   would leave the curtains as a flat smear); Home.refresh() repaints when it's shown again. */
const Home = (() => {
  function fit(cv, maxScale) {
    const r = cv.getBoundingClientRect();
    const s = Math.min(window.devicePixelRatio || 1, maxScale);
    cv.width = Math.max(1, Math.round(r.width * s));
    cv.height = Math.max(1, Math.round(r.height * s));
    return s;
  }

  const ease = (x) => x * x * (3 - 2 * x);
  // width of a curtain tied back at 66% of its height
  const TIE = 0.66;
  const tied = (t) => (t < TIE ? 1 - 0.64 * ease(t / TIE) : 0.36 + 0.3 * (1 - Math.pow(1 - (t - TIE) / (1 - TIE), 2)));

  let painted = '';   // size the art was last painted at
  function paint() {
    const home = document.getElementById('home');
    if (!home.classList.contains('active') || !home.offsetWidth) return;   // hidden: paint later
    const size = home.offsetWidth + 'x' + home.offsetHeight;
    if (size === painted) return;
    painted = size;
    document.querySelectorAll('canvas.curtain').forEach((cv) => {
      fit(cv, 2);
      const right = cv.dataset.side === 'right';
      Art.flatCurtain(cv, {
        folds: 3.5, phase: right ? 2.2 : 0.4,
        profile: right ? (t) => [1 - tied(t), 1] : (t) => [0, tied(t)],
      });
    });

    document.querySelectorAll('canvas.wood').forEach((cv, i) => {
      Art.flatWood(cv, { seed: 5 + i * 13, scale: fit(cv, 2), base: '#4e2e1b' });
    });
  }

  let resizeT;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(paint, 200); });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(paint);
  return { refresh: paint };
})();
