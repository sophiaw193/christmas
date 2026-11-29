/* Front camera: start/stop the stream and grab square black-and-white frames.
   Photos live only in memory and are never uploaded or saved.
   Add ?demo to the URL to use a fake camera (for testing on a computer). */
const Camera = (() => {
  let stream = null;
  const DEMO = new URLSearchParams(location.search).has('demo');

  function demoStream() {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1440;
    const x = c.getContext('2d');
    let t0 = performance.now();
    (function draw() {
      const t = (performance.now() - t0) / 1000;
      const g = x.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, '#8a7a6a'); g.addColorStop(1, '#2c2a2e');
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
      // a "person" that sways so poses look different
      const cx = c.width / 2 + Math.sin(t * 0.9) * 120;
      x.fillStyle = '#d8c2a8';
      x.beginPath(); x.arc(cx, 600, 170, 0, 7); x.fill();
      x.fillStyle = '#5a2030';
      x.beginPath(); x.ellipse(cx, 1180, 360, 330, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#222';
      x.beginPath(); x.arc(cx - 60, 580, 16, 0, 7); x.arc(cx + 60, 580, 16, 0, 7); x.fill();
      x.strokeStyle = '#222'; x.lineWidth = 10;
      x.beginPath(); x.arc(cx, 650, 70, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
      x.fillStyle = '#fff'; x.font = '60px sans-serif'; x.fillText('DEMO ' + t.toFixed(1), 40, 90);
      requestAnimationFrame(draw);
    })();
    return c.captureStream(30);
  }

  async function start(video) {
    if (stream) { video.srcObject = stream; await video.play().catch(() => {}); return; }
    if (DEMO) {
      stream = demoStream();
    } else {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('unsupported');
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1920 } },
      });
    }
    video.srcObject = stream;
    await video.play().catch(() => {});
    if (!video.videoWidth) {
      await new Promise((res) => video.addEventListener('loadedmetadata', res, { once: true }));
    }
  }

  function stop(video) {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    if (video) video.srcObject = null;
  }

  /* Centre square of the frame — exactly what the square viewfinder shows
     (the preview uses object-fit: cover inside a square). */
  function capture(video, mirror) {
    const vw = video.videoWidth, vh = video.videoHeight;
    const side = Math.min(vw, vh);
    const size = Math.min(side, 1200);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    if (mirror) { x.translate(size, 0); x.scale(-1, 1); }
    x.drawImage(video, (vw - side) / 2, (vh - side) / 2, side, side, 0, 0, size, size);
    toBlackAndWhite(x, size);
    return c;
  }

  function toBlackAndWhite(x, size) {
    const img = x.getImageData(0, 0, size, size), d = img.data;
    const contrast = 1.15, lift = 4;
    for (let i = 0; i < d.length; i += 4) {
      let l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      l = (l - 128) * contrast + 128 + lift;
      l = l < 0 ? 0 : l > 255 ? 255 : l;
      d[i] = d[i + 1] = d[i + 2] = l;
    }
    x.putImageData(img, 0, 0);
  }

  return { start, stop, capture, isDemo: () => DEMO };
})();
