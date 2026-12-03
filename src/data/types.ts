/** Façon dont on mesure un exercice → détermine les champs de saisie. */
export type ExerciseKind =
  | 'weight' // charge (kg) + reps
  | 'bodyweight' // reps, charge optionnelle (lest)
  | 'assisted' // assistance (kg, on progresse en baissant) + reps
  | 'time' // durée en secondes
  | 'carry' // charge + distance (farmer walk)
  | 'cardio' // durée (min), pente (%), vitesse (km/h)

export interface Variant {
  name: string
  kind: ExerciseKind
  /** pas d'incrément de charge suggéré pour les boutons +/− */
  loadStep?: number
  /** exercice au poids du corps sans lest possible (pompes, élastique) */
  noLoad?: boolean
  /** dossier d'images dans free-exercise-db (domaine public), ex. "Goblet_Squat" */
  img?: string
  /** n'afficher que la 1re image (position statique, ex. dead hang) */
  imgStatic?: boolean
  /** précision si l'image n'est pas exactement l'exercice */
  imgNote?: string
  cues?: string[]
}

export interface Exercise extends Variant {
  id: string
  sets: number
  /** fourchette affichée dans le programme, ex. "8-10", "30-60 s" */
  target: string
  /** fourchette de reps imposée (double progression : on monte de min à max, puis +charge) */
  repsMin?: number
  repsMax?: number
  /** reps imposées pendant la reprise (semaines 1-2), sinon repsMax */
  repriseReps?: number
  /** durée imposée (s) : départ, plafond, palier de progression */
  durMin?: number
  durMax?: number
  durStep?: number
  defaultDistance?: number
  perSide?: boolean
  restSec: number
  startLoad?: string
  /** charge proposée à la toute première séance */
  initialLoad?: number
  alternatives: Variant[]
  cues: string[]
}

export type TemplateId = 'A' | 'B' | 'C'

export interface Template {
  id: TemplateId
  name: string
  subtitle: string
  exerciseIds: string[]
}

export type Feel = 'facile' | 'correct' | 'dur' | 'echec'

export interface SetEntry {
  id?: number
  workoutId: number
  /** id de l'exercice du programme (le "créneau") */
  exerciseId: string
  /** nom réellement fait (peut être une alternative) */
  variantName: string
  setIndex: number
  weight?: number
  reps?: number
  durationSec?: number
  distanceM?: number
  incline?: number
  speed?: number
  /** objectif imposé par l'app pour cette série */
  targetReps?: number
  targetDurationSec?: number
  feel: Feel
  rir: number
  restPlannedSec: number
  /** repos réellement pris avant la série suivante (rempli à la série suivante) */
  restTakenSec?: number
  doneAt: number
}

export interface Checklist {
  ate: boolean
  water: boolean
  feeling: number
  palpitations: boolean
}

export type Symptom = 'aucun' | 'palpitations' | 'vertige' | 'malaise' | 'autre'

export interface Workout {
  id?: number
  templateId: TemplateId
  startedAt: number
  endedAt?: number
  status: 'en_cours' | 'terminee' | 'interrompue'
  checklist?: Checklist
  /** exerciseId → nom de l'alternative choisie */
  substitutions: Record<string, string>
  exerciseNotes: Record<string, string>
  notes: string
  symptoms: Symptom[]
  symptomsOther?: string
  /** horodatages des appuis sur "Je ne me sens pas bien" */
  unwellEvents: number[]
  warmupDone?: boolean
}

export interface BodyWeight {
  id?: number
  /** horodatage de la pesée */
  date: number
  kg: number
}

export interface SettingRow {
  key: string
  value: unknown
}
