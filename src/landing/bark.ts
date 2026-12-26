/** A small puppy bark, made in the browser: a quick yap of voice with a puff of breath. */
function yap(ctx: AudioContext, at: number, pitch: number) {
  const out = new GainNode(ctx, { gain: 0 })
  out.gain.setValueAtTime(0, at)
  out.gain.linearRampToValueAtTime(0.5, at + 0.012)
  out.gain.setValueAtTime(0.5, at + 0.06)
  out.gain.exponentialRampToValueAtTime(0.001, at + 0.19)
  out.connect(ctx.destination)

  // The open mouth: brightest in the middle of the yap.
  const mouth = new BiquadFilterNode(ctx, { type: 'bandpass', Q: 0.9 })
  mouth.frequency.setValueAtTime(700, at)
  mouth.frequency.linearRampToValueAtTime(1500, at + 0.05)
  mouth.frequency.exponentialRampToValueAtTime(600, at + 0.18)
  mouth.connect(out)

  const voice = new OscillatorNode(ctx, { type: 'sawtooth' })
  voice.frequency.setValueAtTime(330 * pitch, at)
  voice.frequency.exponentialRampToValueAtTime(690 * pitch, at + 0.045)
  voice.frequency.exponentialRampToValueAtTime(260 * pitch, at + 0.19)
  voice.connect(mouth)
  voice.start(at)
  voice.stop(at + 0.2)

  const noise = new AudioBuffer({ length: Math.ceil(ctx.sampleRate * 0.1), sampleRate: ctx.sampleRate })
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
  const breath = new AudioBufferSourceNode(ctx, { buffer: noise })
  breath.connect(new GainNode(ctx, { gain: 0.5 })).connect(mouth)
  breath.start(at)
}

/** Two barks, in time with the 0.32s bark in landing.css. */
export function playBark(ctx: AudioContext) {
  yap(ctx, ctx.currentTime + 0.01, 1)
  yap(ctx, ctx.currentTime + 0.33, 1.12)
}
