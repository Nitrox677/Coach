import { db } from '../db'
import { EXERCISES, exerciseById } from '../data/program'
import type { Exercise, ExerciseKind, SetEntry, TemplateId, Variant } from '../data/types'

const DAY = 24 * 3600 * 1000

export interface Point { t: number; y: number; detail?: string }

const n = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

/** Texte précis de la meilleure série d'une séance, avec unités. */
function describeBest(kind: ExerciseKind, best: number, s: SetEntry, unit: string) {
  if (kind === 'weight') return `${n(best)} kg × ${s.reps} reps`
  if (kind === 'assisted') return `${n(best)} kg d'assistance × ${s.reps} reps`
  if (kind === 'carry') return `${n(best)} kg par main × ${s.distanceM} m`
  if (kind === 'bodyweight') return s.weight ? `${s.reps} reps avec ${n(s.weight)} kg de lest` : `${s.reps} reps`
  return `${n(best)} ${unit}`
}

function variantByName(ex: Exercise, name: string): Variant {
  return ex.alternatives.find((a) => a.name === name) ?? ex
}

/** Séances prises en compte dans les stats (pas celle en cours). */
async function doneWorkouts() {
  const ws = await db.workouts.where('status').anyOf('terminee', 'interrompue').toArray()
  return new Map(ws.map((w) => [w.id!, w]))
}

/** Ce qu'on trace pour un exercice selon son type. */
export function metricFor(kind: ExerciseKind, noLoad?: boolean) {
  if (kind === 'time') return { label: 'Durée tenue', unit: 's', better: 'up' as const }
  if (kind === 'cardio') return { label: 'Durée', unit: 'min', better: 'up' as const }
  if (kind === 'assisted') return { label: 'Assistance (plus bas = plus fort)', unit: 'kg', better: 'down' as const }
  if (noLoad) return { label: 'Reps max', unit: 'reps', better: 'up' as const }
  if (kind === 'bodyweight') return { label: 'Lest max', unit: 'kg', better: 'up' as const }
  if (kind === 'carry') return { label: 'Charge max par main', unit: 'kg', better: 'up' as const }
  return { label: 'Charge max', unit: 'kg', better: 'up' as const }
}

function valueOf(s: SetEntry, kind: ExerciseKind, noLoad?: boolean) {
  if (kind === 'time') return s.durationSec ?? 0
  if (kind === 'cardio') return Math.round((s.durationSec ?? 0) / 60)
  if (noLoad) return s.reps ?? 0
  return s.weight ?? 0
}

export interface ExerciseStats {
  points: Point[]
  record?: { value: number; t: number; detail: string }
  sessions: number
}

/** Évolution d'un exercice (variante prévue uniquement, pour comparer ce qui est comparable). */
export async function exerciseStats(exerciseId: string): Promise<ExerciseStats> {
  const ex = exerciseById(exerciseId)
  const m = metricFor(ex.kind, ex.noLoad)
  const workouts = await doneWorkouts()
  const sets = (await db.sets.where('exerciseId').equals(exerciseId).toArray())
    .filter((s) => s.variantName === ex.name && workouts.has(s.workoutId))

  const byWorkout = new Map<number, SetEntry[]>()
  for (const s of sets) byWorkout.set(s.workoutId, [...(byWorkout.get(s.workoutId) ?? []), s])

  const points: Point[] = []
  let record: ExerciseStats['record']
  for (const [wid, ss] of byWorkout) {
    const values = ss.map((s) => valueOf(s, ex.kind, ex.noLoad))
    const best = m.better === 'down' ? Math.min(...values) : Math.max(...values)
    const t = workouts.get(wid)!.startedAt
    const bestSet = ss[values.indexOf(best)]
    const detail = describeBest(ex.kind, best, bestSet, m.unit)
    points.push({ t, y: best, detail })
    const isBetter = !record || (m.better === 'down' ? best < record.value : best > record.value)
    if (isBetter) record = { value: best, t, detail }
  }
  points.sort((a, b) => a.t - b.t)
  return { points, record, sessions: points.length }
}

/** Volume (charge × reps) de chaque séance terminée. */
export async function volumePerWorkout(): Promise<{ t: number; y: number; templateId: TemplateId }[]> {
  const workouts = await doneWorkouts()
  const totals = new Map<number, number>()
  await db.sets.each((s) => {
    if (!workouts.has(s.workoutId)) return
    const ex = EXERCISES.find((e) => e.id === s.exerciseId)
    if (!ex) return
    const v = variantByName(ex, s.variantName)
    if (v.kind !== 'weight' && v.kind !== 'bodyweight') return
    const vol = (s.weight ?? 0) * (s.reps ?? 0) * (ex.perSide ? 2 : 1)
    totals.set(s.workoutId, (totals.get(s.workoutId) ?? 0) + vol)
  })
  return [...workouts.values()]
    .map((w) => ({ t: w.startedAt, y: Math.round(totals.get(w.id!) ?? 0), templateId: w.templateId }))
    .sort((a, b) => a.t - b.t)
}

function mondayOf(t: number) {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

/** Nombre de séances par semaine (lundi → dimanche) sur les N dernières semaines. */
export async function weeklyCounts(weeks = 10): Promise<{ week: number; count: number }[]> {
  const workouts = await doneWorkouts()
  const thisMonday = mondayOf(Date.now())
  const out = Array.from({ length: weeks }, (_, i) => ({ week: thisMonday - (weeks - 1 - i) * 7 * DAY, count: 0 }))
  for (const w of workouts.values()) {
    const slot = out.find((o) => o.week === mondayOf(w.startedAt))
    if (slot) slot.count++
  }
  return out
}

export async function bodyweightSeries(): Promise<Point[]> {
  return (await db.bodyweights.orderBy('date').toArray()).map((b) => ({ t: b.date, y: b.kg }))
}
