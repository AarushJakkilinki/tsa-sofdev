/** Tiny WebAudio chimes. No asset files, so the game stays a single offline bundle. */
let enabled = true
let context: AudioContext | null = null

export function setSoundEnabled(value: boolean) {
  enabled = value
}

export function playChime(kind: 'good' | 'bad' | 'win') {
  if (!enabled || typeof window === 'undefined') return
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    context = context ?? new Ctor()
    const notes = kind === 'good' ? [660, 880] : kind === 'win' ? [523, 659, 784] : [220, 180]
    notes.forEach((frequency, index) => {
      const oscillator = context!.createOscillator()
      const gain = context!.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      gain.gain.value = 0.05
      oscillator.connect(gain)
      gain.connect(context!.destination)
      const start = context!.currentTime + index * 0.09
      oscillator.start(start)
      oscillator.stop(start + 0.12)
    })
  } catch {
    // Audio is a nicety. If the browser refuses, the game carries on silently.
  }
}
