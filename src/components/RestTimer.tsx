import { useEffect, useRef, useState } from 'react'
import { beep, vibrate } from '../lib/device'
import { mmss } from '../lib/format'

export interface TimerState {
  /** horodatage de fin (ms) quand le minuteur tourne */
  endAt: number | null
  /** secondes restantes quand il est en pause */
  pausedRemaining: number | null
  planned: number
}

export const idleTimer: TimerState = { endAt: null, pausedRemaining: null, planned: 0 }

/**
 * Barre de minuteur de repos fixée en bas. On calcule le temps restant
 * à partir de l'heure de fin : reste juste même si l'onglet a été mis en veille.
 */
export default function RestTimer({ state, onChange }: { state: TimerState; onChange: (s: TimerState) => void }) {
  const [now, setNow] = useState(Date.now())
  const [finishedAt, setFinishedAt] = useState<number | null>(null)
  const firedFor = useRef<number | null>(null)

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])

  const remaining = state.endAt ? (state.endAt - now) / 1000 : state.pausedRemaining ?? 0

  useEffect(() => {
    if (state.endAt && remaining <= 0 && firedFor.current !== state.endAt) {
      firedFor.current = state.endAt
      beep(3)
      vibrate()
      setFinishedAt(Date.now())
      onChange(idleTimer)
    }
  }, [remaining, state.endAt, onChange])

  const showDone = finishedAt && now - finishedAt < 6000
  if (!state.endAt && state.pausedRemaining === null) {
    if (!showDone) return null
    return (
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 bg-accent px-4 pt-3 text-center text-xl font-bold text-bg">
        Repos terminé : série suivante ! 💪
      </div>
    )
  }

  const paused = state.pausedRemaining !== null
  const pct = state.planned ? Math.max(0, Math.min(1, remaining / state.planned)) : 0
  const add = (sec: number) => {
    if (state.endAt) onChange({ ...state, endAt: state.endAt + sec * 1000, planned: state.planned + sec })
    else if (paused) onChange({ ...state, pausedRemaining: Math.max(0, state.pausedRemaining! + sec) })
  }

  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card2">
      <div className="h-1.5 bg-line"><div className="h-full bg-accent transition-[width]" style={{ width: `${pct * 100}%` }} /></div>
      <div className="mx-auto flex max-w-lg items-center gap-2 px-4 pt-2">
        <div className="flex-1">
          <div className="text-xs uppercase text-muted">{paused ? 'Repos en pause' : 'Repos'}</div>
          <div className="text-4xl font-bold tabular-nums">{mmss(remaining)}</div>
        </div>
        <button className="h-12 rounded-xl bg-card px-3 font-semibold" onClick={() => add(-15)}>−15</button>
        <button className="h-12 rounded-xl bg-card px-3 font-semibold" onClick={() => add(30)}>+30</button>
        <button className="h-12 rounded-xl bg-card px-3 font-semibold" onClick={() => onChange(idleTimer)}>Passer</button>
      </div>
    </div>
  )
}
