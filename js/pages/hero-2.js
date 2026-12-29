(() => {
  // drifting space particles with a little depth and twinkle
  const canvas = document.getElementById('space'),
    g = canvas.getContext('2d');
  const calm = (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4);
  const colors = ['#ffffff', '#ffffff', '#93c5fd', '#c4b5fd', '#f0abfc'];
  let w,
    h,
    stars = [],
    mx = 0,
    my = 0;
  function resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars = Array.from({ length: Math.min(320, Math.round((w * h) / 4500)) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: 0.2 + Math.random() * 0.8, // depth: near ones are bigger and faster
      phase: Math.random() * 6.3,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    draw(0);
  }
  function draw(time) {
    g.clearRect(0, 0, w, h);
    for (const s of stars) {
      if (!calm) {
        s.x = (s.x + s.z * 0.12) % w;
        s.y = (s.y - s.z * 0.06 + h) % h;
      }
      g.globalAlpha = 0.35 + 0.55 * s.z * (0.7 + 0.3 * Math.sin(time / 600 + s.phase));
      g.fillStyle = s.color;
      g.beginPath();
      g.arc(s.x + mx * s.z * 18, s.y + my * s.z * 18, s.z * 1.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => {
    if (!calm) {
      mx = e.clientX / w - 0.5;
      my = e.clientY / h - 0.5;
    }
  });
  resize();
  if (!calm)
    requestAnimationFrame(function loop(time) {
      draw(time);
      requestAnimationFrame(loop);
    });
})();
