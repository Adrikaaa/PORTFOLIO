// Daisy petals drifting across the cover, in real 3D.
// Purely decorative: if anything here can't run well, the page simply stays as it is.
(() => {
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js";
  const hero = document.querySelector(".cover");
  const scene2d = document.querySelector(".scene");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;

  async function start() {
    const THREE = await import(THREE_URL);
    const canvas = document.createElement("canvas");
    canvas.className = "motes";
    canvas.setAttribute("aria-hidden", "true");
    const renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: false, depth: false, stencil: false,
      failIfMajorPerformanceCaveat: true, // no graphics card: skip it rather than stutter
    });
    renderer.setClearColor(0x000000, 0);
    scene2d.after(canvas);

    // World units match the drawing's own 1000 x 340 grid.
    const COUNT = 46;
    const pos = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      pos.set([Math.random(), Math.random(), -220 + Math.random() * 420], i * 3);
      seed.set([Math.random(), Math.random(), Math.random()], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 3));

    const uniforms = { time: { value: 0 }, scale: { value: 1 }, show: { value: 0 } };
    const material = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: `
        attribute vec3 seed;
        uniform float time, scale;
        varying float vAlpha, vTurn, vFlip;
        void main() {
          float across = fract(position.x + time * (.012 + seed.x * .014));
          float fall = fract(position.y + time * (.016 + seed.y * .014));
          vec3 p = vec3(mix(-640., 640., across), mix(230., -230., fall), position.z);
          p.x += sin(time * .5 + seed.z * 40.) * 24.;
          p.y += sin(time * .7 + seed.x * 40.) * 12.;
          vec4 view = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * view;
          gl_PointSize = mix(13., 24., seed.z) * scale * 900. / -view.z;
          vTurn = time * (.3 + seed.x * .5) + seed.y * 6.28;
          vFlip = .3 + .7 * abs(cos(time * (.4 + seed.y * .5) + seed.z * 6.28));
          vAlpha = smoothstep(0., .12, fall) * smoothstep(1., .88, fall) * smoothstep(0., .08, across) * smoothstep(1., .92, across);
        }`,
      fragmentShader: `
        uniform float show;
        varying float vAlpha, vTurn, vFlip;
        void main() {
          vec2 q = (gl_PointCoord - .5) * 2.;
          float c = cos(vTurn), s = sin(vTurn);
          q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
          q.y /= .5 * vFlip * (1. - .35 * q.x);
          float petal = 1. - smoothstep(.72, .95, length(q));
          vec3 color = mix(vec3(.96, .72, .8), vec3(1., .95, .96), clamp(q.x * .5 + .6, 0., 1.));
          gl_FragColor = vec4(color, petal * vAlpha * show * .9);
        }`,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(points);
    const camera = new THREE.PerspectiveCamera(2 * Math.atan(170 / 900) * 180 / Math.PI, 1000 / 340, 10, 3000);

    function resize() {
      const w = scene2d.clientWidth, h = scene2d.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setSize(w, h, false);
      // Same fit as the SVG: the drawing fills the cover, centred.
      const unit = Math.max(w / 1000, h / 340);
      camera.fov = 2 * Math.atan(h / unit / 2 / 900) * 180 / Math.PI;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      uniforms.scale.value = unit * renderer.getPixelRatio();
    }

    const aim = { x: 0, y: 0 }, eye = { x: 0, y: 0 };
    hero.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      aim.x = (e.clientX / innerWidth - 0.5) * 90;
      aim.y = -(e.clientY / innerHeight - 0.5) * 50;
    }, { passive: true });

    let frame = 0, last = 0, seen = 0, slow = 0, onScreen = false, stopped = false;
    function draw(now) {
      frame = requestAnimationFrame(draw);
      const gap = now - last;
      last = now;
      const dt = Math.min(gap, 50) / 1000; // never jump after a pause
      if (++seen > 20 && seen <= 140 && gap > 30) slow++;
      if (seen === 140 && slow > 40) return stop();
      const ease = 1 - Math.exp(-dt * 2.5);
      eye.x += (aim.x - eye.x) * ease;
      eye.y += (aim.y - eye.y) * ease;
      uniforms.show.value += (1 - uniforms.show.value) * ease;
      uniforms.time.value += dt;
      camera.position.set(eye.x, eye.y, 900);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }
    function sync() {
      const run = onScreen && !document.hidden && !stopped;
      if (run && !frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
      if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
    }
    function stop() {
      stopped = true;
      sync();
      canvas.remove();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    }

    canvas.addEventListener("webglcontextlost", stop);
    new ResizeObserver(resize).observe(scene2d);
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(hero);
    document.addEventListener("visibilitychange", sync);
    resize();
  }

  // Wait until the page itself is loaded and idle, so this never delays the content.
  const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 300));
  const begin = () => later(() => start().catch(() => {}));
  if (document.readyState === "complete") begin();
  else addEventListener("load", begin, { once: true });
})();
