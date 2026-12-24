// Small synthesized cues, so the scene loads no audio files. Nothing plays
// until the reader turns sound on, which also satisfies autoplay rules.
export type Cue = "paper" | "drum";

function noiseIn(ctx: BaseAudioContext, seconds: number, shape: (t: number) => number = () => 1) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length);
  return buffer;
}

function hiss(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, type: BiquadFilterType, frequency: number, q = 1) {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = ctx.createGain();
  source.connect(filter).connect(gain).connect(out);
  return { source, gain };
}

// Paper: many short, uneven rustles. A steady band of noise sounds electronic.
function rustle(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer) {
  const now = ctx.currentTime;
  for (let i = 0; i < 26; i++) {
    // The sheet is lifted, rests for a moment, then unrolls.
    const at = now + (i < 9 ? Math.random() * .22 : .34 + Math.random() * .6);
    const length = .02 + Math.random() * .07;
    const { source, gain } = hiss(ctx, out, noise, "bandpass", 900 + Math.random() * 3200, .8);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(.2 + Math.random() * .4, at + .006);
    gain.gain.exponentialRampToValueAtTime(.001, at + length);
    source.start(at, Math.random() * 3);
    source.stop(at + length);
  }
}

// War drum: a dull stick, a skin whose pitch sags, uneven overtones and a hall.
function drum(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer) {
  const hall = ctx.createConvolver();
  hall.buffer = noiseIn(ctx, 1.8, t => (1 - t) ** 3);
  const wet = ctx.createGain();
  wet.gain.value = .22;
  hall.connect(wet).connect(out);
  const body = ctx.createGain();
  body.connect(out);
  body.connect(hall);
  for (const [delay, force] of [[0, .7], [.7, .8], [1.4, 1]]) {
    const at = ctx.currentTime + delay;
    for (const [ratio, level, ring] of [[1, .6, 1.5], [1.59, .24, .7], [2.14, .14, .45], [2.65, .08, .3]]) {
      const skin = ctx.createOscillator();
      const gain = ctx.createGain();
      skin.frequency.setValueAtTime(92 * ratio, at);
      skin.frequency.exponentialRampToValueAtTime(66 * ratio, at + .16);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(level * force, at + .004);
      gain.gain.exponentialRampToValueAtTime(.001, at + ring);
      skin.connect(gain).connect(body);
      skin.start(at);
      skin.stop(at + ring);
    }
    const { source, gain } = hiss(ctx, body, noise, "lowpass", 700);
    gain.gain.setValueAtTime(.7 * force, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + .09);
    source.start(at);
    source.stop(at + .1);
  }
}

export function playCue(ctx: BaseAudioContext, out: AudioNode, kind: Cue, noise = noiseIn(ctx, 4)) {
  (kind === "paper" ? rustle : drum)(ctx, out, noise);
}

export function openSound() {
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = .5;
  out.connect(ctx.destination);
  const noise = noiseIn(ctx, 4);

  // The river has its own fader, so it can fall back and rest outside the four shots.
  const fader = ctx.createGain();
  fader.gain.value = 0;
  fader.connect(out);
  // River: low noise that swells slowly.
  const river = hiss(ctx, fader, noise, "lowpass", 420);
  river.source.loop = true;
  river.gain.gain.value = .11;
  const swell = ctx.createOscillator();
  const depth = ctx.createGain();
  swell.frequency.value = .13;
  depth.gain.value = .05;
  swell.connect(depth).connect(river.gain.gain);
  river.source.start();
  swell.start();

  return {
    river(level: number) { fader.gain.setTargetAtTime(level, ctx.currentTime, .4); },
    cue(kind: Cue) { playCue(ctx, out, kind, noise); },
    close() { void ctx.close(); },
  };
}
export type Sound = ReturnType<typeof openSound>;
