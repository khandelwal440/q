// Quello sample — one particle form that morphs on scroll:
// 0 Q-ring (hero) → 1 STRATEGY lattice → 2 STORY ribbons → 3 SCALE network → 4 Q-ring + starfield (contact)
import * as THREE from 'three';

const isMobile = matchMedia('(max-width: 820px)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = isMobile ? 5000 : 9000;
const ACCENT = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ff6a3d');
const INK = new THREE.Color('#f2eee8');

// ---------- shape generators (each returns Float32Array N*3) ----------
const rnd = (a = 1) => (Math.random() * 2 - 1) * a;

function qRing(halo = 0) {
  const p = new Float32Array(N * 3);
  const R = 1.7, r = 0.2;
  for (let i = 0; i < N; i++) {
    let x, y, z;
    const u = i / N;
    if (u < halo) {                       // distant star shell
      const th = Math.random() * Math.PI * 2, ph = Math.acos(rnd());
      const rr = 5 + Math.random() * 4;
      x = rr * Math.sin(ph) * Math.cos(th); y = rr * Math.sin(ph) * Math.sin(th); z = rr * Math.cos(ph) - 2;
    } else if (u < halo + 0.12) {         // the tail of the Q
      const t = Math.random();
      const a = Math.random() * Math.PI * 2, rad = 0.14 * Math.sqrt(Math.random());
      const s = 1.15 + t * 1.25;
      x = s * Math.SQRT1_2 + Math.cos(a) * rad; y = -s * Math.SQRT1_2 + Math.sin(a) * rad * 0.7; z = Math.sin(a) * rad;
    } else {                              // torus ring
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI * 2;
      const rr = r * Math.sqrt(Math.random());
      x = (R + rr * Math.cos(b)) * Math.cos(a);
      y = (R + rr * Math.cos(b)) * Math.sin(a);
      z = rr * Math.sin(b);
    }
    p.set([x, y, z], i * 3);
  }
  return p;
}

function lattice() {           // STRATEGY: precise blueprint grid cube
  const p = new Float32Array(N * 3);
  const h = 1.55, g = [-1, -1 / 3, 1 / 3, 1].map(v => v * h);
  const lines = [];
  for (let axis = 0; axis < 3; axis++)
    for (const a of g) for (const b of g) {
      const edge = (Math.abs(a) === h) + (Math.abs(b) === h);
      lines.push({ axis, a, b, w: edge === 2 ? 3 : edge === 1 ? 1.4 : 1 });
    }
  const total = lines.reduce((s, l) => s + l.w, 0);
  let i = 0;
  for (const l of lines) {
    const n = Math.round(N * l.w / total);
    for (let k = 0; k < n && i < N; k++, i++) {
      const t = rnd(h), j = 0.006;
      const v = [0, 0, 0];
      v[l.axis] = t; v[(l.axis + 1) % 3] = l.a + rnd(j); v[(l.axis + 2) % 3] = l.b + rnd(j);
      p.set(v, i * 3);
    }
  }
  for (; i < N; i++) p.set([rnd(h), h, h], i * 3);
  return p;
}

function ribbons() {           // STORY: three flowing pages / ribbons
  const p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const k = i % 3, ph = k * 2.1;
    const t = Math.random(), w = rnd(0.45);
    const a = t * Math.PI * 1.6 + ph;
    const x = (t - 0.5) * 6.5;
    const y = Math.sin(t * Math.PI * 2 + ph) * 0.9 + (k - 1) * 0.55 + Math.cos(a) * w;
    const z = Math.cos(t * Math.PI * 1.4 + ph) * 0.9 + Math.sin(a) * w;
    p.set([x, y, z], i * 3);
  }
  return p;
}

function network() {           // SCALE: one idea, multiplied — rings across a globe
  const p = new Float32Array(N * 3);
  const M = 48, R = 2.5, per = Math.ceil(N / M);
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let m = 0; m < M; m++) {
    const yy = 1 - (m / (M - 1)) * 2, rad = Math.sqrt(1 - yy * yy);
    const c = new THREE.Vector3(Math.cos(ga * m) * rad, yy, Math.sin(ga * m) * rad);
    const n = c.clone();
    const t1 = new THREE.Vector3(0, 1, 0).cross(n); if (t1.lengthSq() < 1e-4) t1.set(1, 0, 0); t1.normalize();
    const t2 = n.clone().cross(t1);
    const center = c.multiplyScalar(R);
    const rr = 0.16 + (m % 3) * 0.04;
    for (let k = 0; k < per; k++) {
      const i = m * per + k; if (i >= N) break;
      const a = Math.random() * Math.PI * 2, j = 0.025 * Math.random();
      const v = center.clone().addScaledVector(t1, Math.cos(a) * (rr + j)).addScaledVector(t2, Math.sin(a) * (rr + j));
      p.set([v.x, v.y, v.z], i * 3);
    }
  }
  return p;
}

// ---------- three.js setup ----------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x0a0a0b, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 0, 9);

const geo = new THREE.BufferGeometry();
const shapes = [qRing(0), lattice(), ribbons(), network(), qRing(0.3)];
geo.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
shapes.forEach((s, k) => geo.setAttribute('pos' + k, new THREE.BufferAttribute(s, 3)));
const rand = new Float32Array(N);
for (let i = 0; i < N; i++) rand[i] = Math.random();
geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));

const uniforms = {
  uMorph: { value: 0 }, uTime: { value: 0 }, uSize: { value: isMobile ? 0.05 : 0.042 },
  uViewH: { value: innerHeight }, uPR: { value: 1 },
  uInk: { value: INK }, uAccent: { value: ACCENT }, uMotion: { value: reduced ? 0 : 1 },
};

const mat = new THREE.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    attribute vec3 pos0; attribute vec3 pos1; attribute vec3 pos2; attribute vec3 pos3; attribute vec3 pos4;
    attribute float aRand;
    uniform float uMorph, uTime, uSize, uViewH, uPR, uMotion;
    varying float vRand; varying float vDepth; varying float vGlow;
    void main() {
      float base = floor(uMorph);
      float f = uMorph - base;
      float d = aRand * 0.45;                      // staggered morph per particle
      float fe = smoothstep(d, d + 0.55, f);
      float m = base + fe;
      vec3 p = pos0 * max(0., 1. - abs(m))
             + pos1 * max(0., 1. - abs(m - 1.))
             + pos2 * max(0., 1. - abs(m - 2.))
             + pos3 * max(0., 1. - abs(m - 3.))
             + pos4 * max(0., 1. - abs(m - 4.));
      // in-between turbulence + story flow
      float travel = sin(fe * 3.14159);
      float story = max(0., 1. - abs(uMorph - 2.));
      float amp = (0.02 + travel * 0.35 + story * 0.12) * uMotion;
      float t = uTime * 0.6;
      p += amp * vec3(sin(p.y * 1.7 + t + aRand * 6.), cos(p.x * 1.3 + t * 1.1), sin(p.x * 1.1 + p.y + t * 0.9));
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float sz = uSize * (0.6 + aRand * 0.9);
      gl_PointSize = sz * projectionMatrix[1][1] * uViewH * 0.5 / -mv.z;
      vRand = aRand; vDepth = clamp((-mv.z - 5.) / 8., 0., 1.); vGlow = travel;
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uInk, uAccent;
    varying float vRand; varying float vDepth; varying float vGlow;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float r = length(c);
      if (r > 0.5) discard;
      float a = smoothstep(0.5, 0.0, r);
      vec3 col = vRand < 0.16 ? uAccent : uInk;
      col = mix(col, uAccent, vGlow * 0.5);
      float alpha = a * mix(0.85, 0.25, vDepth);
      gl_FragColor = vec4(col * alpha, alpha);
    }`,
});
const points = new THREE.Points(geo, mat);
const group = new THREE.Group();
group.add(points);
scene.add(group);

// ---------- layout / scroll mapping ----------
let keys = [];
function measure() {
  const w = innerWidth, h = innerHeight;
  const pr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  uniforms.uViewH.value = h * pr;
  const halfW = Math.tan(THREE.MathUtils.degToRad(22.5)) * 9 * camera.aspect;
  keys = [...document.querySelectorAll('[data-shape]')].map(el => ({
    y: el.offsetTop + el.offsetHeight / 2 - h / 2,
    shape: +el.dataset.shape,
    x: isMobile ? 0 : +el.dataset.x * halfW * 0.42,
    id: el.id,
  }));
  group.scale.setScalar(isMobile ? 0.72 : 1);
}

function sample(y) {
  if (y <= keys[0].y) return { ...keys[0] };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (y <= b.y) {
      const t = (y - a.y) / Math.max(1, b.y - a.y);
      const e = THREE.MathUtils.smootherstep(t, 0.2, 0.8);
      return { shape: a.shape + (b.shape - a.shape) * e, x: a.x + (b.x - a.x) * e, id: t < 0.5 ? a.id : b.id };
    }
  }
  return { ...keys[keys.length - 1] };
}

// ---------- interaction ----------
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });
addEventListener('resize', measure);

const dots = document.querySelectorAll('.progress span');
dots.forEach(d => d.addEventListener('click', () => document.getElementById(d.dataset.go).scrollIntoView({ behavior: 'smooth' })));

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// ---------- loop ----------
const clock = new THREE.Clock();
let morph = 0, xOff = 0, lastId = '', turn = 0;
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const s = sample(scrollY);
  const k = reduced ? 1 : 1 - Math.pow(0.0015, dt);
  morph += (s.shape - morph) * k;
  xOff += (s.x - xOff) * k;
  uniforms.uMorph.value = morph;
  uniforms.uTime.value = t;

  mouse.sx += (mouse.x - mouse.sx) * 0.05; mouse.sy += (mouse.y - mouse.sy) * 0.05;
  // the Q sways (stays legible); the lattice/ribbon/globe keep turning
  const strat = Math.max(0, 1 - Math.abs(morph - 1));
  const qw = Math.max(0, 1 - morph) + Math.max(0, morph - 3);
  if (!reduced) turn += dt * 0.16 * (1 - qw);
  const spin = reduced ? 0 : turn + Math.sin(t * 0.35) * 0.35;
  group.rotation.y = spin + mouse.sx * 0.6 + strat * 0.6;
  group.rotation.x = mouse.sy * 0.4 + strat * 0.45 - (1 - strat) * 0.05;
  group.position.x = xOff;

  if (s.id !== lastId) {
    lastId = s.id;
    dots.forEach(d => d.classList.toggle('on', d.dataset.go === s.id));
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

measure();
// re-measure once fonts settle (section heights change)
document.fonts?.ready.then(measure);
addEventListener('load', measure);
tick();
