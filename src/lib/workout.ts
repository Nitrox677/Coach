import { db, getSetting } from '../db'
import type { Feel, SetEntry, TemplateId } from '../data/types'

const ROTATION: TemplateId[] = ['A', 'B', 'C']

export const FEELS: { value: Feel; label: string; rir: number; color: string }[] = [
  { value: 'facile', label: 'Facile', rir: 4, color: 'bg-emerald-600' },
  { value: 'correct', label: 'Correct', rir: 2, color: 'bg-sky-600' },
  { value: 'dur', label: 'Dur', rir: 1, color: 'bg-amber-600' },
  { value: 'echec', label: 'Échec', rir: 0, color: 'bg-rose-700' },
]

export const feelToRir = (f: Feel) => FEELS.find((x) => x.value === f)!.rir

/** Prochaine séance de la rotation A → B → C, d'après la dernière séance terminée. */
export async function nextTemplateId(): Promise<TemplateId> {
  const last = await db.workouts.where('status').equals('terminee').reverse().sortBy('startedAt')
  if (!last.length) return 'A'
  const i = ROTATION.indexOf(last[0].templateId)
  return ROTATION[(i + 1) % ROTATION.length]
}

/** Semaine du programme (1 = première semaine de reprise). */
export async function programWeek(now = Date.now()): Promise<number> {
  const start = await getSetting<number | null>('programStartDate', null)
  if (!start) return 1
  return Math.floor((now - start) / (7 * 24 * 3600 * 1000)) + 1
}

export function phaseFor(week: number) {
  return week <= 2
    ? { name: 'Reprise', rir: 3, text: 'Garde 3 répétitions en réserve (RIR 3). La technique avant tout.' }
    : { name: 'Construction', rir: 2, text: 'Garde 2 répétitions en réserve (RIR 2).' }
}

/**
 * Séries des dernières séances où cette variante a été faite (la plus récente en premier),
 * chaque séance triée par numéro de série.
 */
export async function lastSessionsFor(variantName: string, excludeWorkoutId?: number, count = 2): Promise<SetEntry[][]> {
  const all = await db.sets.where('variantName').equals(variantName).toArray()
  const byWorkout = new Map<number, SetEntry[]>()
  for (const s of all) {
    if (s.workoutId === excludeWorkoutId) continue
    byWorkout.set(s.workoutId, [...(byWorkout.get(s.workoutId) ?? []), s])
  }
  return [...byWorkout.values()]
    .sort((a, b) => Math.max(...b.map((s) => s.doneAt)) - Math.max(...a.map((s) => s.doneAt)))
    .slice(0, count)
    .map((sets) => sets.sort((a, b) => a.setIndex - b.setIndex))
}
