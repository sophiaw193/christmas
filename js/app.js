/* The photobooth flow:
   home → instructions → curtain opens → countdown + flash per shot → review
   → (strip) choose design → print → "printing" → home.
   Idle for CONFIG.idleSeconds anywhere except home / printing / mid-capture → home. */
(() => {
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const state = {
    screen: 'home',
    mode: 'strip',
    photos: [],
    design: 0,
    capturing: false,
    seq: 0,
    lastActivity: Date.now(),
    printTimer: null,
  };

  /* ---------- screens ---------- */
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    state.screen = id;
    activity();
  }

  function goHome() {
    state.seq++;                       // aborts any running capture
    state.capturing = false;
    clearTimeout(state.printTimer);
    Camera.stop($('video'));
    state.photos = [];
    $('reviewPhotos').innerHTML = '';
    $('freeze').removeAttribute('src');
    $('viewfinder').classList.remove('frozen');
    const sp = $('stripPreview');
    sp.width = sp.height = 1;
    show('home');
  }

  /* ---------- booth: instructions + curtain ---------- */
  let curtainsPainted = false;
  function paintCurtains() {
    const stage = $('stage');
    const s = Math.min(window.devicePixelRatio || 1, 2);
    document.querySelectorAll('.curtains .half').forEach((cv) => {
      cv.width = Math.round(stage.clientWidth * 0.51 * s);
      cv.height = Math.round(stage.clientHeight * s);
      Art.flatCurtain(cv, { folds: 5, phase: cv.classList.contains('right') ? 2.2 : 0.4 });
    });
    curtainsPainted = true;
  }

  function resetStage() {
    $('shotLabel').textContent = '';
    $('dots').innerHTML = '';
    $('count').textContent = '';
    $('hint').style.visibility = 'hidden';
    $('viewfinder').classList.remove('frozen');
  }

  function openBooth(mode) {
    state.mode = mode;
    state.photos = [];
    resetStage();
    $('instrTitle').textContent = mode === 'strip' ? 'Photo Strip' : 'Square';
    $('instrText').textContent = mode === 'strip'
      ? '3 photos will be taken. Strike a new pose for each one. Watch the countdown and look at the camera.'
      : '1 photo will be taken. Center yourself in the square.';
    $('curtains').classList.remove('open');
    $('instructions').classList.remove('hide');
    $('cameraError').hidden = true;
    show('booth');
    if (!curtainsPainted) paintCurtains();
  }

  async function start() {
    $('instructions').classList.add('hide');
    const token = ++state.seq;
    state.capturing = true;
    try {
      await Camera.start($('video'));
    } catch (e) {
      state.capturing = false;
      $('cameraError').hidden = false;
      return;
    }
    if (token !== state.seq) return;
    $('curtains').classList.add('open');
    await wait(1500);
    runShots(token);
  }

  /* ---------- the shots ---------- */
  function flash() {
    const f = $('flicker');
    if (f.animate) {
      f.animate([{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: 650, easing: 'ease-out' });
    } else {
      f.style.opacity = 1;
      setTimeout(() => { f.style.opacity = 0; }, 250);
    }
  }

  function tick(n) {
    const c = $('count');
    c.textContent = n;
    c.classList.remove('tick');
    void c.offsetWidth;
    c.classList.add('tick');
  }

  function setDots(n, done) {
    $('dots').innerHTML = n > 1 ? Array.from({ length: n }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('') : '';
  }

  async function runShots(token) {
    const n = state.mode === 'strip' ? 3 : 1;
    const alive = () => token === state.seq;
    state.capturing = true;
    state.photos = [];
    $('hint').style.visibility = 'visible';

    for (let i = 0; i < n; i++) {
      $('viewfinder').classList.remove('frozen');
      $('shotLabel').textContent = n > 1 ? `Photo ${i + 1} of ${n}` : 'Center yourself in the square';
      $('hint').textContent = 'Look at the camera';
      setDots(n, i);
      await wait(1100);
      if (!alive()) return;

      for (let k = CONFIG.countdownSeconds; k >= 1; k--) {
        tick(k);
        Sound.chime(k === 1);
        await wait(1000);
        if (!alive()) return;
      }
      $('count').textContent = '';

      const photo = Camera.capture($('video'), CONFIG.mirrorPhotos);
      flash();
      Sound.shutter();
      state.photos.push(photo);
      setDots(n, i + 1);
      $('freeze').src = photo.toDataURL('image/jpeg', 0.85);
      $('viewfinder').classList.add('frozen');

      if (i < n - 1) {
        await wait(1000);
        if (!alive()) return;
        $('viewfinder').classList.remove('frozen');
        $('shotLabel').textContent = 'Strike a new pose!';
        $('hint').textContent = `Photo ${i + 2} is next`;
        await wait(Math.max(0, CONFIG.pauseBetweenShotsSeconds * 1000 - 1100));
        if (!alive()) return;
      }
    }
    await wait(1200);
    if (!alive()) return;
    state.capturing = false;
    showReview();
  }

  /* ---------- review ---------- */
  function copyCanvas(src) {
    const c = document.createElement('canvas');
    c.width = c.height = 600;
    c.getContext('2d').drawImage(src, 0, 0, 600, 600);
    return c;
  }

  function showReview() {
    const box = $('reviewPhotos');
    box.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = state.mode === 'strip' ? 'stack' : 'single';
    state.photos.forEach((p) => wrap.appendChild(copyCanvas(p)));
    box.appendChild(wrap);
    $('reviewNext').textContent = state.mode === 'strip' ? 'Choose a design' : 'Print';
    $('reviewTitle').textContent = state.mode === 'strip' ? 'Your photos' : 'Your photo';
    if (state.mode === 'square') prepareSheet(Render.squareSheet(state.photos[0]));
    show('review');
  }

  function retake() {
    resetStage();
    $('instructions').classList.add('hide');
    $('curtains').classList.add('open');
    show('booth');
    const token = ++state.seq;
    Camera.start($('video')).then(() => runShots(token)).catch(() => { $('cameraError').hidden = false; });
  }

  /* ---------- design picker ---------- */
  function buildDesignList() {
    const list = $('designList');
    list.innerHTML = '';
    CONFIG.designs.forEach((d, i) => {
      const b = document.createElement('button');
      b.className = 'design-opt';
      const bg = d.stripe
        ? `repeating-linear-gradient(90deg, ${d.stripe} 0 20%, ${d.background} 20% 40%)`
        : d.background;
      b.innerHTML = `<span class="swatch" style="background:${bg};border-color:${d.border}"></span><span class="dname"></span>`;
      b.querySelector('.dname').textContent = d.name;
      b.addEventListener('click', () => selectDesign(i));
      list.appendChild(b);
    });
  }

  function selectDesign(i) {
    state.design = i;
    document.querySelectorAll('.design-opt').forEach((b, j) => b.classList.toggle('selected', j === i));
    const d = CONFIG.designs[i];
    const s = Render.strip(state.photos, d);
    const pv = $('stripPreview');
    pv.width = s.width; pv.height = s.height;
    pv.getContext('2d').drawImage(s, 0, 0);
    prepareSheet(Render.stripSheet(state.photos, d));
  }

  async function showDesign() {
    await Render.fontsReady();
    show('design');
    selectDesign(state.design);
  }

  /* ---------- printing ---------- */
  // The sheet is ready before Print is tapped, so window.print() runs straight from the tap.
  function prepareSheet(canvas) {
    $('printImg').src = canvas.toDataURL('image/jpeg', 0.95);
  }

  function print() {
    window.print();
    show('printing');
    clearTimeout(state.printTimer);
    // fallback in case the browser never reports that printing finished
    state.printTimer = setTimeout(goHome, 90000);
  }

  window.addEventListener('afterprint', () => {
    if (state.screen !== 'printing') return;
    clearTimeout(state.printTimer);
    state.printTimer = setTimeout(goHome, CONFIG.printingScreenSeconds * 1000);
  });

  /* ---------- idle → home ---------- */
  function activity() { state.lastActivity = Date.now(); }
  setInterval(() => {
    const exempt = state.screen === 'home' || state.screen === 'printing' || state.capturing;
    if (exempt) { activity(); return; }
    if (Date.now() - state.lastActivity > CONFIG.idleSeconds * 1000) goHome();
  }, 1000);

  /* ---------- keep the screen awake ---------- */
  let lock = null;
  async function keepAwake() {
    try {
      if (lock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } catch (e) { lock = null; }
  }
  document.addEventListener('visibilitychange', keepAwake);
  keepAwake();

  /* ---------- touch handling ---------- */
  document.addEventListener('pointerdown', () => { Sound.unlock(); keepAwake(); activity(); }, { capture: true });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------- wire up ---------- */
  document.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => openBooth(b.dataset.mode)));
  document.querySelectorAll('[data-go="home"]').forEach((b) => b.addEventListener('click', goHome));
  $('startBtn').addEventListener('click', start);
  $('retakeBtn').addEventListener('click', retake);
  $('reviewNext').addEventListener('click', () => (state.mode === 'strip' ? showDesign() : print()));
  $('designBack').addEventListener('click', () => show('review'));
  $('printStripBtn').addEventListener('click', print);
  $('doneBtn').addEventListener('click', goHome);

  buildDesignList();
  Render.fontsReady();
  window.addEventListener('resize', () => { if (curtainsPainted) paintCurtains(); });
})();
