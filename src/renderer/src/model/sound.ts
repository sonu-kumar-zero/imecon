// A soft paper-turning sound, made with the Web Audio API (no sound file needed).
let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null

export function playPageTurn(): void {
  try {
    ctx ??= new AudioContext()
    if (!noise) {
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.6), ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noise
    // A band of noise sweeping upwards sounds like a page sliding over another.
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.8
    band.frequency.setValueAtTime(700, t)
    band.frequency.exponentialRampToValueAtTime(3200, t + 0.32)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
    src.connect(band).connect(gain).connect(ctx.destination)
    src.start(t)
    src.stop(t + 0.5)
  } catch {
    // Sound is a nice extra; never let it break page turning.
  }
}
