// Procedural flight sound for Falcon Racing: rushing wind and feathered wingbeats,
// synthesised with the Web Audio API. No audio files and no dependencies.

export const SOUND_PREF_KEY = 'kidgarden:falcon-racing:sound';

export type Stroke = { start: number; peak: number; end: number };
export type WingStrokes = { down: Stroke; up: Stroke };
export type StrokeKind = keyof WingStrokes;

// Measured from the supplied GLB's 1-second Flap clip: wings start raised, sweep down
// until 0.5s and back up. Used when the clip cannot be measured at load time.
export const DEFAULT_WING_STROKES: WingStrokes = {
  down: { start: 0.1, peak: 0.25, end: 0.4 },
  up: { start: 0.6, peak: 0.75, end: 0.9 },
};

/**
 * Finds the two wing strokes of a looping flap from wing-tip heights sampled evenly across
 * one loop (the last sample is one step before the loop point). Each stroke spans the part
 * of the loop where the wing moves faster than a third of its top speed in that direction,
 * and peaks where it moves fastest: that is where the air is loudest.
 */
export function findWingStrokes(heights: ArrayLike<number>, duration: number): WingStrokes | null {
  const n = heights.length;
  if (n < 8 || !(duration > 0)) return null;
  const step = duration / n;
  // Speed between sample i and i + 1, wrapping at the loop point.
  const speed = Array.from({ length: n }, (_, i) => (heights[(i + 1) % n] - heights[i]) / step);
  const stroke = (sign: 1 | -1): Stroke | null => {
    let fastest = 0;
    for (let i = 1; i < n; i++) if (speed[i] * sign > speed[fastest] * sign) fastest = i;
    const top = speed[fastest] * sign;
    if (!(top > 1e-6)) return null;
    const moving = (i: number) => speed[((i % n) + n) % n] * sign > top / 3;
    let first = fastest;
    let last = fastest;
    while (fastest - first < n && moving(first - 1)) first--;
    while (last - fastest < n && moving(last + 1)) last++;
    if (last - first >= n - 1) return null;
    // Report the stroke on [0, duration). `end` may pass the loop point, never by a full loop.
    const start = (((first * step) % duration) + duration) % duration;
    return { start, peak: start + (fastest + 0.5 - first) * step, end: start + (last + 1 - first) * step };
  };
  const down = stroke(-1);
  const up = stroke(1);
  return down && up ? { down, up } : null;
}

/** True when a looping clock that moved from `from` to `to` (one frame apart) passed `cue`. */
export function passedCue(from: number, to: number, cue: number): boolean {
  if (from === to) return false;
  return from < to ? cue > from && cue <= to : cue > from || cue <= to;
}

type AudioContextCtor = typeof AudioContext;
// Older Safari only has the prefixed constructor.
const contextCtor = (): AudioContextCtor | undefined =>
  typeof window === 'undefined'
    ? undefined
    : window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;

const NOISE_SECONDS = 6;
const GUST_SECONDS = 6;

// Wind settings for cruising [0] and full boost [1]. Gains are linear, frequencies in Hz.
const WIND = {
  level: [0.47, 0.62],
  bodyCutoff: [340, 520],
  body: [0.7, 0.8],
  rushCentre: [820, 1400],
  rush: [0.85, 1.35],
  airCutoff: [2600, 3400],
  air: [0.12, 0.3],
  flutter: [0.05, 0.14],
} as const;
const between = (pair: readonly [number, number], k: number) => pair[0] + (pair[1] - pair[0]) * k;
const vary = (amount: number) => 1 + (Math.random() * 2 - 1) * amount;

/** Soft pink noise, two independent channels so the air sounds wide rather than centred. */
function noiseBuffer(ctx: BaseAudioContext) {
  const length = Math.floor(ctx.sampleRate * NOISE_SECONDS);
  const fade = Math.floor(ctx.sampleRate * 0.08);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    // Paul Kellet's pink filter: equal energy per octave, like real moving air.
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    const raw = new Float32Array(length + fade);
    for (let i = 0; i < raw.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    // Blend the tail into the head so the loop point cannot click.
    for (let i = 0; i < length; i++) {
      if (i >= fade) { data[i] = raw[i]; continue; }
      const t = i / fade;
      data[i] = raw[i] * Math.sqrt(t) + raw[length + i] * Math.sqrt(1 - t);
    }
  }
  return buffer;
}

/**
 * A slow, smooth, wandering curve between -1 and 1 that loops seamlessly. Played far below
 * its recorded speed it becomes gusts; a little faster, the buffeting of fast air.
 */
function gustBuffer(ctx: BaseAudioContext) {
  const length = Math.floor(ctx.sampleRate * GUST_SECONDS);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const layers = [{ points: 23, weight: 0.62 }, { points: 61, weight: 0.38 }].map((layer) => ({
    ...layer,
    values: Array.from({ length: layer.points }, () => Math.random() * 2 - 1),
  }));
  for (let i = 0; i < length; i++) {
    let value = 0;
    for (const { points, weight, values } of layers) {
      const at = (i / length) * points;
      const k = Math.floor(at);
      const t = at - k;
      const ease = t * t * (3 - 2 * t);
      value += (values[k % points] * (1 - ease) + values[(k + 1) % points] * ease) * weight;
    }
    data[i] = value;
  }
  return buffer;
}

export class FalconFlightAudio {
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private master: GainNode | null = null; // fades for start, pause and finish
  private mute: GainNode | null = null;
  private wings: GainNode | null = null;
  private strokes = new Set<GainNode>(); // wing strokes still sounding
  private tuned: Array<{ param: AudioParam; range: readonly [number, number] }> = [];
  private sources: AudioScheduledSourceNode[] = [];
  private muted: boolean;
  private flying = false;
  private boost = -1;
  private suspendTimer: ReturnType<typeof setTimeout> | undefined;
  private disposed = false;

  constructor(muted = false) {
    this.muted = muted;
  }

  /** Call from a tap, click or key press: browsers only let sound begin there. */
  startFlight() {
    this.build();
    this.quietWings();
    this.boost = -1;
    this.setBoost(false, true);
    this.fly(true, 0.45);
  }

  pause() { this.fly(false, 0.12); }
  resume() { this.fly(true, 0.2); }
  finish() { this.fly(false, 0.6); }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (!this.ctx || !this.mute) return;
    this.mute.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.04);
    if (!muted && this.flying) this.wake();
  }

  /** Wind follows flight speed: fuller, brighter and more turbulent while boosting. */
  setBoost(boosting: boolean, immediate = false) {
    const target = boosting ? 1 : 0;
    if (!this.ctx || target === this.boost) return;
    this.boost = target;
    // Air builds quickly when Pip tucks into a dive and eases off more slowly.
    const timeConstant = immediate ? 0.001 : boosting ? 0.28 : 0.55;
    const now = this.ctx.currentTime;
    for (const { param, range } of this.tuned) param.setTargetAtTime(between(range, target), now, timeConstant);
  }

  /**
   * One wing stroke, called as the wing starts to move. The hush of feathers swells for
   * `rise` seconds, is loudest as the wing moves fastest, then settles over `fall` seconds.
   */
  wingStroke(kind: StrokeKind, rise: number, fall: number, strength = 1) {
    const { ctx, noise, wings } = this;
    if (!ctx || !noise || !wings || !this.flying || this.muted || ctx.state !== 'running' || strength <= 0.05) return;
    const down = kind === 'down';
    // Start a touch early by however long the speakers take to play what we schedule.
    const delay = Math.min(0.08, ctx.outputLatency || ctx.baseLatency || 0);
    const start = ctx.currentTime;
    const peak = start + Math.max(0.04, rise - delay);
    const end = peak + Math.max(0.05, fall) * vary(0.12);
    const loudness = (down ? 1.5 : 0.75) * strength * vary(0.14);
    const pitch = vary(0.09);

    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.playbackRate.value = vary(0.08);
    const out = ctx.createGain();
    out.gain.value = 1;

    // The push of air: low and round, darkening as the stroke finishes.
    const whoosh = ctx.createBiquadFilter();
    whoosh.type = 'bandpass';
    whoosh.Q.value = 0.8;
    whoosh.frequency.setValueAtTime((down ? 230 : 340) * pitch, start);
    whoosh.frequency.linearRampToValueAtTime((down ? 430 : 520) * pitch, peak);
    whoosh.frequency.linearRampToValueAtTime((down ? 190 : 300) * pitch, end);
    const whooshGain = ctx.createGain();
    whooshGain.gain.setValueAtTime(0, start);
    whooshGain.gain.linearRampToValueAtTime(loudness, peak);
    whooshGain.gain.setTargetAtTime(0, peak, (end - peak) / 2.4);

    // The feathers themselves: a quiet, airy rustle riding on top.
    const feathers = ctx.createBiquadFilter();
    feathers.type = 'bandpass';
    feathers.Q.value = 0.7;
    feathers.frequency.value = (down ? 1700 : 2300) * vary(0.15);
    const feathersGain = ctx.createGain();
    feathersGain.gain.setValueAtTime(0, start);
    feathersGain.gain.linearRampToValueAtTime(loudness * (down ? 0.2 : 0.3) * vary(0.2), peak);
    feathersGain.gain.setTargetAtTime(0, peak, (end - peak) / 3.4);

    source.connect(whoosh).connect(whooshGain).connect(out);
    source.connect(feathers).connect(feathersGain).connect(out);
    let last: AudioNode = out;
    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.12;
      out.connect(pan);
      last = pan;
    }
    last.connect(wings);
    this.strokes.add(out);
    source.onended = () => { this.strokes.delete(out); last.disconnect(); };
    source.start(start, Math.random() * (NOISE_SECONDS - 2));
    source.stop(end + (end - peak) * 1.2 + 0.05);
  }

  /** Hush any wingbeat still sounding: Pip has stopped flapping. */
  quietWings() {
    if (!this.ctx) return;
    for (const stroke of this.strokes) stroke.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    this.strokes.clear();
  }

  /** Stop everything and release the audio device. */
  dispose() {
    this.disposed = true;
    this.flying = false;
    clearTimeout(this.suspendTimer);
    this.strokes.clear();
    for (const source of this.sources) { try { source.stop(); } catch { /* never started */ } }
    this.sources = [];
    this.tuned = [];
    const ctx = this.ctx;
    this.ctx = this.noise = this.master = this.mute = this.wings = null;
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
  }

  private fly(flying: boolean, timeConstant: number) {
    this.flying = flying;
    const { ctx, master } = this;
    if (!ctx || !master) return;
    clearTimeout(this.suspendTimer);
    if (flying) this.wake();
    master.gain.setTargetAtTime(flying ? 1 : 0, ctx.currentTime, timeConstant);
    // Once silent, let the audio device rest until Pip flies again.
    if (!flying) {
      this.suspendTimer = setTimeout(() => {
        if (!this.flying && this.ctx?.state === 'running') this.ctx.suspend().catch(() => {});
      }, timeConstant * 6000 + 150);
    }
  }

  private wake() {
    const ctx = this.ctx;
    // 'interrupted' is Safari's state after a phone call or a trip to the home screen.
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
  }

  private build() {
    if (this.ctx || this.disposed) return;
    const Ctor = contextCtor();
    if (!Ctor) return;
    let ctx: AudioContext;
    try { ctx = new Ctor({ latencyHint: 'interactive' }); } catch { return; }
    this.ctx = ctx;
    this.noise = noiseBuffer(ctx);
    const gusts = gustBuffer(ctx);
    const now = ctx.currentTime;

    const mute = (this.mute = ctx.createGain());
    mute.gain.value = this.muted ? 0 : 1;
    mute.connect(ctx.destination);
    // Pink noise carries a lot of rumble too deep to hear as wind; it only muddies small speakers.
    const rumble = ctx.createBiquadFilter();
    rumble.type = 'highpass';
    rumble.frequency.value = 100;
    rumble.Q.value = 0.7;
    rumble.connect(mute);
    const master = (this.master = ctx.createGain());
    master.gain.value = 0;
    master.connect(rumble);
    const wings = (this.wings = ctx.createGain());
    wings.gain.value = 0.9;
    wings.connect(master);
    const wind = ctx.createGain();
    wind.connect(master);
    this.tune(wind.gain, WIND.level);

    const loop = (buffer: AudioBuffer, rate: number) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = rate;
      source.start(now, Math.random() * buffer.duration);
      this.sources.push(source);
      return source;
    };
    // Each modulator reads the same gust curve at its own speed, so they never line up.
    const sway = (rate: number, depth: number, target: AudioParam) => {
      const amount = ctx.createGain();
      amount.gain.value = depth;
      loop(gusts, rate).connect(amount).connect(target);
      return amount;
    };
    const layer = (source: AudioNode, filters: BiquadFilterNode[], level: readonly [number, number]) => {
      const gain = ctx.createGain();
      this.tune(gain.gain, level);
      let node = source;
      for (const filter of filters) node = node.connect(filter);
      const gust = ctx.createGain(); // rides between roughly 0.6 and 1.4
      node.connect(gain).connect(gust).connect(wind);
      return gust;
    };
    const filter = (type: BiquadFilterType, q: number, frequency: readonly [number, number] | number) => {
      const node = ctx.createBiquadFilter();
      node.type = type;
      node.Q.value = q;
      if (typeof frequency === 'number') node.frequency.value = frequency;
      else this.tune(node.frequency, frequency);
      return node;
    };

    // Two differently pitched reads of the noise keep the layers from sounding like one hiss.
    const low = loop(this.noise, 0.82);
    const high = loop(this.noise, 1.07);

    // Body: the low weight of air moving past.
    const bodyGust = layer(low, [filter('lowpass', 0.5, WIND.bodyCutoff)], WIND.body);
    sway(0.11, 0.3, bodyGust.gain);

    // Rush: the mid-pitched stream whose pitch drifts with every gust and climbs with speed.
    const rushFilter = filter('bandpass', 0.55, WIND.rushCentre);
    const rushGust = layer(high, [rushFilter], WIND.rush);
    sway(0.17, 0.38, rushGust.gain);
    sway(0.068, 420, rushFilter.detune);

    // Air: a thin, soft edge that only becomes noticeable at speed.
    const airGust = layer(high, [filter('highpass', 0.5, WIND.airCutoff), filter('lowpass', 0.5, 6000)], WIND.air);
    sway(0.23, 0.35, airGust.gain);

    // Buffeting: quick, shallow flutter of the whole wind, stronger when boosting.
    const flutter = sway(1.9, WIND.flutter[0], wind.gain);
    this.tune(flutter.gain, WIND.flutter);
  }

  private tune(param: AudioParam, range: readonly [number, number]) {
    param.value = range[0];
    this.tuned.push({ param, range });
  }
}
