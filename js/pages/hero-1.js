(() => {
  const stage = document.getElementById('stage');
  if (!window.THREE) return;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.appendChild(renderer.domElement);

  const group = new THREE.Group();
  scene.add(group, new THREE.AmbientLight(0xffffff, 0.45));
  const light = new THREE.PointLight(0x38bdf8, 1.4);
  light.position.set(5, 4, 6);
  const rim = new THREE.PointLight(0xe879f9, 1.2);
  rim.position.set(-6, -3, 3);
  scene.add(light, rim);

  // ---- helpers ----
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  const glowTex = canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(255,255,255,.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const additive = (extra) =>
    Object.assign(
      { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false },
      extra,
    );
  function glow(color, size, opacity) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial(additive({ map: glowTex, color, opacity })),
    );
    sp.scale.set(size, size, 1);
    group.add(sp);
    return sp;
  }

  // ---- the "God particle" ----
  // liquid core: a sphere whose surface flows, follows the cursor and ripples on click
  const fluid = {
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uHover: { value: 0 },
    uMouse: { value: new THREE.Vector3(0, 0, 1) },
  };
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 128, 96),
    new THREE.ShaderMaterial({
      uniforms: fluid,
      vertexShader: `
      uniform float uTime, uPulse, uHover;
      uniform vec3 uMouse;
      varying vec3 vNormal, vView;
      varying float vHeight;
      float height(vec3 n) {
        float h = sin(n.x * 4.0 + uTime * 1.7 + sin(n.y * 3.0 + uTime))
                + sin(n.y * 5.0 - uTime * 1.3 + sin(n.z * 4.0))
                + sin(n.z * 4.5 + uTime * 2.1 + sin(n.x * 3.0 - uTime));
        float d = distance(n, uMouse);
        h *= 0.045 + uHover * 0.015;
        h += uHover * 0.38 * exp(-d * d * 5.0);                        // pull toward cursor
        h += uPulse * 0.16 * sin(d * 16.0 - uTime * 14.0);             // click ripple
        return h;
      }
      vec3 shape(vec3 n) { return n * 0.68 * (1.0 + height(n)); }
      void main() {
        vec3 n = normalize(position);
        vec3 a = normalize(cross(n, abs(n.y) < 0.99 ? vec3(0, 1, 0) : vec3(1, 0, 0)));
        vec3 b = cross(n, a);
        vec3 p = shape(n);
        vec3 bent = normalize(cross(shape(normalize(n + a * 0.01)) - p, shape(normalize(n + b * 0.01)) - p));
        if (dot(bent, n) < 0.0) bent = -bent;
        vHeight = height(n);
        vNormal = normalize(normalMatrix * bent);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
      fragmentShader: `
      uniform float uTime;
      varying vec3 vNormal, vView;
      varying float vHeight;
      void main() {
        vec3 n = normalize(vNormal), v = normalize(vView);
        float rim = pow(1.0 - max(dot(n, v), 0.0), 2.0);
        float flow = 0.5 + 0.5 * sin(vHeight * 14.0 + n.y * 3.0 + uTime);
        vec3 color = mix(vec3(0.012, 0.008, 0.035), vec3(0.11, 0.06, 0.25), flow);
        color = mix(color, mix(vec3(0.08, 0.35, 0.8), vec3(0.5, 0.12, 0.75), 0.5 + 0.5 * n.x), rim);
        color += 0.7 * pow(max(dot(reflect(-normalize(vec3(0.5, 0.7, 0.8)), n), v), 0.0), 40.0);
        gl_FragColor = vec4(color, 1.0);
      }`,
    }),
  );
  group.add(core);

  const pointer = new THREE.Vector3(0, 0, 1),
    target = new THREE.Vector3();
  let hover = 0,
    over = false;
  const track = (e) => {
    const r = stage.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2,
      0,
    );
    pointer.multiplyScalar(2.2);
    pointer.z = 0.8;
    pointer.normalize();
    over = true;
  };
  stage.addEventListener('pointermove', track);
  stage.addEventListener('pointerdown', track);
  stage.addEventListener('pointerleave', () => (over = false));
  stage.addEventListener('pointercancel', () => (over = false));
  stage.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') over = false;
  });

  const halo = glow(0x4c1d95, 2.6, 0.5),
    aura = glow(0x312e81, 4.6, 0.45);
  const shells = [
    [1.05, 0x6d28d9],
    [1.25, 0x1d4ed8],
    [1.45, 0xe879f9],
  ].map(([r, color]) => {
    const m = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 2),
      new THREE.MeshBasicMaterial(additive({ color, wireframe: true, opacity: 0.09 })),
    );
    group.add(m);
    return m;
  });
  // curved collision tracks bursting out of the centre
  const tracks = new THREE.Group();
  group.add(tracks);
  for (let i = 0; i < 46; i++) {
    const dir = new THREE.Vector3(
      Math.random() - 0.5,
      Math.random() - 0.5,
      Math.random() - 0.5,
    ).normalize();
    const bend = new THREE.Vector3(
      Math.random() - 0.5,
      Math.random() - 0.5,
      Math.random() - 0.5,
    ).multiplyScalar(1.2);
    const len = 1 + Math.random() * 0.8;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(),
      dir
        .clone()
        .multiplyScalar(len * 0.6)
        .add(bend),
      dir.multiplyScalar(len),
    );
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(30)),
      new THREE.LineBasicMaterial(
        additive({ color: [0x6d28d9, 0x1d4ed8, 0xa21caf][i % 3], opacity: 0.45 }),
      ),
    );
    tracks.add(line);
  }

  // ---- orbiting objects with glowing tails ----
  const items = [],
    TAIL = 70;
  function orbit(object, color, radius, speed, phase, tiltX, tiltZ) {
    const tilt = new THREE.Euler(tiltX, 0, tiltZ);
    const at = (t, v) =>
      v
        .set(Math.cos(phase + t * speed) * radius, 0, Math.sin(phase + t * speed) * radius)
        .applyEuler(tilt);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(TAIL * 3),
      col = new Float32Array(TAIL * 3),
      base = new THREE.Color(color);
    for (let k = 0; k < TAIL; k++) {
      const f = Math.pow(1 - k / TAIL, 1.6);
      col.set([base.r * f, base.g * f, base.b * f], k * 3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const tail = [
      new THREE.Line(geo, new THREE.LineBasicMaterial(additive({ vertexColors: true }))),
      new THREE.Points(
        geo,
        new THREE.PointsMaterial(
          additive({ map: glowTex, vertexColors: true, size: 0.22, opacity: 0.55 }),
        ),
      ),
    ];
    tail.forEach((o) => {
      o.frustumCulled = false;
      group.add(o);
    });
    group.add(object);
    items.push({ object, at, geo, speed });
  }

  // 3D books: printed cover, rounded spine and lined pages
  const pageTex = canvasTex(64, 64, (g) => {
    g.fillStyle = '#f8f1dc';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#cbbd98';
    for (let y = 2; y < 64; y += 5) g.fillRect(0, y, 64, 1);
  });
  function book(color, title) {
    const b = new THREE.Group(),
      hex = '#' + color.toString(16).padStart(6, '0');
    const cover = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2 });
    const face = new THREE.MeshStandardMaterial({
      roughness: 0.35,
      map: canvasTex(256, 340, (g) => {
        g.fillStyle = hex;
        g.fillRect(0, 0, 256, 340);
        g.strokeStyle = '#fde68a';
        g.lineWidth = 6;
        g.strokeRect(18, 18, 220, 304);
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.font = 'bold 40px serif';
        g.fillText(title, 128, 120);
        g.font = '90px serif';
        g.fillText('∑', 128, 250);
      }),
    });
    const add = (geo, m, x, y, z) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      b.add(mesh);
      return mesh;
    };
    add(
      new THREE.BoxGeometry(0.55, 0.72, 0.035),
      [cover, cover, cover, cover, face, cover],
      0,
      0,
      0.085,
    );
    add(new THREE.BoxGeometry(0.55, 0.72, 0.035), cover, 0, 0, -0.085);
    add(
      new THREE.BoxGeometry(0.5, 0.68, 0.135),
      new THREE.MeshStandardMaterial({ map: pageTex }),
      0.005,
      0,
      0,
    );
    add(new THREE.CylinderGeometry(0.102, 0.102, 0.72, 24), cover, -0.27, 0, 0).scale.x = 0.55;
    return b;
  }
  [
    ['MATHS', 0x7c3aed],
    ['ALGEBRA', 0x0284c7],
    ['VEDIC', 0x059669],
    ['PHYSICS', 0xd97706],
    ['LOGIC', 0xe11d48],
  ].forEach(([title, color], i) =>
    orbit(book(color, title), color, 2.35, 0.35, i * Math.PI * 0.4, 0.38, 0.22),
  );

  // 3D formulas: stacked layers give each one real thickness
  const letters = [];
  ['E = mc²', 'a² + b²', 'π r²', '∫ x dx', '(a+b)³', '√x', 'Σ n'].forEach((text, i) => {
    const layer = (fill) =>
      canvasTex(384, 128, (g) => {
        g.font = 'bold 76px serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = fill;
        g.fillText(text, 192, 66);
      });
    const front = layer('#f0f9ff'),
      side = layer('#0369a1');
    const word = new THREE.Group(),
      geo = new THREE.PlaneGeometry(1.3, 0.43);
    for (let k = 0; k < 10; k++) {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          map: k === 9 ? front : side,
          alphaTest: 0.5,
          side: THREE.DoubleSide,
        }),
      );
      m.position.z = k * 0.014;
      word.add(m);
    }
    letters.push(word);
    orbit(word, 0x38bdf8, 2.75, -0.28, (i / 7) * Math.PI * 2, -0.45, -0.3);
  });

  const calm = (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4);
  let drag = null,
    moved = 0,
    vx = 0,
    vy = 0,
    pulse = 0;
  stage.addEventListener('pointerdown', (e) => {
    drag = [e.clientX, e.clientY];
    moved = 0;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag[0],
      dy = e.clientY - drag[1];
    moved += Math.abs(dx) + Math.abs(dy);
    vy = dx * 0.008;
    vx = dy * 0.008;
    group.rotation.y += vy;
    group.rotation.x += vx;
    drag = [e.clientX, e.clientY];
  });
  stage.addEventListener('pointerup', () => {
    if (moved < 6) pulse = 1;
    drag = null;
  });
  stage.addEventListener('pointercancel', () => (drag = null));

  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = 8 / Math.min(1, camera.aspect);
    camera.position.y = camera.position.z * 0.15;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  let t = 0,
    last = performance.now();
  const point = new THREE.Vector3(),
    turn = new THREE.Quaternion(),
    wobble = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0);
  (function frame(now = last) {
    requestAnimationFrame(frame);
    const step = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!calm) t += step;
    if (!drag) {
      group.rotation.y += vy;
      group.rotation.x += vx;
      vx *= 0.95;
      vy *= 0.95;
    }
    const spread = 1 + pulse * 0.2;
    items.forEach(({ object, at, geo, speed }) => {
      const pos = geo.attributes.position;
      for (let k = 0; k < TAIL; k++) {
        at(t - ((k * 0.02) / Math.abs(speed)) * 0.7, point).multiplyScalar(spread);
        pos.setXYZ(k, point.x, point.y, point.z);
      }
      pos.needsUpdate = true;
      at(t, object.position).multiplyScalar(spread);
      object.rotation.y = t * 0.9 + speed;
    });
    // formulas face the viewer, swaying so their depth shows
    turn.copy(group.quaternion).invert().multiply(camera.quaternion);
    letters.forEach((w, i) =>
      w.quaternion.copy(turn).multiply(wobble.setFromAxisAngle(up, Math.sin(t * 1.3 + i) * 0.5)),
    );
    const beat = 1 + Math.sin(t * 3) * 0.05 + pulse * 0.6;
    core.scale.setScalar(1 + Math.sin(t * 3) * 0.03);
    hover += ((over ? 1 : 0) - hover) * 0.08;
    target.copy(pointer).applyQuaternion(turn);
    fluid.uMouse.value.lerp(target, 0.15).normalize();
    fluid.uTime.value = t;
    fluid.uHover.value = hover;
    fluid.uPulse.value = pulse;
    halo.scale.setScalar(2.6 * beat);
    aura.scale.setScalar(4.6 * beat);
    shells.forEach((m, i) => {
      m.rotation.x = t * (0.2 + i * 0.1);
      m.rotation.y = t * (i % 2 ? -0.3 : 0.3);
    });
    tracks.rotation.y = t * 0.15;
    tracks.scale.setScalar(1 + pulse * 0.5);
    pulse *= 0.92;
    renderer.render(scene, camera);
  })();
})();
