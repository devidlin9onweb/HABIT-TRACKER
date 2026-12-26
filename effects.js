
    (function () {
      const canvas = document.getElementById('flow-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      let width, height;
      let explosions = [];

      function resize() {
        const dpr = window.devicePixelRatio || 1;
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.scale(dpr, dpr);
      }
      window.addEventListener('resize', resize);
      resize();

      window.addEventListener('click', (e) => {
        explosions.push({ x: e.clientX, y: e.clientY, radius: 0, life: 1 });
      });

      const paths = [];
      const numPaths = 80;

      for (let i = 0; i < numPaths; i++) {
        paths.push({
          isLeft: i % 2 === 0,
          startY: (i / numPaths) * height * 1.4 - height * 0.2,
          particles: [{ t: Math.random(), speed: 0.0015 + Math.random() * 0.002 }]
        });
      }

      function getBezierPoint(t, p0, p1, p2, p3) {
        const u = 1 - t;
        return {
          x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
          y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
        };
      }

      function render() {
        ctx.clearRect(0, 0, width, height);
        const centerX = width / 2;
        const centerY = height / 2;

        explosions.forEach(exp => {
          exp.radius += 15;
          exp.life -= 0.015;
        });
        explosions = explosions.filter(exp => exp.life > 0);

        paths.forEach(path => {
          const p0 = { x: path.isLeft ? 0 : width, y: path.startY };
          const p1 = { x: path.isLeft ? centerX * 0.5 : width - centerX * 0.5, y: path.startY };
          const p2 = { x: path.isLeft ? centerX * 0.8 : width - centerX * 0.8, y: centerY };
          const p3 = { x: centerX, y: centerY };

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([1, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          path.particles.forEach(p => {
            p.t += p.speed;
            if (p.t > 1) {
              p.t = 0;
              path.startY += (Math.random() - 0.5) * 10;
            }

            let pos = getBezierPoint(p.t, p0, p1, p2, p3);

            let dxTotal = 0, dyTotal = 0;
            explosions.forEach(exp => {
              let dx = pos.x - exp.x;
              let dy = pos.y - exp.y;
              let dist = Math.hypot(dx, dy);
              if (dist < exp.radius + 120 && dist > exp.radius - 120) {
                let force = (1 - Math.abs(dist - exp.radius) / 120) * exp.life;
                dxTotal += (dx / dist) * force * 80;
                dyTotal += (dy / dist) * force * 80;
              }
            });

            pos.x += dxTotal;
            pos.y += dyTotal;

            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.fillRect(pos.x - 1.5, pos.y - 1.5, 3, 3);
          });
        });

        requestAnimationFrame(render);
      }

      render();
    })();

    // ===================== Strata WebGL Background (ported) =====================
    // Single full-screen fragment shader: layered fbm mountains, starfield,
    // horizon glow, and occasional meteor streaks. Mouse parallax shifts
    // mountain layers. Runs on the canvas#c we added at the top.
    (function () {
      const canvas = document.getElementById('c');
      if (!canvas) return;
      const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
      if (!gl) return;

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      let W, H, dpr;
      function resize() {
        dpr = window.innerWidth < 768 ? 0.75 : Math.min(window.devicePixelRatio, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      window.addEventListener('resize', resize);
      resize();

      const VS = `
      attribute vec2 a_pos;
      void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }
      `;

      const FS = `
      precision highp float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_mouse;

      float hash(float n){ return fract(sin(n)*43758.5453123); }
      float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }

      float noise(float x){
        float i = floor(x);
        float f = fract(x);
        f = f*f*(3.0-2.0*f);
        return mix(hash(i), hash(i+1.0), f);
      }

      float fbm(float x, float octaves){
        float val = 0.0;
        float amp = 0.5;
        float freq = 1.0;
        for(int i = 0; i < 6; i++){
          if(float(i) >= octaves) break;
          val += amp * noise(x * freq);
          freq *= 2.17;
          amp *= 0.48;
        }
        return val;
      }

      float meteor(vec2 uv, float t){
        float cycle = mod(t * 0.15, 1.0);
        float seed = floor(t * 0.15);
        float h = hash(seed * 7.31);
        float h2 = hash(seed * 13.17);
        if(h > 0.30) return 0.0;
        vec2 start = vec2(0.2 + h2 * 0.6, 0.7 + h * 0.25);
        vec2 dir = normalize(vec2(1.0, -0.6 - h * 0.3));
        float progress = smoothstep(0.0, 0.7, cycle);
        vec2 pos = start + dir * progress * 0.5;
        vec2 toP = uv - pos;
        float along = dot(toP, dir);
        float perp = length(toP - dir * along);
        float trail = smoothstep(0.0, -0.12, along) * smoothstep(-0.18, -0.04, along);
        float core = smoothstep(0.003, 0.0, perp) * trail;
        float glow = smoothstep(0.012, 0.0, perp) * trail * 0.3;
        float fade = smoothstep(0.0, 0.1, cycle) * smoothstep(0.8, 0.55, cycle);
        return (core + glow) * fade;
      }

      float stars(vec2 uv, float density){
        vec2 cell = floor(uv * density);
        vec2 sub = fract(uv * density);
        float h = hash2(cell);
        float brightness = step(0.975, h);
        float size = 0.025 + h * 0.045;
        float d = length(sub - vec2(hash2(cell + 100.0), hash2(cell + 200.0)));
        float star = brightness * smoothstep(size, 0.0, d);
        star *= 0.5 + 0.5 * sin(u_time * (1.0 + h * 3.0) + h * 6.28);
        return star;
      }

      void main(){
        vec2 uv = gl_FragCoord.xy / u_res;
        float aspect = u_res.x / u_res.y;

        vec2 mouse = u_mouse * 2.0 - 1.0;

        vec3 skyTop    = vec3(0.015, 0.012, 0.045);
        vec3 skyMid    = vec3(0.035, 0.025, 0.085);
        vec3 skyBottom = vec3(0.065, 0.045, 0.14);

        float skyGrad = uv.y;
        vec3 col = mix(skyBottom, skyMid, smoothstep(0.3, 0.6, skyGrad));
        col = mix(col, skyTop, smoothstep(0.6, 1.0, skyGrad));

        float horizonY = 0.35;
        float horizonGlow = exp(-pow((uv.y - horizonY) * 3.8, 2.0));
        col += vec3(0.15, 0.07, 0.26) * horizonGlow * 0.8;

        float centerGlow = exp(-pow((uv.x - 0.5) * 1.5, 2.0)) * exp(-pow((uv.y - horizonY) * 4.0, 2.0));
        col += vec3(0.14, 0.10, 0.24) * centerGlow * 0.6;

        float starField = stars(uv * vec2(aspect, 1.0), 60.0)
                        + stars(uv * vec2(aspect, 1.0) + 500.0, 100.0) * 0.7
                        + stars(uv * vec2(aspect, 1.0) + 900.0, 160.0) * 0.4;

        float starMask = 1.0;
        float xC, yS, prof, mTop, mtn, rDist, rGlow, rAmb;
        vec3 lC;

        // Layer 0
        lC = vec3(0.14, 0.10, 0.24);
        xC = uv.x * aspect * 1.6 + u_time * 0.006 + mouse.x * 0.010;
        yS = mouse.y * 0.003;
        prof = fbm(xC, 5.0) * 0.10 + fbm(xC * 0.3 + 17.0, 3.0) * 0.07;
        mTop = 0.40 + prof + yS;
        mtn = smoothstep(mTop + 0.003, mTop - 0.001, uv.y);
        rDist = abs(uv.y - mTop);
        rGlow = smoothstep(0.012, 0.0, rDist) * 0.18;
        rAmb = smoothstep(0.04, 0.0, rDist) * 0.06;
        col = mix(col, lC, mtn);
        col += vec3(0.20, 0.10, 0.35) * rGlow;
        col += vec3(0.12, 0.06, 0.22) * rAmb;
        starMask *= (1.0 - mtn);

        // Layer 1
        lC = vec3(0.11, 0.07, 0.19);
        xC = uv.x * aspect * 2.0 + u_time * 0.012 + mouse.x * 0.020;
        yS = mouse.y * 0.006;
        prof = fbm(xC, 5.0) * 0.13 + fbm(xC * 0.3 + 34.0, 3.0) * 0.091;
        mTop = 0.33 + prof + yS;
        mtn = smoothstep(mTop + 0.003, mTop - 0.001, uv.y);
        rDist = abs(uv.y - mTop);
        rGlow = smoothstep(0.012, 0.0, rDist) * 0.15;
        rAmb = smoothstep(0.04, 0.0, rDist) * 0.045;
        col = mix(col, lC, mtn);
        col += vec3(0.20, 0.10, 0.35) * rGlow;
        col += vec3(0.12, 0.06, 0.22) * rAmb;
        starMask *= (1.0 - mtn);

        // Layer 2
        lC = vec3(0.08, 0.05, 0.14);
        xC = uv.x * aspect * 2.6 + u_time * 0.020 + mouse.x * 0.034;
        yS = mouse.y * 0.010;
        prof = fbm(xC, 5.0) * 0.16 + fbm(xC * 0.3 + 51.0, 3.0) * 0.112;
        mTop = 0.26 + prof + yS;
        mtn = smoothstep(mTop + 0.003, mTop - 0.001, uv.y);
        rDist = abs(uv.y - mTop);
        rGlow = smoothstep(0.012, 0.0, rDist) * 0.12;
        rAmb = smoothstep(0.04, 0.0, rDist) * 0.03;
        col = mix(col, lC, mtn);
        col += vec3(0.20, 0.10, 0.35) * rGlow;
        col += vec3(0.12, 0.06, 0.22) * rAmb;
        starMask *= (1.0 - mtn);

        // Layer 3
        lC = vec3(0.05, 0.03, 0.09);
        xC = uv.x * aspect * 3.2 + u_time * 0.030 + mouse.x * 0.050;
        yS = mouse.y * 0.015;
        prof = fbm(xC, 5.0) * 0.14 + fbm(xC * 0.3 + 68.0, 3.0) * 0.098;
        mTop = 0.18 + prof + yS;
        mtn = smoothstep(mTop + 0.003, mTop - 0.001, uv.y);
        rDist = abs(uv.y - mTop);
        rGlow = smoothstep(0.012, 0.0, rDist) * 0.09;
        col = mix(col, lC, mtn);
        col += vec3(0.20, 0.10, 0.35) * rGlow;
        starMask *= (1.0 - mtn);

        // Layer 4
        lC = vec3(0.03, 0.018, 0.055);
        xC = uv.x * aspect * 4.0 + u_time * 0.044 + mouse.x * 0.070;
        yS = mouse.y * 0.021;
        prof = fbm(xC, 5.0) * 0.11 + fbm(xC * 0.3 + 85.0, 3.0) * 0.077;
        mTop = 0.09 + prof + yS;
        mtn = smoothstep(mTop + 0.003, mTop - 0.001, uv.y);
        rDist = abs(uv.y - mTop);
        rGlow = smoothstep(0.012, 0.0, rDist) * 0.06;
        col = mix(col, lC, mtn);
        col += vec3(0.20, 0.10, 0.35) * rGlow;
        starMask *= (1.0 - mtn);

        col += vec3(0.9, 0.8, 1.0) * starField * starMask;
        float met = meteor(uv * vec2(aspect, 1.0), u_time);
        col += vec3(0.8, 0.6, 1.0) * met * starMask;

        float vig = 1.0 - 0.3 * pow(length((uv - 0.5) * vec2(1.1, 1.6)), 2.0);
        col *= vig;

        float haze = exp(-pow((uv.y - 0.33) * 5.0, 2.0)) * 0.05;
        col += vec3(0.15, 0.10, 0.30) * haze;

        col = pow(col, vec3(0.95));

        gl_FragColor = vec4(col, 1.0);
      }
      `;

      function createShader(src, type) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          console.error('Shader compile error:', gl.getShaderInfoLog(s));
          return null;
        }
        return s;
      }

      const vs = createShader(VS, gl.VERTEX_SHADER);
      const fs = createShader(FS, gl.FRAGMENT_SHADER);
      if (!vs || !fs) return;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('Program link error:', gl.getProgramInfoLog(prog));
        return;
      }
      gl.useProgram(prog);

      const quad = new Float32Array([-1,-1, 1,-1, -1,1, 1,1]);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      const uRes = gl.getUniformLocation(prog, 'u_res');
      const uTime = gl.getUniformLocation(prog, 'u_time');
      const uMouse = gl.getUniformLocation(prog, 'u_mouse');

      let mx = 0.5, my = 0.5;
      let smx = 0.5, smy = 0.5;
      document.addEventListener('mousemove', e => {
        mx = e.clientX / window.innerWidth;
        my = 1.0 - e.clientY / window.innerHeight;
      });

      function frame(t) {
        if (reduce) return;
        if (window.innerWidth < 768 && t - (frame.last || 0) < 33) { requestAnimationFrame(frame); return; }  // ~30fps on phones
        frame.last = t;
        t *= 0.001;
        smx += (mx - smx) * 0.04;
        smy += (my - smy) * 0.04;

        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, t);
        gl.uniform2f(uMouse, smx, smy);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    })();

    // ===================== UI/UX Pro Max — Motion Module =====================
    // GSAP ScrollTrigger + micro-interactions. Guarded for reduced-motion and
    // runs only after the DOM is ready so targets exist.
    (function () {
      if (typeof gsap === 'undefined') return;
      if (typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // ---- 1. Hero heading: staggered word reveal on load ----
      const heroWords = document.querySelectorAll('#heroTitle .reveal-word');
      if (heroWords.length) {
        if (reduce) {
          gsap.set(heroWords, { y: 0, opacity: 1 });
        } else {
          gsap.from(heroWords, {
            y: '120%',
            opacity: 0,
            duration: 1.1,
            ease: 'power4.out',
            stagger: 0.12,
            delay: 0.25
          });
        }
      }

      // ---- 2. Metric cards: staggered entrance ----
      const metricCards = document.querySelectorAll('#metricsGrid .rounded-2xl');
      if (metricCards.length) {
        if (reduce) {
          gsap.set(metricCards, { opacity: 1, y: 0 });
        } else {
          gsap.from(metricCards, {
            opacity: 0,
            y: 28,
            duration: 0.6,
            ease: 'power3.out',
            stagger: 0.08,
            scrollTrigger: { trigger: '#metricsGrid', start: 'top 92%' }
          });
        }
      }

      // ---- 3. Section headings: fade-up on scroll ----
      document.querySelectorAll('h2, h3').forEach(h => {
        if (reduce) { gsap.set(h, { opacity: 1, y: 0 }); return; }
        gsap.from(h, {
          opacity: 0,
          y: 18,
          duration: 0.55,
          ease: 'power3.out',
          scrollTrigger: { trigger: h, start: 'top 90%' }
        });
      });

      // ---- 4. Discipline cards: staggered grid entrance ----
      const discCards = document.querySelectorAll('#disciplinesGrid .rounded-2xl');
      if (discCards.length) {
        if (reduce) {
          gsap.set(discCards, { opacity: 1, y: 0 });
        } else {
          gsap.from(discCards, {
            opacity: 0,
            y: 24,
            duration: 0.5,
            ease: 'power3.out',
            stagger: 0.06,
            scrollTrigger: { trigger: '#disciplinesGrid', start: 'top 88%' }
          });
        }
      }

      // ---- 5. Magnetic hover on primary + alt buttons ----
      document.querySelectorAll('#tabTrackerBtn, #tabBlueprintBtn, #masterToggleBtn, #syncBtn').forEach(el => {
        if (reduce) return;
        const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power2.out' });
        const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power2.out' });
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          xTo(dx * 0.18);
          yTo(dy * 0.18);
        });
        el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
      });

      // ---- 6. Checkbox scale pop on toggle ----
      document.addEventListener('change', (e) => {
        if (e.target.closest('.habit-check')) {
          const box = e.target.closest('td');
          if (!box) return;
          if (reduce) return;
          gsap.fromTo(box, { scale: 1.18 }, { scale: 1, duration: 0.25, ease: 'back.out(1.7)' });
        }
      });

      // ---- 7. Tab switch: directional slide ----
      window.addEventListener('tabswitch', (e) => {
        const dir = e.detail.to === 'blueprint' ? 1 : -1;
        const target = document.getElementById('view' + e.detail.to.charAt(0).toUpperCase() + e.detail.to.slice(1));
        if (!target) return;
        gsap.fromTo(target,
          { xPercent: dir * 4, opacity: 0 },
          { xPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }
        );
      });
    })();
  