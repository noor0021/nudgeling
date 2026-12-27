/** Soft generated sound, no files. Three tracks: calm pad, upbeat plucks, quiet rain. */
export type TrackId = 'soft' | 'puppy' | 'rain'

let ctx: AudioContext | null = null
let cleanup: (() => void) | null = null

export function getCtx(): AudioContext | null {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx ??= new AC()
  return ctx
}

function tone(c: AudioContext, out: AudioNode, freq: number, start: number, dur: number, peak: number, type: OscillatorType, attack: number) {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0, start)
  g.gain.linearRampToValueAtTime(peak, start + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  o.connect(g).connect(out)
  o.start(start)
  o.stop(start + dur + 0.05)
}

export function play(id: TrackId) {
  stop()
  const c = getCtx()
  if (!c) return
  void c.resume()
  const m = c.createGain()
  m.gain.setValueAtTime(0, c.currentTime)
  m.gain.linearRampToValueAtTime(0.5, c.currentTime + 0.6)
  m.connect(c.destination)
  const timers: number[] = []
  const nodes: AudioScheduledSourceNode[] = []

  if (id === 'soft') {
    const chords = [
      [130.81, 196, 261.63, 329.63],
      [110, 164.81, 261.63, 329.63],
      [87.31, 174.61, 261.63, 349.23],
      [98, 196, 246.94, 293.66],
    ]
    let i = 0
    const next = () => {
      const t = c.currentTime
      chords[i++ % chords.length].forEach((f, k) => tone(c, m, f, t + k * 0.12, 7, 0.09, 'sine', 2.2))
    }
    next()
    timers.push(window.setInterval(next, 5500))
  } else if (id === 'puppy') {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33]
    let step = 0
    const tick = () => {
      const t = c.currentTime
      tone(c, m, scale[step % scale.length], t, 0.5, 0.16, 'triangle', 0.01)
      if (step % 4 === 0) tone(c, m, step % 8 === 0 ? 130.81 : 98, t, 0.9, 0.2, 'sine', 0.02)
      step++
    }
    tick()
    timers.push(window.setInterval(tick, 300))
  } else {
    const len = c.sampleRate * 2
    const buf = c.createBuffer(1, len, c.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const src = c.createBufferSource()
    src.buffer = buf
    src.loop = true
    const hp = c.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 900
    const lp = c.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 6000
    const g = c.createGain()
    g.gain.value = 0.12
    src.connect(hp).connect(lp).connect(g).connect(m)
    src.start()
    nodes.push(src)
    const drop = () => {
      tone(c, m, 1200 + Math.random() * 1400, c.currentTime, 0.12, 0.05, 'sine', 0.005)
    }
    timers.push(window.setInterval(() => Math.random() < 0.7 && drop(), 260))
  }

  cleanup = () => {
    timers.forEach((t) => clearInterval(t))
    const end = c.currentTime + 0.3
    m.gain.cancelScheduledValues(c.currentTime)
    m.gain.setValueAtTime(m.gain.value, c.currentTime)
    m.gain.linearRampToValueAtTime(0, end)
    window.setTimeout(() => {
      nodes.forEach((n) => {
        try {
          n.stop()
        } catch {
          /* already stopped */
        }
      })
      m.disconnect()
    }, 400)
  }
}

export function stop() {
  cleanup?.()
  cleanup = null
}

/** Three soft notes for the end of a timer. Quiet on purpose: an ending, not an alarm. */
export function chime() {
  const c = getCtx()
  if (!c) return
  void c.resume()
  const m = c.createGain()
  m.gain.value = 0.7
  m.connect(c.destination)
  ;[523.25, 659.25, 783.99].forEach((f, i) => tone(c, m, f, c.currentTime + 0.05 + i * 0.22, 1.6, 0.22, 'sine', 0.02))
  window.setTimeout(() => m.disconnect(), 2600)
}
