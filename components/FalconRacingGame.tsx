'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BEST_TIME_KEY, COURSE, crossesRing, formatTime, RING_RADIUS } from '@/lib/falcon-race';
import { DEFAULT_WING_STROKES, FalconFlightAudio, findWingStrokes, passedCue, SOUND_PREF_KEY } from '@/lib/falcon-audio';

type Phase = 'loading' | 'ready' | 'racing' | 'paused' | 'finished' | 'error';
type Hud = { phase: Phase; time: number; rings: number; boost: number; speed: number; message: string };
const initial: Hud = { phase: 'loading', time: 0, rings: 0, boost: 100, speed: 0, message: '' };

export default function FalconRacingGame() {
  const mount = useRef<HTMLDivElement>(null);
  const controls = useRef({ start: () => {}, pause: () => {}, key: (_code: string, _pressed: boolean) => {} });
  const [hud, setHud] = useState<Hud>(initial);
  const [best, setBest] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const soundWanted = useRef(true);
  const audio = useRef<FalconFlightAudio | null>(null);
  const setSound = useCallback((on: boolean) => {
    soundWanted.current = on;
    setSoundOn(on);
    audio.current?.setMuted(!on);
    try { localStorage.setItem(SOUND_PREF_KEY, on ? 'on' : 'off'); } catch { /* The choice still lasts for this visit. */ }
  }, []);

  // Sound is on unless this browser remembers the player turning it off.
  useEffect(() => {
    try {
      if (localStorage.getItem(SOUND_PREF_KEY) === 'off') { soundWanted.current = false; setSoundOn(false); }
    } catch { /* Storage is optional. */ }
  }, []);

  useEffect(() => {
    const container = mount.current!;
    let disposed = false;
    let frame = 0;
    let state = { ...initial };
    let bestTime: number | null = null;
    try {
      const stored = Number(localStorage.getItem(BEST_TIME_KEY));
      if (Number.isFinite(stored) && stored > 0) bestTime = stored;
    } catch { /* Racing still works when storage is disabled. */ }
    setBest(bestTime);
    setHud(state);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setHud({ ...state, phase: 'error', message: 'The 3D sky needs WebGL. Try a browser with hardware acceleration enabled.' });
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    const sound = new FalconFlightAudio(!soundWanted.current);
    audio.current = sound;
    renderer.domElement.setAttribute('aria-label', '3D falcon racing course. Steer with arrow keys or W A S D.');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#91cde5');
    scene.fog = new THREE.Fog('#b5dce5', 65, 210);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
    scene.add(new THREE.HemisphereLight('#fff7db', '#48766b', 2.5));
    const sun = new THREE.DirectionalLight('#fff5d4', 3);
    sun.position.set(-20, 40, 15);
    scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 1400), new THREE.MeshStandardMaterial({ color: '#77a887', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -9, -200);
    scene.add(ground);
    // Deterministic scenery keeps every attempt on the same course.
    const hillGeometry = new THREE.ConeGeometry(1, 1, 7);
    const hillMaterial = new THREE.MeshStandardMaterial({ color: '#5e927c', flatShading: true });
    for (let i = 0; i < 60; i++) {
      const hill = new THREE.Mesh(hillGeometry, hillMaterial);
      const height = 10 + (i * 7 % 23);
      hill.scale.set(12 + i % 9, height, 18);
      hill.position.set((i % 2 ? 1 : -1) * (32 + i * 13 % 70), height / 2 - 9, 30 - i * 9);
      scene.add(hill);
    }
    const cloudGeometry = new THREE.IcosahedronGeometry(1, 1);
    const cloudMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
    for (let i = 0; i < 42; i++) {
      const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial);
      cloud.scale.set(7 + i % 5, 1.5 + i % 3, 3);
      cloud.position.set((i % 2 ? 1 : -1) * (18 + i * 7 % 55), 24 + i % 12, 20 - i * 12);
      scene.add(cloud);
    }
    const ringGeometry = new THREE.TorusGeometry(RING_RADIUS, 0.16, 12, 64);
    const rings = COURSE.map((point) => {
      const ring = new THREE.Mesh(ringGeometry, new THREE.MeshStandardMaterial({ color: '#ffdd6e', emissive: '#d28a13', emissiveIntensity: 0.3, metalness: 0.35, roughness: 0.35 }));
      ring.position.copy(point);
      scene.add(ring);
      return ring;
    });
    const bird = new THREE.Group();
    scene.add(bird);
    const position = new THREE.Vector3(0, 8, 0);
    const velocity = new THREE.Vector2();
    const keys = new Set<string>();
    let mixer: THREE.AnimationMixer | undefined;
    let active: THREE.AnimationAction | undefined;
    const actions: Record<string, THREE.AnimationAction> = {};
    // When in the Flap loop each wing stroke happens, so its sound lands on the movement.
    let strokes = DEFAULT_WING_STROKES;
    let flapClock: number | null = null;
    const animateBird = (name: string) => {
      const next = actions[name];
      if (!next || next === active) return;
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      active?.crossFadeTo(next, 0.22, false);
      active = next;
    };
    function disposeObject(object: THREE.Object3D) {
      object.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
          material.dispose();
        }
      });
    }
    new GLTFLoader().load('/models/falcon/peregrine_falcon.glb', (gltf) => {
      if (disposed) { disposeObject(gltf.scene); return; }
      gltf.scene.rotation.y = Math.PI;
      gltf.scene.scale.setScalar(1.05);
      gltf.scene.position.y = -0.8;
      bird.add(gltf.scene);
      // Play the Flap clip through once, unseen, and note how high the wing tip is at each moment.
      const flapClip = gltf.animations.find((clip) => clip.name === 'Flap');
      const wingTip = gltf.scene.getObjectByName('tipL');
      if (flapClip && wingTip) {
        const probe = new THREE.AnimationMixer(gltf.scene);
        probe.clipAction(flapClip).play();
        const at = new THREE.Vector3();
        const heights = Array.from({ length: 40 }, (_, i) => {
          probe.setTime((i / 40) * flapClip.duration);
          gltf.scene.updateMatrixWorld(true);
          return wingTip.getWorldPosition(at).y;
        });
        probe.stopAllAction();
        probe.uncacheRoot(gltf.scene);
        strokes = findWingStrokes(heights, flapClip.duration) ?? DEFAULT_WING_STROKES;
      }
      mixer = new THREE.AnimationMixer(gltf.scene);
      gltf.animations.forEach((clip) => { actions[clip.name] = mixer!.clipAction(clip); });
      animateBird('Glide');
      state.phase = 'ready';
      setHud({ ...state });
    }, undefined, () => {
      if (!disposed) {
        state.phase = 'error';
        state.message = 'Pip could not load. Check your connection and try again.';
        setHud({ ...state });
      }
    });
    const publish = () => setHud({ ...state });
    let exhausted = false;
    const start = () => {
      if (state.phase === 'loading' || state.phase === 'error') return;
      state = { ...initial, phase: 'racing', message: 'Follow the golden rings!' };
      position.set(0, 8, 0);
      velocity.set(0, 0);
      keys.clear();
      exhausted = false;
      rings.forEach((ring) => { ring.visible = true; });
      container.focus();
      sound.startFlight();
      publish();
    };
    const pause = () => {
      if (state.phase !== 'racing' && state.phase !== 'paused') return;
      state.phase = state.phase === 'racing' ? 'paused' : 'racing';
      keys.clear();
      if (state.phase === 'paused') sound.pause(); else sound.resume();
      publish();
    };
    controls.current = { start, pause, key: (code, pressed) => { if (pressed) keys.add(code); else keys.delete(code); } };
    const codes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight'];
    const keydown = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest('button, a, input')) return;
      if (codes.includes(event.code)) { event.preventDefault(); keys.add(event.code); }
      if (!event.repeat && (event.code === 'KeyP' || event.code === 'Escape')) pause();
      if (!event.repeat && event.code === 'Enter' && (state.phase === 'ready' || state.phase === 'finished')) start();
      if (!event.repeat && event.code === 'KeyR') start();
      if (!event.repeat && event.code === 'KeyM') setSound(!soundWanted.current);
    };
    const keyup = (event: KeyboardEvent) => { keys.delete(event.code); };
    const loseFocus = () => { keys.clear(); if (state.phase === 'racing') pause(); };
    const visibility = () => { if (document.hidden) loseFocus(); };
    container.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', loseFocus);
    document.addEventListener('visibilitychange', visibility);
    const resize = new ResizeObserver(() => {
      const { width, height } = container.getBoundingClientRect();
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    });
    resize.observe(container);
    const contextLost = (event: Event) => {
      event.preventDefault();
      state.phase = 'error';
      state.message = 'The 3D view was interrupted. Reload the sky to race again.';
      sound.pause();
      publish();
    };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);
    let previous = performance.now();
    let lastHud = 0;
    let flightTime = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const elapsed = (now - previous) / 1000;
      const dt = Math.min(elapsed, 0.05);
      previous = now;
      if (state.phase !== 'paused') flightTime += dt;
      if (state.phase === 'racing') {
        const x = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
        const y = Number(keys.has('ArrowUp') || keys.has('KeyW')) - Number(keys.has('ArrowDown') || keys.has('KeyS'));
        const boostHeld = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight');
        if (!boostHeld || state.boost >= 25) exhausted = false;
        const boosting = boostHeld && !exhausted && state.boost > 0;
        state.boost = THREE.MathUtils.clamp(state.boost + (boosting ? -32 : 18) * dt, 0, 100);
        if (state.boost === 0) exhausted = true;
        const speed = boosting ? 31 : 18;
        state.speed = speed;
        sound.setBoost(boosting);
        velocity.lerp(new THREE.Vector2(x * 10, y * 8), 1 - Math.exp(-7 * dt));
        const from = position.clone();
        position.x = THREE.MathUtils.clamp(position.x + velocity.x * dt, -15, 15);
        position.y = THREE.MathUtils.clamp(position.y + velocity.y * dt, 2, 18);
        position.z -= speed * dt;
        state.time += elapsed;
        const ring = COURSE[state.rings];
        const crossed = crossesRing(from, position, ring);
        if (crossed === true) {
          rings[state.rings].visible = false;
          state.rings++;
          state.message = state.rings === COURSE.length ? 'Course complete!' : `Nice flying! Ring ${state.rings} cleared.`;
          if (state.rings === COURSE.length) {
            state.phase = 'finished';
            if (bestTime === null || state.time < bestTime) {
              bestTime = state.time;
              setBest(bestTime);
              state.message = 'New personal best!';
              try { localStorage.setItem(BEST_TIME_KEY, String(bestTime)); } catch { /* Session best remains available. */ }
            }
            keys.clear();
            sound.finish();
            publish();
          }
        } else if (crossed === false) {
          state.time += 3;
          position.set(ring.x, ring.y, ring.z + 16);
          velocity.set(0, 0);
          state.message = 'Missed ring · +3 seconds. Line up and try again!';
        }
        animateBird(boosting ? 'Dive' : x < 0 ? 'Bank_Left' : x > 0 ? 'Bank_Right' : y > 0 ? 'Flap' : 'Glide');
        bird.rotation.z = THREE.MathUtils.lerp(bird.rotation.z, -x * 0.15, 1 - Math.exp(-6 * dt));
      } else if (state.phase !== 'paused') {
        animateBird('Glide');
        bird.rotation.z *= Math.exp(-4 * dt);
      }
      if (state.phase !== 'paused') mixer?.update(dt);
      // Wingbeats sound only while the Flap clip is the one playing, each stroke on its cue.
      const flap = actions.Flap;
      if (state.phase === 'racing' && flap && active === flap) {
        const length = flap.getClip().duration;
        if (flapClock !== null) {
          for (const kind of ['down', 'up'] as const) {
            const stroke = strokes[kind];
            if (!passedCue(flapClock, flap.time, stroke.start % length)) continue;
            const late = (flap.time - stroke.start + length) % length;
            sound.wingStroke(kind, stroke.peak - stroke.start - late, stroke.end - stroke.peak, flap.getEffectiveWeight());
          }
        }
        flapClock = flap.time;
      } else if (state.phase !== 'paused' && flapClock !== null) {
        flapClock = null;
        sound.quietWings();
      }
      bird.position.copy(position);
      if (state.phase === 'ready') bird.position.y += Math.sin(flightTime * 2) * 0.12;
      camera.position.set(position.x * 0.65, position.y + 3.4, position.z + 10);
      camera.lookAt(position.x * 0.8, position.y + 0.2, position.z - 15);
      rings.forEach((ring, i) => {
        ring.material.emissiveIntensity = i === state.rings ? 0.7 + Math.sin(flightTime * 3) * 0.2 : 0.15;
        ring.material.color.set(i === state.rings ? '#ffcf42' : '#fff1b5');
      });
      renderer.render(scene, camera);
      if (now - lastHud > 80 && state.phase === 'racing') { publish(); lastHud = now; }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      container.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', loseFocus);
      document.removeEventListener('visibilitychange', visibility);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      audio.current = null;
      sound.dispose();
      mixer?.stopAllAction();
      disposeObject(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [attempt, setSound]);

  const touchControl = (code: string, label: string) => (
    <button key={code} aria-label={({ ArrowLeft: 'Steer left', ArrowRight: 'Steer right', ArrowUp: 'Fly up', ArrowDown: 'Fly down', Space: 'Boost' } as Record<string, string>)[code]} className="touch-none rounded-xl border border-white/20 bg-slate-800 px-4 py-3 font-bold text-white active:bg-sky-700"
      onPointerDown={(e) => { e.preventDefault(); mount.current?.focus(); e.currentTarget.setPointerCapture(e.pointerId); controls.current.key(code, true); }}
      onPointerUp={() => controls.current.key(code, false)} onPointerCancel={() => controls.current.key(code, false)} onLostPointerCapture={() => controls.current.key(code, false)}>{label}</button>
  );
  return (
    <section aria-label="Falcon racing game">
      <div className="mb-3 grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-center">
        <div><p className="text-xs uppercase tracking-widest text-sky-200">Race time</p><p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatTime(hud.time)}</p></div>
        <div><p className="text-xs uppercase tracking-widest text-sky-200">Rings</p><p className="mt-1 text-2xl font-bold">{hud.rings}<span className="text-sm text-slate-400"> / {COURSE.length}</span></p></div>
        <div><p className="text-xs uppercase tracking-widest text-lime-300">Personal best</p><p className="mt-1 font-mono text-2xl font-bold">{best === null ? '—' : formatTime(best)}</p></div>
      </div>
      <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-sky-200 shadow-2xl">
        <div ref={mount} tabIndex={0} className="h-[55vh] min-h-[340px] max-h-[650px] w-full outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-lime-300" />
        <div className="pointer-events-none absolute left-4 top-4 rounded-xl bg-slate-950/70 px-4 py-3 text-sm shadow-lg">
          <div className="mb-2 flex justify-between gap-8 font-bold"><span>BOOST</span><span>{Math.round(hud.boost)}%</span></div>
          <div role="progressbar" aria-label="Boost energy" aria-valuenow={Math.round(hud.boost)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-36 overflow-hidden rounded-full bg-white/20"><div className="h-full bg-lime-300" style={{ width: `${hud.boost}%` }} /></div>
        </div>
        {hud.phase === 'racing' && <div className="pointer-events-none absolute bottom-5 left-0 right-0 text-center"><span className="rounded-full bg-slate-950/75 px-4 py-2 text-sm font-semibold">{hud.message}</span></div>}
        {hud.phase !== 'racing' && <div className="absolute inset-0 flex items-center justify-center bg-slate-950/30 p-5">
          <div className="max-w-md rounded-3xl border border-white/20 bg-slate-950/90 p-7 text-center shadow-2xl backdrop-blur-sm" aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-300">Pip the peregrine</p>
            <h2 className="mt-2 text-3xl font-black">{hud.phase === 'loading' ? 'Opening the sky…' : hud.phase === 'ready' ? 'Ready to take flight?' : hud.phase === 'paused' ? 'Taking a breather' : hud.phase === 'finished' ? 'Beautiful flying!' : 'Sky unavailable'}</h2>
            <p className="my-4 text-sm leading-relaxed text-slate-300">{hud.phase === 'loading' ? 'Loading Pip’s model and flight animations.' : hud.phase === 'ready' ? 'Steer through all 12 rings in order. Hold boost on the straights. Miss a ring and retry its approach with a 3-second penalty.' : hud.phase === 'paused' ? 'Your timer is paused. Resume when you’re ready.' : hud.phase === 'finished' ? `${hud.message} Your time: ${formatTime(hud.time)}` : hud.message}</p>
            {hud.phase !== 'loading' && <button className="rounded-full bg-lime-300 px-7 py-3 font-bold text-slate-950 hover:bg-lime-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" onClick={() => { if (hud.phase === 'error') setAttempt((n) => n + 1); else if (hud.phase === 'paused') { controls.current.pause(); mount.current?.focus(); } else controls.current.start(); }}>{hud.phase === 'error' ? 'Reload sky' : hud.phase === 'paused' ? 'Resume flight' : hud.phase === 'finished' ? 'Race again' : 'Start race'}</button>}
          </div>
        </div>}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-300">
        <p><strong className="text-white">WASD / arrows</strong> steer · <strong className="text-white">Space / Shift</strong> boost · <strong className="text-white">P</strong> pause · <strong className="text-white">R</strong> restart · <strong className="text-white">M</strong> sound</p>
        <div className="flex gap-2"><button disabled={hud.phase !== 'racing' && hud.phase !== 'paused'} className="rounded-lg border border-white/20 px-4 py-2 disabled:opacity-40" onClick={() => { controls.current.pause(); mount.current?.focus(); }}>{hud.phase === 'paused' ? 'Resume' : 'Pause'}</button><button disabled={hud.phase === 'loading' || hud.phase === 'error'} className="rounded-lg border border-white/20 px-4 py-2 disabled:opacity-40" onClick={() => controls.current.start()}>Restart</button><button className="rounded-lg border border-white/20 px-4 py-2" onClick={() => { setSound(!soundOn); if (hud.phase === 'racing') mount.current?.focus(); }}>{soundOn ? 'Sound: On' : 'Sound: Off'}</button></div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2" aria-label="Touch flight controls">{touchControl('ArrowLeft', '←')}{touchControl('ArrowUp', '↑')}{touchControl('ArrowDown', '↓')}{touchControl('ArrowRight', '→')}{touchControl('Space', 'Boost')}</div>
      <p className="mt-4 text-center text-xs text-slate-400">Boost recharges when released. Best time is saved on this browser when storage is available.</p>
    </section>
  );
}
