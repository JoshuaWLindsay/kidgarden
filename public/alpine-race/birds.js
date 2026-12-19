// The three racers as feathered 3D models.
// Every feather is its own small blade, rebuilt each frame from the wing joints,
// so a wingbeat or a tuck moves real geometry. Units are bird-local: x to the
// bird's right, y up, z toward the tail, with the wingspan about 200 units.
// A longer wrist, forked tail and rapid strokes distinguish the swift.
import * as THREE from './vendor/three.module.min.js';

const tau = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;

// Wingspans in metres, larger than life so the birds read at a distance.
export const SPANS = [4.3, 5.3, 3.05];

const INKS = [
  { base: '#273445', deep: '#111823', light: '#8296a6', mid: '#475e76', cover: '#617991', face: '#59616a', beak: '#d9c46c' },
  { base: '#35231c', deep: '#1d1413', light: '#996843', mid: '#60402a', cover: '#835334', face: '#c68c4e', beak: '#e2bd4f', nape: '#ba824c' },
  { base: '#1c1c25', deep: '#111823', light: '#514f54', mid: '#393743', cover: '#4a4650', face: '#59616a', beak: '#3a3a40' },
];
const RIMS = { '1': '#ffe8bd', '-1': '#b8d1e7' };

const SUN = new THREE.Vector3(0.45, 0.8, 0.4).normalize();

const vertexShader = /* glsl */ `
attribute vec3 tint;
attribute vec4 fx;            // along the feather, across it, kind, wing section
uniform vec3 uNormals[5];
uniform vec3 uSun;
varying vec3 vTint;
varying vec3 vFx;
void main() {
  vec3 n = normalize(mat3(modelMatrix) * uNormals[int(fx.w + 0.5)]);
  vTint = tint * (0.8 + 0.32 * dot(n, uSun));
  vFx = fx.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform float uOpacity;
uniform vec3 uBar;
uniform vec3 uShaft;
varying vec3 vTint;
varying vec3 vFx;
void main() {
  vec3 col = vTint;
  if (vFx.z < 1.5) {
    float u = vFx.x, v = abs(vFx.y);
    col *= 1.0 - 0.24 * v * v;                                   // darker edges separate the feathers
    float shaft = (1.0 - smoothstep(0.03, 0.13, v)) * step(0.08, u) * step(u, 0.91);
    col = mix(col, uShaft, 0.2 * shaft);
    if (vFx.z > 0.5) {                                           // the peregrine's barring
      float s = fract(u * 7.0 - vFx.y * 0.16);
      float bar = step(2.0 / 7.0, u) * smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.32, 0.42, s));
      col = mix(col, uBar, 0.29 * bar);
    }
  }
  gl_FragColor = vec4(col, uOpacity);
  #include <colorspace_fragment>
}`;

// Collects vertices on the first pass, then only rewrites positions.
class Writer {
  constructor() { this.p = []; this.t = []; this.f = []; this.i = []; this.n = 0; this.live = null; }
  begin() { this.n = 0; }
  v(x, y, z, c, u, v, kind, part) {
    if (this.live) { const k = this.n * 3; this.live[k] = x; this.live[k + 1] = y; this.live[k + 2] = z; }
    else { this.p.push(x, y, z); this.t.push(c.r, c.g, c.b); this.f.push(u, v, kind, part); }
    return this.n++;
  }
  tri(a, b, c) { if (!this.live) this.i.push(a, b, c); }
  geometry() {
    const g = new THREE.BufferGeometry();
    this.live = new Float32Array(this.p);
    const pos = new THREE.BufferAttribute(this.live, 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pos);
    g.setAttribute('tint', new THREE.Float32BufferAttribute(this.t, 3));
    g.setAttribute('fx', new THREE.Float32BufferAttribute(this.f, 4));
    g.setIndex(this.i);
    this.p = this.t = this.f = this.i = null;
    return g;
  }
}

// One feather: a leaf-shaped blade from a to b, lying in the surface with normal n.
const ALONG = [0, 0.13, 0.42, 0.74, 0.93, 1], WIDE = [0, 0.62, 1, 0.98, 0.6, 0];
function plume(w, a, b, width, n, color, kind, part) {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const l = Math.hypot(dx, dy, dz) || 1e-6;
  dx /= l; dy /= l; dz /= l;
  let sx = n[1] * dz - n[2] * dy, sy = n[2] * dx - n[0] * dz, sz = n[0] * dy - n[1] * dx;
  const h = width * 0.72 / (Math.hypot(sx, sy, sz) || 1e-6);
  sx *= h; sy *= h; sz *= h;
  const first = w.n;
  for (let k = 0; k < 6; k++) {
    const s = l * ALONG[k], cx = a[0] + dx * s, cy = a[1] + dy * s, cz = a[2] + dz * s, q = WIDE[k];
    if (k === 0 || k === 5) w.v(cx, cy, cz, color, ALONG[k], 0, kind, part);
    else {
      w.v(cx - sx * q, cy - sy * q, cz - sz * q, color, ALONG[k], -1, kind, part);
      w.v(cx + sx * q, cy + sy * q, cz + sz * q, color, ALONG[k], 1, kind, part);
    }
  }
  w.tri(first, first + 1, first + 2);
  for (let k = 0; k < 3; k++) { const i = first + 1 + k * 2; w.tri(i, i + 2, i + 1); w.tri(i + 1, i + 2, i + 3); }
  w.tri(first + 7, first + 9, first + 8);
}

// Body, head and beak: solid shapes with the shading painted into their colours.
function bodyGeometry(i, ink, body) {
  const pos = [], tint = [], fx = [], idx = [];
  const add = (geo, centre, radii, paint) => {
    const p = geo.attributes.position, nrm = geo.attributes.normal, base = pos.length / 3, c = new THREE.Color();
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
      pos.push(centre[0] + x * radii[0], centre[1] + y * radii[1], centre[2] + z * radii[2]);
      paint(c, x, y, z);
      c.multiplyScalar(0.74 + 0.3 * nrm.getY(k) + 0.08 * nrm.getX(k));
      tint.push(c.r, c.g, c.b); fx.push(0, 0, 2, 0);
    }
    for (let k = 0; k < geo.index.count; k++) idx.push(base + geo.index.getX(k));
  };
  const ball = new THREE.SphereGeometry(1, 22, 14);
  const stops = [ink.deep, ink.mid, ink.light, ink.mid, ink.base];
  add(ball, body.centre, body.radii, (c, x) => {
    const g = (x * 0.5 + 0.5) * 4, k = Math.min(3, Math.floor(g));
    c.copy(stops[k]).lerp(stops[k + 1], g - k);
  });
  add(ball, [0, 3.5, -24], [body.radii[0] * 0.8, 6.3, 8.6], (c, x, y, z) => {
    c.copy(ink.deep).lerp(ink.base, 0.5 + 0.5 * y);
    if (i === 1) c.lerp(ink.face, 0.72 - 0.3 * z);            // the eagle's golden nape
    else c.lerp(ink.face, Math.max(0, -z) * 0.35);
  });
  const beak = new THREE.ConeGeometry(1, 1, 10).rotateX(-Math.PI / 2);
  add(beak, [0, 1.6, -34], [2.1, 2.3, 6.5], (c, x, y, z) => c.copy(ink.beak).lerp(ink.deep, Math.max(0, -z)));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
  g.setAttribute('fx', new THREE.Float32BufferAttribute(fx, 4));
  g.setIndex(idx);
  return g;
}

export function createBird(i) {
  const eagle = i === 1, swift = i === 2, pip = i === 0;
  const ink = Object.fromEntries(Object.entries(INKS[i]).map(([k, v]) => [k, new THREE.Color(v)]));
  const width = swift ? 6.4 : 9.3;
  const body = { centre: [0, 0, 2], radii: [width, width * 0.78, 27] };
  const rims = { '1': new THREE.Color(RIMS[1]), '-1': new THREE.Color(RIMS[-1]) };
  const bandStops = [ink.mid, ink.light, ink.mid, ink.deep];
  const band = { '1': [], '-1': [] };
  for (const side of [1, -1]) for (let k = 0; k <= 30; k++) {
    const g = Math.min(2.999, k / 30 * 3.2), n = Math.floor(g), c = bandStops[n].clone().lerp(bandStops[n + 1], g - n);
    band[side].push([c.clone().lerp(rims[side], 0.4), c]);
  }
  const normals = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const uniforms = {
    uNormals: { value: normals }, uSun: { value: SUN }, uOpacity: { value: 1 },
    uBar: { value: new THREE.Color('#b9c9d0') }, uShaft: { value: new THREE.Color('#ebe7d4') },
  };
  const material = (extra) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, ...extra });

  const solid = new THREE.Mesh(bodyGeometry(i, ink, body), material({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const w = new Writer();
  // Feathers are drawn in the order they are written and never hide one another.
  const feathers = new THREE.Mesh(new THREE.BufferGeometry(), material({ side: THREE.DoubleSide, depthWrite: false }));
  solid.frustumCulled = feathers.frustumCulled = false;
  const group = new THREE.Group();
  group.add(solid, feathers);
  group.scale.setScalar(SPANS[i] / 200);
  group.rotation.order = 'YXZ';

  const edge = (t) => swift ? -8 - 66 * t + 109 * t * t : eagle ? -8 - 7 * Math.sin(t * Math.PI) + 8 * t * t : -8 - 18 * Math.sin(t * 3.1) + 19 * t * t;
  const back = (t) => swift ? 14 + 24 * t * t : eagle ? 24 + 4 * Math.sin(t * 3) : 19 + 6 * t;
  const A = [0, 0, 0], B = [0, 0, 0], N = [0, 1, 0], UP = [0, 1, 0];
  const top = (x, z) => {
    const q = 1 - (x / body.radii[0]) ** 2 - ((z - body.centre[2]) / body.radii[2]) ** 2;
    return body.centre[1] + body.radii[1] * Math.sqrt(Math.max(0, q)) + 0.6;
  };

  function write(b) {
    const flap = b.phase * tau, amount = b.flap, fold = b.tuck;
    const shoulder = 0.105 + amount * 0.68 * Math.cos(flap), wrist = -0.055 + amount * 0.85 * Math.cos(flap - 0.74);
    const cs = Math.cos(shoulder), ss = Math.sin(shoulder), cw = Math.cos(wrist), sw = Math.sin(wrist), bob = 0.55 * Math.sin(flap);
    const point = (o, side, t, depth) => {
      const upper = Math.min(0.46, t), outer = Math.max(0, t - 0.46);
      o[0] = side * 100 * (upper * cs + outer * cw * (1 - 0.76 * fold));
      o[1] = 100 * (upper * ss + outer * sw) + bob * t;
      o[2] = depth + outer * 85 * fold;
    };
    normals[1].set(-ss, cs, 0); normals[2].set(-sw, cw, 0); normals[3].set(ss, cs, 0); normals[4].set(sw, cw, 0);
    const section = (side, t) => (side > 0 ? 1 : 3) + (t > 0.46 ? 1 : 0);
    const facing = (side, t) => { const outer = t > 0.46; N[0] = -side * (outer ? sw : ss); N[1] = outer ? cw : cs; N[2] = 0; return N; };

    w.begin();
    const tail = swift ? 6 : 12;
    for (let k = 0; k < tail; k++) {
      const t = k / (tail - 1) * 2 - 1;
      const z = swift ? 36 + 24 * t * t : eagle ? 54 - 7 * t * t : 48 - 5 * t * t;
      A[0] = 3 * t; A[1] = 1; A[2] = 7;
      B[0] = t * (swift ? 13 : 11) * (1 - 0.3 * fold); B[1] = 0; B[2] = z;
      plume(w, A, B, swift ? 4 : 3.15, UP, k % 2 ? ink.base : ink.mid, pip ? 1 : 0, 0);
    }
    for (const side of [-1, 1]) {
      // Overlapping secondaries, primaries and coverts form one continuous wing.
      let prev = -1;
      for (let j = 0; j <= 22; j++) {
        const t = j / 22, part = section(side, t);
        point(A, side, t, edge(t)); point(B, side, t, back(t) - 4);
        const a = w.v(A[0], A[1], A[2], ink.base, 0, 0, 2, part); w.v(B[0], B[1], B[2], ink.base, 0, 0, 2, part);
        if (prev >= 0) { w.tri(prev, a, prev + 1); w.tri(prev + 1, a, a + 1); }
        prev = a;
      }
      const n = 24;
      for (let k = n; k > 0; k--) {
        const t = k / n, hand = t > 0.52, baseT = hand ? 0.36 + (t - 0.52) * 0.67 : t * 0.73;
        const tipZ = back(t) + (eagle && t > 0.75 ? (1 - t) * -78 : 0) - (pip ? 13 * t ** 7 : 0);
        const out = t + (eagle && t > 0.76 ? 0.04 * Math.sin(t * 13) : 0);
        point(B, side, out, tipZ); point(A, side, baseT, edge(baseT) + 0.5);
        plume(w, A, B, 6.4 * (t > 0.87 && !eagle ? 0.74 : 1), facing(side, t), k % 3 === 0 ? ink.deep : k % 3 === 1 ? ink.base : ink.mid, pip && t < 0.73 ? 1 : 0, section(side, t));
      }
      for (let row = 0; row < 3; row++) {
        for (let k = 22; k >= 1; k--) {
          const t = (k / 22) * (0.98 - row * 0.09), u = t * (0.84 + row * 0.018);
          point(A, side, u, edge(u)); point(B, side, t, lerp(edge(t), back(t), 0.7 - row * 0.19));
          plume(w, A, B, 5.65, facing(side, t), [ink.mid, ink.cover, ink.light][row], 0, section(side, t));
        }
      }
      prev = -1;
      for (let k = 0; k <= 30; k++) {
        const t = k / 30, part = section(side, t), c = band[side][k];
        point(A, side, t, edge(t)); point(B, side, t, edge(t) + Math.sin(Math.PI * t) * 9 + 1);
        const a = w.v(A[0], A[1], A[2], c[0], 0, 0, 2, part); w.v(B[0], B[1], B[2], c[1], 0, 0, 2, part);
        if (prev >= 0) { w.tri(prev, a, prev + 1); w.tri(prev + 1, a, a + 1); }
        prev = a;
      }
    }
    // Small feathers along the back, laid over the body.
    for (let j = 0; j < 8; j++) {
      const rowWidth = width * (1 - 0.32 * Math.abs(j - 3) / 4), z = body.centre[2] + (3 - j) * 6.6;
      for (let k = -2; k <= 2; k++) {
        const x = rowWidth * k * 0.42;
        A[0] = x; A[2] = z - 8; A[1] = top(x, A[2]);
        B[0] = x * 1.1; B[2] = z + 7; B[1] = top(B[0], B[2]);
        plume(w, A, B, 2.9, UP, eagle && j > 5 ? ink.nape : (k + j) % 2 ? ink.mid : ink.cover, 0, 0);
      }
    }
    if (w.live) feathers.geometry.attributes.position.needsUpdate = true;
    else feathers.geometry = w.geometry();
  }

  return {
    group,
    // b is a racer from race.js; pitch and yaw are in radians, opacity 0 to 1.
    update(b, pitch = 0, yaw = 0, opacity = 1) {
      write(b);
      group.rotation.set(pitch, yaw, -b.bank);
      uniforms.uOpacity.value = opacity;
      group.visible = opacity > 0.01;
    },
    order(n) { solid.renderOrder = n; feathers.renderOrder = n + 0.05; },
  };
}
