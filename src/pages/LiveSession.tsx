import { useCallback, useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import ExerciseCard, { type SetTargets, type SetValues } from '../components/ExerciseCard'
import RestTimer, { idleTimer, type TimerState } from '../components/RestTimer'
import { db } from '../db'
import { COOLDOWN, WARMUP, exerciseById, templateById } from '../data/program'
import type { Exercise, Feel, Variant } from '../data/types'
import { keepScreenOn, releaseScreen, unlockAudio } from '../lib/device'
import { mmss } from '../lib/format'
import { TEMPLATE_STYLE } from '../lib/theme'
import { feelToRir, phaseFor, programWeek } from '../lib/workout'

/** Au-delà, on considère que ce n'était pas du repos (pause, changement de zone…). */
const MAX_REST_SEC = 15 * 60

function variantOf(ex: Exercise, chosen?: string): Variant {
  return (chosen && ex.alternatives.find((a) => a.name === chosen)) || ex
}

export default function LiveSession() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const workout = useLiveQuery(() => db.workouts.get(id), [id])
  const sets = useLiveQuery(() => db.sets.where('workoutId').equals(id).sortBy('doneAt'), [id])
  const week = useLiveQuery(() => programWeek(), [])
  const [active, setActive] = useState<string | null>(null)
  const [timer, setTimer] = useState<TimerState>(idleTimer)
  const [warmupOpen, setWarmupOpen] = useState(true)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    keepScreenOn()
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => { clearInterval(t); releaseScreen() }
  }, [])

  const template = workout ? templateById(workout.templateId) : null
  const exercises = template?.exerciseIds.map(exerciseById) ?? []

  // Exercice actif par défaut : le premier qui n'est pas terminé
  useEffect(() => {
    if (active || !sets || !exercises.length) return
    const firstOpen = exercises.find((e) => sets.filter((s) => s.exerciseId === e.id).length < e.sets)
    setActive((firstOpen ?? exercises[0]).id)
  }, [sets, exercises, active])

  const onTimerChange = useCallback((s: TimerState) => setTimer(s), [])

  if (!workout || !sets || !template) return null
  if (workout.status !== 'en_cours') return <Navigate to={`/seance/${id}/fin`} replace />

  const phase = phaseFor(week ?? 1)
  const totalPlanned = exercises.reduce((n, e) => n + e.sets, 0)

  async function validate(ex: Exercise, variant: Variant, values: SetValues, feel: Feel, targets: SetTargets) {
    unlockAudio()
    const doneAt = Date.now()
    const done = sets!.filter((s) => s.exerciseId === ex.id)
    // Repos réellement pris = temps depuis la série précédente (moins la durée de cette série)
    const prev = sets![sets!.length - 1]
    if (prev && prev.restTakenSec === undefined) {
      const rest = Math.round((doneAt - prev.doneAt) / 1000 - (values.durationSec && variant.kind === 'time' ? values.durationSec : 0))
      if (rest >= 0 && rest <= MAX_REST_SEC) await db.sets.update(prev.id!, { restTakenSec: rest })
    }
    await db.sets.add({
      workoutId: id, exerciseId: ex.id, variantName: variant.name, setIndex: done.length,
      ...values, ...targets, feel, rir: feelToRir(feel), restPlannedSec: ex.restSec, doneAt,
    })
    const nowDone = done.length + 1
    const isLastSetOfSession = sets!.length + 1 >= totalPlanned && nowDone >= ex.sets
    if (ex.restSec > 0 && !isLastSetOfSession) {
      setTimer({ endAt: doneAt + ex.restSec * 1000, pausedRemaining: null, planned: ex.restSec })
    }
    if (nowDone >= ex.sets) {
      const next = exercises.find((e) => e.id !== ex.id && sets!.filter((s) => s.exerciseId === e.id).length < e.sets)
      if (next) setActive(next.id)
    }
  }

  return (
    <div className={timer.endAt || timer.pausedRemaining !== null ? 'pb-36' : 'pb-10'}>
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-bg/90 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${TEMPLATE_STYLE[template.id].grad} text-xl font-black text-white`}>
              {template.id}
            </div>
            <div>
              <div className="font-bold leading-tight">{template.subtitle}</div>
              <div className="text-sm tabular-nums text-muted">{mmss((now - workout.startedAt) / 1000)} · {sets.length}/{totalPlanned} séries · RIR {phase.rir}</div>
            </div>
          </div>
          <button
            onClick={() => navigate(`/seance/${id}/fin`)}
            className="rounded-2xl bg-white/[0.07] px-4 py-2 text-sm font-semibold"
          >Terminer</button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${TEMPLATE_STYLE[template.id].grad} transition-[width]`}
            style={{ width: `${Math.min(100, (sets.length / totalPlanned) * 100)}%` }}
          />
        </div>
      </header>

      <div className="space-y-3 px-4 pt-4">
        <section className="rounded-3xl border border-white/[0.06] bg-card/90 p-4">
          <button className="flex w-full items-center justify-between" onClick={() => setWarmupOpen((v) => !v)}>
            <h3 className="text-lg font-semibold">{workout.warmupDone ? '✓ ' : ''}Échauffement (10 min)</h3>
            <span className="text-muted">{warmupOpen ? '▲' : '▼'}</span>
          </button>
          {warmupOpen && (
            <>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-300">{WARMUP.map((w) => <li key={w}>{w}</li>)}</ul>
              {!workout.warmupDone && (
                <button
                  className="mt-3 w-full rounded-xl bg-card2 py-3 font-semibold"
                  onClick={() => { void db.workouts.update(id, { warmupDone: true }); setWarmupOpen(false) }}
                >Échauffement fait</button>
              )}
            </>
          )}
        </section>

        <p className="px-1 text-sm text-muted">{phase.text} Souffle pendant l'effort.</p>

        {exercises.map((ex) => {
          const variant = variantOf(ex, workout.substitutions[ex.id])
          return (
            <ExerciseCard
              key={ex.id}
              ex={ex}
              variant={variant}
              workoutId={id}
              week={week ?? 1}
              doneSets={sets.filter((s) => s.exerciseId === ex.id)}
              active={active === ex.id}
              note={workout.exerciseNotes[ex.id] ?? ''}
              onActivate={() => setActive(active === ex.id ? null : ex.id)}
              onValidate={(v, f, t) => validate(ex, variant, v, f, t)}
              onDeleteSet={(setId) => db.sets.delete(setId)}
              onSwap={(name) => {
                const subs = { ...workout.substitutions }
                if (name) subs[ex.id] = name
                else delete subs[ex.id]
                void db.workouts.update(id, { substitutions: subs })
              }}
              onNote={(text) => db.workouts.update(id, { exerciseNotes: { ...workout.exerciseNotes, [ex.id]: text } })}
            />
          )
        })}

        <section className="rounded-3xl border border-white/[0.06] bg-card/90 p-4">
          <h3 className="text-lg font-semibold">Retour au calme (5-10 min)</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-300">{COOLDOWN.map((c) => <li key={c}>{c}</li>)}</ul>
          <button
            className="mt-3 w-full rounded-xl bg-accent py-3 text-lg font-semibold text-bg"
            onClick={() => navigate(`/seance/${id}/fin`)}
          >Terminer la séance</button>
        </section>
      </div>

      <RestTimer state={timer} onChange={onTimerChange} />
    </div>
  )
}
