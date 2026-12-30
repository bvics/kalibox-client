// Tunog na gawa sa browser: walang audio file
let ctx
export function beep (kind) {
  try {
    ctx ||= new AudioContext()
    ctx.resume()
    const notes = kind === 'panic' ? [880, 587, 880, 587, 880, 587] : kind === 'warn' ? [660, 660] : [784, 1175]
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain()
      const at = ctx.currentTime + i * 0.16
      o.type = kind === 'panic' ? 'square' : 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(kind === 'panic' ? 0.12 : 0.2, at)
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.15)
      o.connect(g).connect(ctx.destination)
      o.start(at); o.stop(at + 0.16)
    })
  } catch { /* walang audio sa device */ }
}
