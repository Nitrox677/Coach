// --- Son : un AudioContext "déverrouillé" au premier appui (exigé par Chrome) ---
let ctx: AudioContext | null = null

export function unlockAudio() {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
}

export function beep(times = 3) {
  if (!ctx) return
  const t0 = ctx.currentTime
  for (let i = 0; i < times; i++) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, t0 + i * 0.35)
    gain.gain.exponentialRampToValueAtTime(0.5, t0 + i * 0.35 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.35 + 0.25)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0 + i * 0.35)
    osc.stop(t0 + i * 0.35 + 0.3)
  }
}

export function vibrate(pattern: number | number[] = [300, 150, 300, 150, 500]) {
  navigator.vibrate?.(pattern)
}

// --- Écran allumé pendant la séance (Wake Lock API) ---
let sentinel: WakeLockSentinel | null = null
let wanted = false

async function acquire() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible') {
      sentinel = await navigator.wakeLock.request('screen')
    }
  } catch {
    // refusé (batterie faible…) : pas bloquant
  }
}

function onVisibility() {
  if (wanted && document.visibilityState === 'visible') void acquire()
}

export function keepScreenOn() {
  if (wanted) return
  wanted = true
  void acquire()
  document.addEventListener('visibilitychange', onVisibility)
}

export function releaseScreen() {
  wanted = false
  document.removeEventListener('visibilitychange', onVisibility)
  void sentinel?.release()
  sentinel = null
}
