/* The photobooth flow:
   home → instructions → curtain opens → countdown + flash per shot → review
   → (strip) choose design → print → "printing" → home.
   On "Ready to print" a strip prints twice; "Change second frame" gives the right-hand copy
   (same photos) a different frame.
   Idle for CONFIG.idleSeconds anywhere except home / printing / mid-capture → home. */
(() => {
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const state = {
    screen: 'home',
    mode: 'strip',
    photos: [],
    design: 0,
    second: null,     // frame for the right-hand strip, if the guest changed it (same photos)
    pickingSecond: false,
    capturing: false,
    seq: 0,
    lastActivity: Date.now(),
    sharing: false,
  };

  /* ---------- screens ---------- */
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    state.screen = id;
    activity();
    if (id === 'home') Home.refresh();   // redraw the curtains if the screen size changed while away
  }

  function goHome() {
    state.seq++;                       // aborts any running capture
    state.capturing = false;
    Camera.stop($('video'));
    state.photos = [];
    state.second = null;
    state.pickingSecond = false;
    clearFiles();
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
    $('count').textContent = '';
    $('viewfinder').classList.remove('frozen');
  }

  function openBooth(mode) {
    state.mode = mode;
    state.photos = [];
    resetStage();
    $('instrTitle').textContent = mode === 'strip' ? 'Photo Strip' : 'Square';
    $('instrText').innerHTML = mode === 'strip'
      ? '<span class="num">3</span> photos'
      : '<span class="num">1</span> photo';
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

  async function runShots(token) {
    const n = state.mode === 'strip' ? 3 : 1;
    const alive = () => token === state.seq;
    state.capturing = true;
    state.photos = [];

    for (let i = 0; i < n; i++) {
      $('viewfinder').classList.remove('frozen');
      await wait(1100);
      if (!alive()) return;

      const secs = i === 0 ? CONFIG.countdownSeconds : (CONFIG.nextCountdownSeconds || CONFIG.countdownSeconds);
      for (let k = secs; k >= 1; k--) {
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
      $('freeze').src = photo.toDataURL('image/jpeg', 0.85);
      $('viewfinder').classList.add('frozen');

      if (i < n - 1) {
        await wait(1200);           // show the shot for a moment, then on to the next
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
    $('reviewShare').classList.toggle('strip-mode', state.mode === 'strip');
    if (state.mode === 'square') {
      prepareSheet(Render.squareSheet(state.photos[0]));
      prepareShare(state.photos[0], 'christmas-photo.jpg');
    }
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
      const bg = d.lights
        ? `radial-gradient(circle at 30% 35%, #d7262b 0 9%, transparent 10%), radial-gradient(circle at 68% 40%, #f3c316 0 9%, transparent 10%), radial-gradient(circle at 45% 70%, #1f5fc0 0 9%, transparent 10%), ${d.background}`
        : d.plaid
        ? `repeating-linear-gradient(90deg, rgba(122,18,21,.6) 0 22%, transparent 22% 50%), repeating-linear-gradient(0deg, rgba(122,18,21,.6) 0 22%, transparent 22% 50%), ${d.background}`
        : d.stripe
          ? `repeating-linear-gradient(90deg, ${d.stripe} 0 20%, ${d.background} 20% 40%)`
          : d.pattern
            ? `radial-gradient(circle at 32% 34%, ${d.patternColor} 0 11%, transparent 12%), radial-gradient(circle at 66% 62%, ${d.patternColor} 0 11%, transparent 12%), radial-gradient(circle at 30% 76%, ${d.patternColor} 0 7%, transparent 8%), ${d.background}`
            : d.background;
      b.innerHTML = `<span class="swatch" style="background:${bg};border-color:${d.border}"></span><span class="dname"></span>`;
      b.querySelector('.dname').textContent = d.name;
      b.addEventListener('click', () => selectDesign(i));
      list.appendChild(b);
    });
  }

  // The sheet: the same strip twice, or the left strip in the first frame and the right
  // strip (same photos) in the second frame.
  function buildSheet() {
    const left = { photos: state.photos, design: CONFIG.designs[state.design] };
    return state.second == null || state.second === state.design
      ? Render.stripSheet(left.photos, left.design)
      : Render.pairSheet(left, { photos: state.photos, design: CONFIG.designs[state.second] });
  }

  function selectDesign(i) {
    if (state.pickingSecond) state.second = i; else state.design = i;
    document.querySelectorAll('.design-opt').forEach((b, j) => b.classList.toggle('selected', j === i));
    const s = Render.strip(state.photos, CONFIG.designs[i]);
    const sheet = buildSheet();
    // picking the second frame shows the whole sheet, so both strips are seen together
    const shown = state.pickingSecond ? Render.asPrinted(sheet) : s;
    const pv = $('stripPreview');
    pv.classList.toggle('sheet', state.pickingSecond);
    pv.width = shown.width; pv.height = shown.height;
    pv.getContext('2d').drawImage(shown, 0, 0);
    prepareSheet(sheet);
    prepareShare(s, 'christmas-photo-strip.jpg');
  }

  async function showDesign(second) {
    await Render.fontsReady();
    state.pickingSecond = !!second;
    show('design');
    selectDesign(second ? (state.second == null ? state.design : state.second) : state.design);
  }

  /* ---------- files for the share sheet ---------- */
  // Images are turned into files ahead of time so the share sheet opens straight from the tap.
  //   files.sheet = the 4x6 print sheet   files.photo = the single strip / square to text
  const files = { sheet: null, photo: null }, ready = {}, tokens = { sheet: 0, photo: 0 };
  function makeFile(slot, canvas, name) {
    files[slot] = null;
    const token = ++tokens[slot];
    ready[slot] = new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (token === tokens[slot] && blob) files[slot] = new File([blob], name, { type: 'image/jpeg' });
        resolve();
      }, 'image/jpeg', 0.95);
    });
  }
  function clearFiles() { files.sheet = files.photo = null; tokens.sheet++; tokens.photo++; }

  function canShareFiles() {
    try {
      return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }));
    } catch (e) { return false; }
  }
  const SHARE_OK = canShareFiles();

  // Briefly swap a button's label to tell the guest what happened.
  function say(btn, text) {
    if (!btn) return;
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = text;
    clearTimeout(btn._sayT);
    btn._sayT = setTimeout(() => { btn.textContent = btn.dataset.label; }, 2500);
  }

  // Open the iPad share sheet with one of the prepared files. Resolves true if the guest
  // picked something (Print, Messages, AirDrop…), false if they closed it or it failed.
  async function openShareSheet(slot, btn) {
    if (state.sharing) return false;
    state.sharing = true;
    if (!files[slot] && ready[slot]) await Promise.race([ready[slot], wait(1500)]);
    let ok = false;
    if (!files[slot]) {
      say(btn, 'One moment…');
    } else {
      try {
        await navigator.share({ files: [files[slot]] });
        ok = true;
      } catch (e) {
        // AbortError = the guest just closed the share sheet
        if (!e || e.name !== 'AbortError') { console.warn('share failed', e); say(btn, "Couldn't open — tap again"); }
      }
    }
    state.sharing = false;
    activity();
    return ok;
  }

  /* ---------- printing ---------- */
  // Print opens the share sheet with the finished 4x6 sheet; the guest taps "Print".
  // (iPad ignores window.print() in Home Screen web apps, so the share sheet is the reliable route.)
  function prepareSheet(canvas) {
    makeFile('sheet', canvas, 'christmas-print-4x6.jpg');
    const url = canvas.toDataURL('image/jpeg', 0.95);
    $('printImg').src = url;   // for the computer fallback below
    // the preview on the "Ready to print" screen shows the sheet as it prints (edges trimmed)
    $('ppImg').src = Render.asPrinted(canvas).toDataURL('image/jpeg', 0.9);
  }

  // Print shows a preview of the 4x6 sheet with step-by-step instructions first.
  let previewFrom = 'review';
  function showPrintPreview() {
    previewFrom = state.screen;
    // strips go back to the design picker to change the frame; squares go back to their review
    $('ppBack').textContent = previewFrom === 'design' ? 'Change frame' : 'Back';
    // a strip prints twice; the right-hand copy can get a different frame
    $('ppSecond').hidden = state.mode !== 'strip';
    show('printPreview');
  }

  // After printing, the booth stays on "Your photo is printing" until someone taps Start over.
  async function print(btn) {
    if (!SHARE_OK) {               // computers without file sharing: use the browser's print dialog
      window.print();
      show('printing');
      return;
    }
    if (await openShareSheet('sheet', btn)) show('printing');
  }

  /* ---------- send to my phone (share sheet → Messages / AirDrop) ---------- */
  function prepareShare(canvas, name) { makeFile('photo', canvas, name); }
  function share(btn) { return openShareSheet('photo', btn); }

  /* ---------- idle → home ---------- */
  function activity() { state.lastActivity = Date.now(); }
  setInterval(() => {
    // never time out once a guest is printing (or about to)
    const exempt = state.screen === 'home' || state.screen === 'printPreview' || state.screen === 'printing' || state.capturing || state.sharing;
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
  $('reviewNext').addEventListener('click', () => (state.mode === 'strip' ? showDesign() : showPrintPreview()));
  // Back from picking the second frame returns to the print screen; otherwise to the photos
  $('designBack').addEventListener('click', () => (state.pickingSecond ? showPrintPreview() : show('review')));
  $('printStripBtn').addEventListener('click', showPrintPreview);
  // Change frame = the first (left) strip's frame; Change second frame = the right strip's
  $('ppBack').addEventListener('click', () => (previewFrom === 'design' ? showDesign(false) : show(previewFrom)));
  $('ppSecond').addEventListener('click', () => showDesign(true));
  document.querySelectorAll('.start-over').forEach((b) => b.addEventListener('click', goHome));
  $('ppPrint').addEventListener('click', (e) => print(e.currentTarget));
  // numbers in the instructions use the even-height number font
  const nums = (t) => String(t).replace(/[&<>]/g, '').replace(/\d+/g, '<span class="num">$&</span>');
  $('ppPrinter').innerHTML = nums(CONFIG.printerName);
  $('ppPaper').innerHTML = nums(CONFIG.paperSize);
  $('doneBtn').addEventListener('click', goHome);
  document.querySelectorAll('.share-btn').forEach((b) => b.addEventListener('click', () => share(b)));
  document.body.classList.toggle('can-share', SHARE_OK);

  buildDesignList();
  Render.fontsReady();
  window.addEventListener('resize', () => { if (curtainsPainted) paintCurtains(); });
})();
