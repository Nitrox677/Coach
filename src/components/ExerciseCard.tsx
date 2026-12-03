import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, Stepper } from './ui'
import type { Exercise, ExerciseKind, Feel, SetEntry, Variant } from '../data/types'
import { FEELS, lastSessionsFor } from '../lib/workout'
import { fmt, prescribe } from '../lib/prescription'
import { restLabel } from '../lib/format'
import { imageUrls } from '../lib/media'
import ExerciseMedia from './ExerciseMedia'

export type SetValues = Pick<SetEntry, 'weight' | 'reps' | 'durationSec' | 'distanceM' | 'incline' | 'speed'>
export type SetTargets = Pick<SetEntry, 'targetReps' | 'targetDurationSec'>

/** Résumé lisible d'une série, selon le type d'exercice. */
export function describeSet(kind: ExerciseKind, s: SetValues) {
  switch (kind) {
    case 'weight': return `${s.weight ?? 0} kg × ${s.reps ?? 0}`
    case 'bodyweight': return `${s.reps ?? 0} reps${s.weight ? ` (+${s.weight} kg)` : ''}`
    case 'assisted': return `${s.reps ?? 0} reps (assist. ${s.weight ?? 0} kg)`
    case 'time': return `${s.durationSec ?? 0} s`
    case 'carry': return `${s.weight ?? 0} kg × ${s.distanceM ?? 0} m`
    case 'cardio': return `${Math.round((s.durationSec ?? 0) / 60)} min · ${s.incline ?? 0} % · ${s.speed ?? 0} km/h`
  }
}

const LOAD_LABEL: Partial<Record<ExerciseKind, string>> = {
  weight: 'Charge', bodyweight: 'Lest', assisted: 'Assistance', carry: 'Charge / main',
}

interface Props {
  ex: Exercise
  variant: Variant
  workoutId: number
  week: number
  doneSets: SetEntry[]
  active: boolean
  note: string
  onActivate: () => void
  onValidate: (values: SetValues, feel: Feel, targets: SetTargets) => void
  onDeleteSet: (id: number) => void
  onSwap: (variantName: string | null) => void
  onNote: (text: string) => void
}

export default function ExerciseCard({
  ex, variant, workoutId, week, doneSets, active, note, onActivate, onValidate, onDeleteSet, onSwap, onNote,
}: Props) {
  const history = useLiveQuery(() => lastSessionsFor(variant.name, workoutId), [variant.name, workoutId])
  const rx = useMemo(() => (history ? prescribe(ex, variant, week, history) : null), [ex, variant, week, history])

  const [weight, setWeight] = useState(0)
  const [incline, setIncline] = useState(8)
  const [speed, setSpeed] = useState(5)
  const [feel, setFeel] = useState<Feel | null>(null)
  const [partial, setPartial] = useState<number | null>(null)
  const [showCues, setShowCues] = useState(false)
  const [showNote, setShowNote] = useState(!!note)

  const kind = variant.kind
  const isTime = kind === 'time' || kind === 'cardio'
  const canLoad = !variant.noLoad && !isTime
  const step = variant.loadStep ?? 1
  const finished = doneSets.length >= ex.sets
  const lastTime = history?.[0] ?? []
  const target = isTime ? rx?.durationSec : rx?.reps
  const perSide = ex.perSide ? ' / côté' : ''

  // Première fois sur cet exercice : on montre directement comment le faire
  useEffect(() => {
    if (history && history.length === 0 && doneSets.length === 0) setShowCues(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history?.length, variant.name])

  // Charge proposée : celle de la série d'avant aujourd'hui, sinon l'app, sinon le départ du programme
  useEffect(() => {
    if (!rx) return
    const today = doneSets[doneSets.length - 1]
    const prev = today ?? lastTime[0]
    setWeight(today?.weight ?? rx.weight ?? prev?.weight ?? (variant.name === ex.name ? ex.initialLoad ?? 0 : 0))
    if (prev?.incline !== undefined) setIncline(prev.incline)
    if (prev?.speed !== undefined) setSpeed(prev.speed)
    setFeel(null)
    setPartial(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rx, doneSets.length])

  const targets: SetTargets = isTime ? { targetDurationSec: target } : { targetReps: target }

  function values(done: number | undefined): SetValues {
    return {
      weight: canLoad ? weight : undefined,
      reps: !isTime && kind !== 'carry' ? done : undefined,
      durationSec: isTime ? done : undefined,
      distanceM: rx?.distanceM,
      incline: kind === 'cardio' ? incline : undefined,
      speed: kind === 'cardio' ? speed : undefined,
    }
  }

  const objective = !rx
    ? ex.target
    : kind === 'carry' ? `${rx.distanceM ?? 30} m`
    : isTime ? fmt(target ?? 0, variant) : `${target} reps`
  const cues = variant.cues ?? (variant.name === ex.name ? ex.cues : [])
  const thumb = imageUrls(variant)[0]

  return (
    <section className={`rounded-3xl border border-white/[0.06] bg-card/90 p-4 shadow-lg shadow-black/20 ${active ? 'ring-2 ring-accent/60' : ''}`}>
      <button className="w-full text-left" onClick={onActivate}>
        <div className="flex items-start gap-3">
          {thumb && (
            <img src={thumb} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl bg-white object-cover"
              onError={(e) => { e.currentTarget.style.display = 'none' }} />
          )}
          <h3 className={`flex-1 text-lg font-semibold leading-snug ${finished ? 'text-accent' : ''}`}>
            {finished && '✓ '}{variant.name}
          </h3>
          <span className="shrink-0 rounded-lg bg-card2 px-2 py-1 text-sm">{doneSets.length}/{ex.sets}</span>
        </div>
        <div className="mt-1 text-sm text-muted">
          {ex.sets} séries · <b className="text-gray-100">{objective}{perSide}</b> · repos {restLabel(ex.restSec)}
          {variant.name !== ex.name && <> · <i>remplace {ex.name}</i></>}
        </div>
        {lastTime.length > 0 && (
          <div className="mt-1 text-sm">Dernière fois : <span className="text-gray-300">{lastTime.map((s) => describeSet(kind, s)).join(' · ')}</span></div>
        )}
      </button>

      {doneSets.length > 0 && (
        <ul className="mt-3 space-y-1">
          {doneSets.map((s, i) => (
            <li key={s.id} className="flex items-center justify-between rounded-lg bg-card2 px-3 py-2 text-sm">
              <span><b>S{i + 1}</b> · {describeSet(kind, s)} · {FEELS.find((f) => f.value === s.feel)?.label}</span>
              <span className="flex items-center gap-2 text-muted">
                {s.restTakenSec !== undefined && <span>repos {restLabel(s.restTakenSec)}</span>}
                {active && <button aria-label="Supprimer la série" className="px-1 text-rose-300" onClick={() => onDeleteSet(s.id!)}>✕</button>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {active && rx && (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl bg-accent/10 p-3 text-center">
            <div className="text-xs uppercase tracking-wide text-accent">Objectif imposé · série {Math.min(doneSets.length + 1, ex.sets)}/{ex.sets}</div>
            <div className="text-4xl font-bold">{objective}<span className="text-lg font-normal text-muted">{perSide}</span></div>
            {rx.note && <div className="mt-1 text-sm text-gray-300">{rx.note}</div>}
          </div>
          {finished && <p className="text-sm text-accent">Séries terminées ✓ Passe à l'exercice suivant.</p>}

          {!finished && <>
            {canLoad && (
              <Stepper
                label={`${LOAD_LABEL[kind]} (c'est toi qui règles)`} unit="kg" value={weight} step={step}
                decimals={step % 1 ? 1 : 0} onChange={setWeight}
              />
            )}
            {kind === 'cardio' && (
              <div className="flex gap-3">
                <Stepper label="Pente" unit="%" value={incline} step={0.5} decimals={1} onChange={setIncline} />
                <Stepper label="Vitesse" unit="km/h" value={speed} step={0.5} decimals={1} onChange={setSpeed} />
              </div>
            )}

            {partial === null ? (
              <>
                <div>
                  <div className="mb-1 text-xs uppercase tracking-wide text-muted">Ressenti</div>
                  <div className="grid grid-cols-3 gap-2">
                    {FEELS.filter((f) => f.value !== 'echec').map((f) => (
                      <button
                        key={f.value}
                        onClick={() => setFeel(f.value)}
                        className={`rounded-xl py-3 font-semibold ${feel === f.value ? `${f.color} text-white ring-2 ring-white` : 'bg-card2'}`}
                      >{f.label}</button>
                    ))}
                  </div>
                </div>
                <Button className="w-full text-lg" disabled={!feel} onClick={() => onValidate(values(target), feel!, targets)}>
                  ✓ Fait : {objective}
                </Button>
                {kind !== 'carry' && (
                  <button className="w-full text-sm text-muted underline" onClick={() => setPartial(Math.max(0, (target ?? 1) - (isTime ? 5 : 1)))}>
                    Je n'ai pas réussi l'objectif
                  </button>
                )}
              </>
            ) : (
              <div className="space-y-3 rounded-xl border border-amber-500/40 p-3">
                <Stepper
                  label={isTime ? 'Tenu (secondes)' : 'Reps réussies'} value={partial}
                  step={isTime ? (kind === 'cardio' ? 60 : 5) : 1}
                  onChange={(v) => setPartial(Math.min(v, (target ?? 1) - 1))}
                />
                <p className="text-sm text-muted">Pas grave : l'app adaptera l'objectif. Prends ton repos complet.</p>
                <div className="flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => setPartial(null)}>Annuler</Button>
                  <Button className="flex-1" onClick={() => onValidate(values(partial), 'echec', targets)}>Enregistrer</Button>
                </div>
              </div>
            )}
          </>}

          <div className="flex flex-wrap gap-2 text-sm">
            <button
              className={`rounded-xl px-3 py-2 font-semibold ${showCues ? 'bg-accent/20 text-accent' : 'bg-white/[0.07]'}`}
              onClick={() => setShowCues((v) => !v)}
            >{showCues ? 'Masquer' : '🎬 Comment faire ?'}</button>
            <button className="rounded-xl bg-white/[0.07] px-3 py-2" onClick={() => setShowNote((v) => !v)}>Note</button>
          </div>

          {showCues && (
            <div className="space-y-3">
              <ExerciseMedia variant={variant} />
              <ul className="list-disc space-y-1 pl-5 text-sm text-gray-300">
                {cues.length ? cues.map((c) => <li key={c}>{c}</li>) : <li>Mouvement contrôlé, souffler pendant l'effort.</li>}
              </ul>
            </div>
          )}

          {ex.alternatives.length > 0 && (
            <label className="block text-sm">
              <span className="text-muted">Machine prise ou absente ? Remplacer par :</span>
              <select
                className="mt-1 w-full rounded-xl bg-card2 p-3"
                value={variant.name}
                onChange={(e) => onSwap(e.target.value === ex.name ? null : e.target.value)}
              >
                <option value={ex.name}>{ex.name} (prévu)</option>
                {ex.alternatives.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
              </select>
            </label>
          )}

          {showNote && (
            <textarea
              className="w-full rounded-xl bg-card2 p-3 text-sm" rows={2}
              placeholder="Note sur cet exercice (réglage machine, sensation…)"
              defaultValue={note}
              onBlur={(e) => onNote(e.target.value)}
            />
          )}
        </div>
      )}
    </section>
  )
}
