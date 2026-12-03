import type { Exercise, SetEntry, Variant } from '../data/types'

/**
 * Objectif imposé pour la séance du jour. Les reps (ou la durée) sont fixées par l'app ;
 * la charge est seulement proposée, c'est l'utilisateur qui la règle.
 */
export interface Prescription {
  reps?: number
  durationSec?: number
  distanceM?: number
  /** charge proposée (kg) ; undefined = charge de départ du programme */
  weight?: number
  /** explication courte affichée sur la carte */
  note?: string
}

const repsBased = (v: Variant) => v.kind === 'weight' || v.kind === 'bodyweight' || v.kind === 'assisted'
const timeBased = (v: Variant) => v.kind === 'time' || v.kind === 'cardio'

/** Série réussie = objectif atteint sans échec. */
function setOk(s: SetEntry, target: number, isTime: boolean) {
  const done = isTime ? s.durationSec ?? 0 : s.reps ?? 0
  return s.feel !== 'echec' && done >= target
}

const targetOf = (s: SetEntry, isTime: boolean, fallback: number) =>
  (isTime ? s.targetDurationSec : s.targetReps) ?? fallback

export function prescribe(ex: Exercise, variant: Variant, week: number, history: SetEntry[][]): Prescription {
  const reprise = week <= 2
  const step = variant.loadStep ?? 1
  // Tractions assistées : progresser = BAISSER l'assistance
  const sign = variant.kind === 'assisted' ? -1 : 1
  const canLoad = !variant.noLoad && variant.kind !== 'time' && variant.kind !== 'cardio'
  const isTime = timeBased(variant)

  const lo = isTime ? ex.durMin ?? 30 : ex.repsMin ?? 10
  const hi = isTime ? ex.durMax ?? lo : ex.repsMax ?? lo
  const inc = isTime ? ex.durStep ?? 5 : 1

  const [last, before] = history
  const distanceM = variant.kind === 'carry' ? ex.defaultDistance ?? 30 : undefined

  // Première fois : en reprise on commence léger en haut de fourchette, sinon en bas
  if (!last?.length) {
    const first = isTime ? lo : reprise && canLoad ? ex.repriseReps ?? hi : lo
    return {
      ...(isTime ? { durationSec: first } : repsBased(variant) ? { reps: first } : {}),
      distanceM,
      note: canLoad ? 'Première fois : choisis une charge avec laquelle tu finis en gardant 3 reps en réserve.' : undefined,
    }
  }

  const lastTarget = targetOf(last[0], isTime, isTime ? lo : hi)
  const lastWeight = last[0].weight
  const failed = (sess: SetEntry[]) => sess.some((s) => !setOk(s, targetOf(s, isTime, lastTarget), isTime))
  const complete = last.length >= ex.sets
  // RIR ≥ 2 sur toutes les séries = ressenti facile ou correct
  const allGood = complete && !failed(last) && last.every((s) => s.feel === 'facile' || s.feel === 'correct')
  const allEasy = allGood && last.every((s) => s.feel === 'facile')

  const out = (target: number, weight: number | undefined, note: string): Prescription => ({
    ...(isTime ? { durationSec: target } : repsBased(variant) ? { reps: target } : {}),
    distanceM, weight, note,
  })
  const roundStep = (w: number) => Math.max(0, Math.round(w / step) * step)

  // Échec 2 séances de suite → −10 % de charge (ou +10 % d'assistance)
  if (failed(last) && before?.length && failed(before) && canLoad && lastWeight) {
    const w = roundStep(lastWeight * (1 + sign * -0.1))
    return out(lastTarget, w, `2 séances difficiles d'affilée : charge ${sign > 0 ? 'baissée' : 'assistance montée'} de 10 % (${w} kg).`)
  }
  if (failed(last)) return out(lastTarget, lastWeight, 'Objectif pas atteint la dernière fois : même objectif aujourd\'hui.')
  if (!allGood) return out(lastTarget, lastWeight, 'Même objectif : vise « correct » sur chaque série.')

  // Progression des exercices en durée : on ajoute un palier jusqu'au plafond
  if (isTime) {
    const next = Math.min(hi, lastTarget + inc)
    return out(next, undefined, next > lastTarget ? `Bravo : objectif monté à ${fmt(next, variant)}.` : 'Plafond atteint : garde cet objectif.')
  }

  // Farmer walk : distance fixe, on monte la charge quand tout est validé
  if (variant.kind === 'carry') {
    return allEasy && lastWeight !== undefined
      ? out(0, lastWeight + step, `Facile la dernière fois : essaie ${lastWeight + step} kg par main.`)
      : out(0, lastWeight, 'Même charge, distance imposée.')
  }

  // Double progression sur les reps
  if (reprise) {
    // Semaines 1-2 : reps fixes, on ne monte la charge que si c'était facile
    if (allEasy && canLoad && lastWeight !== undefined) {
      const w = roundStep(lastWeight + sign * step)
      return out(lastTarget, w, `C'était facile : ${variant.kind === 'assisted' ? 'assistance' : 'charge'} proposée ${w} kg.`)
    }
    return out(lastTarget, lastWeight, 'Phase reprise : même objectif, technique avant tout.')
  }
  if (lastTarget >= hi) {
    if (!canLoad) return out(hi, undefined, 'Plafond atteint : passe à une variante plus dure (on en reparlera).')
    const w = roundStep((lastWeight ?? 0) + sign * step)
    return out(lo, w, `Objectif ${hi} reps validé : ${variant.kind === 'assisted' ? 'assistance' : 'charge'} ${w} kg et on repart à ${lo} reps.`)
  }
  return out(lastTarget + 1, lastWeight, `Validé la dernière fois : on monte à ${lastTarget + 1} reps.`)
}

export function fmt(value: number, variant: Variant) {
  return variant.kind === 'cardio' ? `${Math.round(value / 60)} min` : `${value} s`
}
