import Dexie, { type EntityTable } from 'dexie'
import type { BodyWeight, SetEntry, SettingRow, Workout } from './data/types'

/**
 * Base locale (IndexedDB). Le programme (exercices/séances) est dans le code
 * pour l'étape 1 ; il passera en base quand on pourra le modifier (étape 2).
 */
export const db = new Dexie('coach') as Dexie & {
  workouts: EntityTable<Workout, 'id'>
  sets: EntityTable<SetEntry, 'id'>
  settings: EntityTable<SettingRow, 'key'>
  bodyweights: EntityTable<BodyWeight, 'id'>
}

db.version(1).stores({
  workouts: '++id, templateId, startedAt, status',
  sets: '++id, workoutId, exerciseId, variantName, doneAt',
  settings: 'key',
})
db.version(2).stores({
  bodyweights: '++id, date',
})

/** Une pesée par semaine suffit : on la redemande au bout de 6 jours. */
export async function weighInDue(): Promise<boolean> {
  const last = await db.bodyweights.orderBy('date').last()
  return !last || Date.now() - last.date > 6 * 24 * 3600 * 1000
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key)
  return row ? (row.value as T) : fallback
}

export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value })
}

/** Demande à Android de ne pas effacer nos données en cas de manque de place. */
export async function requestPersistence(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
