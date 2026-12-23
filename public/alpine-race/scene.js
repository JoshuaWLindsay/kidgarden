// The lake as a three.js scene: a chase camera 12 m behind Pip, the painted
// mountains as a distant backdrop, and water, islands, rings and birds in 3D.
// World axes: x to the right, y up, and the course runs toward -z (z = -distance).
// The rules stay in race.js; course, radius, clamp and mix come from there.
import * as THREE from './vendor/three.module.min.js';
import { createBird, SPANS } from './birds.js';

const BACK = 12;                       // camera distance behind Pip, metres
const WATERLINE = 608 / 941;           // where the water starts in lake.webp, from the top
const V0 = 1 - WATERLINE, BELOW = 0.05;
const FAR = 2500;                      // how far away the painted backdrop hangs
const TUBE = [0.19, 0.8];              // ring thickness close up, and its far-away limit

const waterVertex = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// The painted water keeps its place under the horizon, as in the picture.
// Swell and glints are fixed to the lake, so they rush past as the birds fly.
const waterFragment = /* glsl */ `
uniform sampler2D uLake;
uniform vec3 uEye;
uniform float uTanMax, uAcross, uShift, uV0, uTime;
varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float ahead = max(uEye.z - vWorld.z, 0.01);
  float down = clamp(uEye.y / ahead / uTanMax, 0.0, 1.0);
  float near = exp(-ahead / 110.0);
  float swell = sin(vWorld.z * 0.52 + 2.3 * sin(vWorld.x * 0.11) + uTime * 0.9) * sin(vWorld.x * 0.27 + vWorld.z * 0.06 - uTime * 0.4);
  vec2 uv = vec2(0.5 + (vWorld.x - uEye.x) / ahead * uAcross + uShift, uV0 * (1.0 - down));
  uv += vec2(0.004, 0.006) * swell * near;
  vec3 col = texture2D(uLake, uv).rgb;
  col *= 1.0 + 0.085 * swell * near;
  vec2 g = vec2(vWorld.x / 3.0, vWorld.z / 2.4), cell = floor(g), f = fract(g) - 0.5;
  float h = hash(cell);
  vec2 at = (f - 0.25 * (vec2(hash(cell + 3.7), hash(cell + 9.1)) - 0.5)) / vec2(0.34, 0.085);
  float glint = step(0.78, h) * smoothstep(1.0, 0.35, length(at));
  float twinkle = 0.09 + 0.15 * (0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0));
  vec3 spark = h > 0.9 ? vec3(1.0, 0.74, 0.35) : vec3(0.71, 0.95, 1.0);
  col += spark * glint * twinkle * 1.6 * smoothstep(190.0, 40.0, ahead);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

// Soft shading over the scenery so the titles and gauges stay readable.
const veilFragment = /* glsl */ `
uniform float uIntro, uAspect, uHorizon;
varying vec2 vUv;
void main() {
  float y = 1.0 - vUv.y;                                   // 0 at the top of the screen
  float top = 0.52 * clamp(1.0 - y / 0.34, 0.0, 1.0);
  float bottom = mix(0.54, 0.92, uIntro) * clamp((y - 0.62) / 0.38, 0.0, 1.0);
  vec2 d = (vUv - vec2(0.86, 1.0 - uHorizon * 0.53)) * vec2(1.0, 1.0 / uAspect);
  float sun = 0.13 * clamp(1.0 - length(d) / 0.42, 0.0, 1.0);
  vec3 col = mix(vec3(0.0, 0.006, 0.02), vec3(0.0, 0.007, 0.022), step(0.5, y));
  float a = max(top, bottom);
  col = mix(vec3(1.0, 0.79, 0.38), col, a / max(a + sun, 0.001));
  gl_FragColor = vec4(col, a + sun * (1.0 - a));
  #include <colorspace_fragment>
}`;

export function createWorld(canvas, lakeImage, islandImage) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x0b3552);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera();
  let W = 1, H = 1, focus = 1, lift = 1, zoom = 1;

  const texture = (image) => { const t = new THREE.Texture(image); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const lakeTex = texture(lakeImage), islandTex = texture(islandImage);
  lakeTex.anisotropy = islandTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const card = (v0) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };

  // Mountains and sky, kept at the horizon however the camera moves.
  const backdrop = new THREE.Mesh(card(V0 - BELOW), new THREE.MeshBasicMaterial({ map: lakeTex, depthTest: false, depthWrite: false }));
  backdrop.frustumCulled = false; backdrop.renderOrder = -3;

  const waterUniforms = { uLake: { value: lakeTex }, uEye: { value: new THREE.Vector3() }, uTanMax: { value: 1 }, uAcross: { value: 1 }, uShift: { value: 0 }, uV0: { value: V0 }, uTime: { value: 0 } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: waterUniforms, vertexShader: waterVertex, fragmentShader: waterFragment }));
  water.frustumCulled = false; water.renderOrder = -2;

  const veilUniforms = { uIntro: { value: 0 }, uAspect: { value: 1 }, uHorizon: { value: 0.39 } };
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: veilUniforms, fragmentShader: veilFragment, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  }));
  veil.frustumCulled = false; veil.renderOrder = 300;
  scene.add(backdrop, water, veil);

  // Wooded islands along both shores, each with a faint reflection.
  const islandCard = card(1 - 0.924);
  const islands = Array.from({ length: 26 }, (_, j) => {
    const side = j % 2 ? 1 : -1, w = 30 + 18 * (1 + Math.sin(j * 18.3));
    const a = { x: side * (30 + w * 0.48 + 7 * Math.cos(j * 3.9)), d: 35 + j * 32, w, h: w * (0.3 + 0.13 * Math.sin(j * 5.39)) };
    const make = (flip, extra) => {
      const m = new THREE.Mesh(islandCard, new THREE.MeshBasicMaterial({ map: islandTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra }));
      m.scale.set((j % 2 ? -1 : 1) * a.w, flip * a.h * 0.924, 1);
      m.position.set(a.x, 0, -a.d);
      scene.add(m);
      return m;
    };
    return { ...a, land: make(1), mirror: make(-0.75, { depthTest: false }) };
  });

  scene.add(new THREE.HemisphereLight(0xffffff, 0x54798f, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0cf, 2.4);
  scene.add(sun, sun.target);

  // Gold rings. A second copy of the shape lets a far ring grow thicker instead of vanishing.
  const ringShape = new THREE.TorusGeometry(radius, TUBE[0], 10, 96);
  ringShape.morphAttributes.position = [new THREE.TorusGeometry(radius, TUBE[1], 10, 96).attributes.position];
  const gold = new THREE.Color('#ffc233'), goldGlow = new THREE.Color('#b25c00'), pale = new THREE.Color('#ffe9b8'), paleGlow = new THREE.Color('#8d7a55');
  const cleared = new THREE.Color('#fff7d1'), missed = new THREE.Color('#8fa6b5');
  // Wrap a single peppermint stripe texture around the same torus and hit area.
  let stripes = null;
  if (gardenSeason.active()) {
    const stripe = document.createElement('canvas');
    stripe.width = stripe.height = 128;
    const brush = stripe.getContext('2d');
    brush.fillStyle = '#fffaf0';
    brush.fillRect(0, 0, 128, 128);
    brush.fillStyle = '#db1635';
    for (const x of [-128, 0, 128]) {
      brush.beginPath();
      brush.moveTo(x, 0); brush.lineTo(x + 58, 0);
      brush.lineTo(x + 186, 128); brush.lineTo(x + 128, 128);
      brush.fill();
    }
    stripes = new THREE.CanvasTexture(stripe);
    stripes.wrapS = THREE.RepeatWrapping;
    stripes.repeat.x = 16;
    stripes.colorSpace = THREE.SRGBColorSpace;
  }
  const rings = course.map((g) => {
    const material = new THREE.MeshPhongMaterial({ map: stripes, transparent: true, shininess: 70, specular: 0xfff1c0 });
    const mesh = new THREE.Mesh(ringShape, material);
    const halo = new THREE.Mesh(ringShape, new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
    mesh.position.set(g.x, g.y, -g.d); halo.position.copy(mesh.position);
    mesh.visible = halo.visible = false;
    scene.add(mesh, halo);
    return { mesh, halo, material };
  });
  // Four pointers on the ring to fly through next.
  const pointers = new THREE.Group();
  const pointerMaterial = new THREE.MeshPhongMaterial({ color: 0xffd35d, emissive: 0x9a5a00, transparent: true, shininess: 50 });
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.15, 14), pointerMaterial);
    tip.position.set(Math.cos(a) * (radius - 0.12), Math.sin(a) * (radius - 0.12), 0);
    tip.rotation.z = a + Math.PI / 2;
    tip.scale.z = 0.55;
    pointers.add(tip);
  }
  scene.add(pointers);

  const blot = document.createElement('canvas'); blot.width = blot.height = 64;
  const ink = blot.getContext('2d'), fade = ink.createRadialGradient(32, 32, 2, 32, 32, 31);
  fade.addColorStop(0, '#000d'); fade.addColorStop(0.55, '#0006'); fade.addColorStop(1, '#0000');
  ink.fillStyle = fade; ink.fillRect(0, 0, 64, 64);
  const blotTex = new THREE.CanvasTexture(blot);
  const birds = [0, 1, 2].map((i) => {
    const bird = createBird(i);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blotTex, transparent: true, depthTest: false, depthWrite: false }));
    shadow.renderOrder = 60;
    scene.add(bird.group, shadow);
    return { ...bird, shadow };
  });

  // The 2D game drew with focal length `focus` and the horizon above centre.
  // This sets up the same view, so rings sit where players expect them.
  function aim(x, y, z, roll, horizonPx, f) {
    cam.position.set(x, y, z);
    cam.rotation.set(0, 0, roll);
    cam.updateMatrixWorld();
    const n = 0.5;
    cam.projectionMatrix.makePerspective(-W / 2 / f * n, W / 2 / f * n, horizonPx / f * n, -(H - horizonPx) / f * n, n, 6000);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    zoom = f;
    sun.position.set(x + 30, y + 45, z + 50); sun.target.position.set(x, y, z - 40);
  }
  function scenery(drift, horizonPx, t, intro) {
    const wide = Math.max(W * 1.3, H * 2), tall = wide * 941 / 1672, perPx = FAR / focus;
    backdrop.scale.set(wide * perPx, tall * (WATERLINE + BELOW) * perPx, 1);
    backdrop.position.set(cam.position.x - drift * W * 0.0016 * perPx, cam.position.y - tall * BELOW * perPx, cam.position.z - FAR);
    water.position.set(cam.position.x, 0, cam.position.z - 3900);
    waterUniforms.uEye.value.copy(cam.position);
    // A little more water than the 2D framing showed, for the wider boost view and the banked camera.
    waterUniforms.uTanMax.value = (H - (intro ? 0.645 : 0.39) * H) / focus * (intro ? 1.05 : 1.3);
    waterUniforms.uAcross.value = focus / wide;
    waterUniforms.uShift.value = drift * W * 0.0016 / wide;
    waterUniforms.uTime.value = t;
    veilUniforms.uIntro.value = intro ? 1 : 0; veilUniforms.uAspect.value = W / H; veilUniforms.uHorizon.value = horizonPx / H;
  }

  let watching = null, gate = 0, hits = 0;
  const passed = [];                    // whether Pip cleared each ring behind it

  function courseView(r, t) {
    const p = r.birds[0];
    if (watching !== r || p.gate < gate) { watching = r; gate = 0; hits = 0; passed.length = 0; }
    while (gate < p.gate) { passed[gate] = p.hits > hits; hits = p.hits; gate++; }

    const horizon = H * (0.39 + p.dy * 0.002);
    aim(p.x - clamp(p.dx * 0.045, -0.7, 0.7), p.y + lift - clamp(p.dy * 0.03, -0.45, 0.45), -(p.d - BACK), -p.bank * 0.2, horizon, focus * (1 - 0.07 * p.tuck));
    scenery(p.x, horizon, t, false);

    for (const a of islands) {
      const z = a.d - p.d + BACK, show = z > 5 && z < 420, alpha = clamp(1 - z / 420, 0, 0.97);
      a.land.visible = a.mirror.visible = show;
      a.land.material.opacity = alpha; a.mirror.material.opacity = alpha * 0.28;
      a.land.renderOrder = 100 + (420 - z) / 5; a.mirror.renderOrder = 10 + (420 - z) / 5;
    }

    pointers.visible = false;
    rings.forEach((ring, i) => {
      const g = course[i], z = g.d - p.d + BACK, next = i - p.gate;
      const behind = next === -1 && z > 1.5;
      ring.mesh.visible = behind || (next >= 0 && next < 4);
      ring.halo.visible = next === 0;
      if (!ring.mesh.visible) return;
      const tube = Math.max(TUBE[0], 1.25 * z / zoom), thick = (tube - TUBE[0]) / (TUBE[1] - TUBE[0]);
      ring.mesh.morphTargetInfluences[0] = thick;
      ring.mesh.renderOrder = 2000 - (g.d - p.d);
      const m = ring.material;
      if (behind) {
        // Flying through: a cleared ring flashes and widens, a missed one goes grey.
        const u = clamp(1 - (z - 1.5) / (BACK - 1.5), 0, 1);
        m.color.copy(passed[i] ? cleared : missed); m.emissive.copy(passed[i] ? gold : missed).multiplyScalar(passed[i] ? 0.8 : 0.25);
        m.opacity = (passed[i] ? 0.95 : 0.6) * (1 - u * u);
        ring.mesh.scale.setScalar(passed[i] ? 1 + 0.16 * u : 1);
      } else {
        ring.mesh.scale.setScalar(1);
        m.color.copy(next ? pale : gold);
        m.emissive.copy(next ? paleGlow : goldGlow).multiplyScalar(next ? 1 : 0.8 + 0.16 * Math.sin(t * 5));
        if (stripes) {
          m.color.set(0xffffff);
          m.emissive.multiplyScalar(0.16);
        }
        m.opacity = next ? 0.5 / next : 1;
      }
      m.depthWrite = m.opacity > 0.45;
      if (next === 0) {
        ring.halo.morphTargetInfluences[0] = (tube * 2.6 - TUBE[0]) / (TUBE[1] - TUBE[0]);
        ring.halo.renderOrder = ring.mesh.renderOrder - 0.2;
        ring.halo.material.opacity = 0.16 + 0.06 * Math.sin(t * 5);
        pointers.visible = true;
        pointers.position.copy(ring.mesh.position);
        pointers.scale.setScalar(tube / TUBE[0]);
        pointers.children.forEach((tip, k) => { const a = k * Math.PI / 2, at = (radius - 0.12) * TUBE[0] / tube; tip.position.set(Math.cos(a) * at, Math.sin(a) * at, 0); tip.renderOrder = ring.mesh.renderOrder + 0.1; });
      }
    });

    for (const b of r.birds) {
      const bird = birds[b.i], rel = b.d - p.d;
      const opacity = b.i && rel < 0 ? clamp(1 + rel / 3.5, 0, 1) : 1;   // a rival dropping behind fades out
      bird.update(b, 0.17 + clamp(b.dy * 0.011, -0.16, 0.2) - 0.05 * b.tuck, -clamp(b.dx * 0.012, -0.2, 0.2), opacity);
      bird.group.position.set(b.x, b.y, -b.d);
      bird.order(2000 - rel + 0.3);
      bird.shadow.visible = opacity > 0.01;
      bird.shadow.position.set(b.x, 0, -b.d);
      bird.shadow.scale.set(SPANS[b.i] * (0.9 + b.y * 0.03), 1, SPANS[b.i] * (1.5 + b.y * 0.05));
      bird.shadow.material.opacity = 0.34 * opacity * clamp(1.2 - b.y / 36, 0.25, 1);
    }
  }

  // The start screen: the three racers hanging in the air over the lake.
  function introView(r, t) {
    const horizon = H * 0.645, eye = 9, z = -t * 1.4;
    aim(0, eye, z, 0, horizon, focus);
    scenery(0, horizon, t, true);
    for (const a of islands) a.land.visible = a.mirror.visible = false;
    for (const ring of rings) ring.mesh.visible = ring.halo.visible = false;
    pointers.visible = false;
    const size = Math.min(W * 0.22, H * 0.38);
    for (const b of r.birds) {
      const i = b.i, bird = birds[i], perMetre = size * [1.42, 1.07, 0.79][i] / SPANS[i];
      const pose = { ...b, tuck: 0, phase: t * 0.58 + 0.28 * i, flap: 0.12 + 0.13 * Math.cos(t * 1.4 + i), bank: [-0.07, 0.19, -0.22][i] + 0.06 * Math.sin(t + i) };
      bird.update(pose, 0.62, 0, 1);
      bird.group.position.set(([0.5, 0.207, 0.793][i] - 0.5) * W / perMetre, eye - ((i ? 0.434 : 0.531) * H + 3 * Math.sin(t + i) - horizon) / perMetre, z - focus / perMetre);
      bird.order(2000 - focus / perMetre);
      bird.shadow.visible = false;
    }
  }

  const spot = new THREE.Vector3();
  return {
    resize(width, height, dpr, focal, rise) {
      W = width; H = height; focus = focal; lift = rise;
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
    },
    // view: { intro, race, t }
    render(view) {
      if (view.intro) introView(view.race, view.t); else courseView(view.race, view.t);
      renderer.render(scene, cam);
    },
    // Where a point on the course lands on screen: [x, y, pixels per metre there].
    project(x, y, d) {
      spot.set(x, y, -d).applyMatrix4(cam.matrixWorldInverse);
      const depth = -spot.z;
      spot.applyMatrix4(cam.projectionMatrix);
      return [(spot.x + 1) * W / 2, (1 - spot.y) * H / 2, depth > 0.01 ? zoom / depth : 0];
    },
    span: (i) => SPANS[i],
    dispose() { renderer.dispose(); },
  };
}

// app.js waits for this; it is a classic script, so it cannot import.
try { boot(createWorld); } catch (e) { console.error(e); }
