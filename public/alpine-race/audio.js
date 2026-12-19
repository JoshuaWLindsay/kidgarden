// Generated in memory after a user gesture. No audio downloads or timers.
const rate = 32000;

function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
}

// Difference of low-pass filters. Each band keeps its own history.
function band(low, high) {
  const slow = 1 - Math.exp(-2 * Math.PI * low / rate);
  const fast = 1 - Math.exp(-2 * Math.PI * high / rate);
  let a = 0, b = 0;
  return (v) => {
    a += slow * (v - a);
    b += fast * (v - b);
    return b - a;
  };
}

function wind(seed, bright) {
  const random = randomStream(seed);
  const air = bright ? band(260, 1900) : band(64, 440);
  const hiss = band(900, 3700);
  const gust = band(0.15, 1.1);
  const length = 7 * rate, overlap = rate / 2;
  const data = new Float32Array(length);
  for (let i = 0; i < length + overlap; i++) {
    const turbulence = 1 + 0.29 * Math.tanh(125 * gust(random()));
    const sample = (air(random()) + 0.105 * hiss(random())) * turbulence;
    if (i < length) data[i] = sample;
    else {
      const j = i - length;
      const t = j / overlap * Math.PI / 2;
      data[j] = sample * Math.cos(t) + data[j] * Math.sin(t);
    }
  }
  return data;
}

function wing(seed) {
  const random = randomStream(seed);
  const pulse = band(65, 275), brush = band(280, 1350), tips = band(1700, 5100);
  const data = new Float32Array(Math.round(0.27 * rate));
  const swell = (x) => Math.exp(-x * x);
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const down = swell((t - 0.067) / 0.038);
    const up = swell((t - 0.187) / 0.04);
    const feathers = swell((t - 0.09) / 0.04) + 0.58 * up;
    const flutter = 0.72 + 0.28 * Math.sin(190 * t + 810 * t * t);
    data[i] = Math.min(1, t * 125, (0.27 - t) * 125) * (
      pulse(random()) * (2.35 * down + 0.55 * up)
      + brush(random()) * (0.59 * down + 0.28 * up)
      + tips(random()) * 0.2 * feathers * flutter
);
  }
  return data;
}

function createMix(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  function stereo(left, right) {
    const buffer = ctx.createBuffer(2, left.length, rate);
    buffer.getChannelData(0).set(left);
    buffer.getChannelData(1).set(right);
    return buffer;
  }
  function breeze(bright) {
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    source.buffer = stereo(wind(bright ? 21 : 9, bright), wind(bright ? 19 : 7, bright));
    source.loop = true;
    level.gain.value = 0;
    source.connect(level).connect(master);
    source.start();
    return level.gain;
  }
  const base = breeze(false), rush = breeze(true);
  const strokes = [31, 77, 103, 157].map(n => stereo(wing(n), wing(n + 1)));
  let lastBoost;
  let lastTime = -1, index = 0, lastStroke = -1;
  let playing = false;

  function fade(param, value, seconds) {
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(value, ctx.currentTime, seconds);
  }
  return {
    play() {
      if (ctx.state !== 'running') void ctx.resume().catch(() => {});
      playing = true;
      lastTime = -1;
      lastBoost = undefined;
      fade(master.gain, 0.67, 0.035);
    },
    stop() {
      if (!playing) return;
      playing = false;
      fade(master.gain, 0, 0.012);
    },
    frame(boost, flapTime) {
      if (!playing) return;
      if (boost !== lastBoost) {
        fade(base, boost ? 0.48 : 0.27, 0.13);
        fade(rush, boost ? 0.21 : 0.03, 0.105);
        lastBoost = boost;
      }
      // The Flap action resets its local time at the start of each loop.
      if (flapTime !== null && (lastTime < 0 || flapTime < lastTime)
          && ctx.currentTime - lastStroke > 0.11) {
        const shot = ctx.createBufferSource();
        shot.buffer = strokes[index++ % strokes.length];
        shot.playbackRate.value = 0.95 + Math.random() * 0.1;
        shot.connect(master);
        shot.start();
        lastStroke = ctx.currentTime;
      }
      lastTime = flapTime ?? -1;
    },
  };
}

function createFalconAudio() {
  let ctx;
  let mix;
  function dispose() {
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
    mix = undefined;
    ctx = undefined;
  }
  return {
    play() {
      try {
        if (!mix) {
          ctx = new AudioContext();
          mix = createMix(ctx);
        }
        mix.play();
      } catch {
        // Keep the race playable on devices without Web Audio.
        dispose();
      }
    },
    stop() { mix?.stop(); },
    frame(boost, flapTime) { mix?.frame(boost, flapTime); },
    dispose,
  };
}
