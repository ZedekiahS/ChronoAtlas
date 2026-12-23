// Small synthesized cues, so the scene loads no audio files. Nothing plays
// until the reader turns sound on, which also satisfies autoplay rules.
export type Cue = "paper" | "drum";

export function openSound() {
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = .5;
  out.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  function hiss(type: BiquadFilterType, frequency: number) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    source.connect(filter).connect(gain).connect(out);
    return { source, gain };
  }

  // River: low noise that swells slowly.
  const river = hiss("lowpass", 420);
  river.source.loop = true;
  river.gain.gain.value = .11;
  const swell = ctx.createOscillator();
  const depth = ctx.createGain();
  swell.frequency.value = .13;
  depth.gain.value = .05;
  swell.connect(depth).connect(river.gain.gain);
  // The river has its own fader, so it can rest outside the four shots.
  river.gain.disconnect();
  const fader = ctx.createGain();
  fader.gain.value = 0;
  river.gain.connect(fader).connect(out);
  river.source.start();
  swell.start();

  return {
    river(on: boolean) { fader.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .4); },
    cue(kind: Cue) {
      const now = ctx.currentTime;
      if (kind === "paper") {
        for (const [delay, length] of [[0, .16], [.2, .3]]) {
          const { source, gain } = hiss("highpass", 2600);
          gain.gain.setValueAtTime(0, now + delay);
          gain.gain.linearRampToValueAtTime(.16, now + delay + .03);
          gain.gain.exponentialRampToValueAtTime(.001, now + delay + length);
          source.start(now + delay, delay);
          source.stop(now + delay + length);
        }
        return;
      }
      for (const delay of [0, .55, 1.1]) {
        const skin = ctx.createOscillator();
        const gain = ctx.createGain();
        skin.frequency.setValueAtTime(120, now + delay);
        skin.frequency.exponentialRampToValueAtTime(48, now + delay + .22);
        gain.gain.setValueAtTime(.85, now + delay);
        gain.gain.exponentialRampToValueAtTime(.001, now + delay + .75);
        skin.connect(gain).connect(out);
        skin.start(now + delay);
        skin.stop(now + delay + .8);
      }
    },
    close() { void ctx.close(); },
  };
}
export type Sound = ReturnType<typeof openSound>;
