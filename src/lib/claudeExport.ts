import { db } from '../db'
import { EXERCISES, TEMPLATES, exerciseById, templateById } from '../data/program'
import { getProfile, profileIsEmpty } from '../data/profile'
import type { Exercise, SetEntry, Workout } from '../data/types'
import { describeSet } from '../components/ExerciseCard'
import { exerciseStats, metricFor, weeklyCounts } from './stats'
import { phaseFor, programWeek, FEELS } from './workout'
import { restLabel } from './format'

export type ClaudeRequest = 'analyse' | 'programme' | 'libre'

export const REQUESTS: { id: ClaudeRequest; label: string; text: string }[] = [
  {
    id: 'analyse',
    label: 'Analyser mes séances',
    text: 'Analyse mes séances sur la période : progression de chaque exercice, régularité, évolution de mon poids, repos réellement pris et symptômes notés. Dis-moi ce qui va bien, ce qui coince et ce que je dois changer, avec des ajustements de charge concrets pour mes prochaines séances.',
  },
  {
    id: 'programme',
    label: 'Adapter mon programme',
    text: 'Dois-je faire évoluer mon programme (choix des exercices, séries, fourchettes de reps, cardio) ? Propose des modifications précises et justifiées, faisables dans une salle Basic-Fit, en respectant mes contraintes de santé.',
  },
  { id: 'libre', label: 'Question libre', text: '' },
]

const DAY = 24 * 3600 * 1000

const isoDay = (t: number) => {
  const d = new Date(t)
  const p = (x: number) => String(x).padStart(2, '0')
  const wd = d.toLocaleDateString('fr-FR', { weekday: 'short' })
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} (${wd})`
}
const n = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const cell = (s: string) => s.replace(/\|/g, '/').replace(/\n/g, ' ')

function variantKind(ex: Exercise, name: string) {
  return (ex.alternatives.find((a) => a.name === name) ?? ex).kind
}

function objective(ex: Exercise, s: SetEntry) {
  const kind = variantKind(ex, s.variantName)
  if (s.targetReps !== undefined) return `${s.targetReps} reps${ex.perSide ? '/côté' : ''}`
  if (s.targetDurationSec !== undefined) return kind === 'cardio' ? `${Math.round(s.targetDurationSec / 60)} min` : `${s.targetDurationSec} s`
  if (kind === 'carry') return `${s.distanceM ?? ex.defaultDistance} m`
  return '—'
}

function workoutBlock(w: Workout, sets: SetEntry[]): string {
  const t = templateById(w.templateId)
  const dur = w.endedAt ? `${Math.round((w.endedAt - w.startedAt) / 60000)} min` : 'durée inconnue'
  const lines: string[] = []
  lines.push(`### ${isoDay(w.startedAt)} — Séance ${t.id} (${t.subtitle}) · ${dur}${w.status === 'interrompue' ? ' · INTERROMPUE' : ''}`)
  if (w.checklist) {
    const c = w.checklist
    lines.push(`- Avant : mangé dans les 1-2 h : ${c.ate ? 'oui' : 'NON'} · eau : ${c.water ? 'oui' : 'NON'} · forme : ${c.feeling}/10 · palpitations ce jour : ${c.palpitations ? 'OUI' : 'non'}`)
  }
  const symptoms = w.symptoms.length ? w.symptoms.join(', ') : 'non renseigné'
  lines.push(`- Symptômes : ${symptoms}${w.symptomsOther ? ` (${w.symptomsOther})` : ''}`)
  if (w.notes) lines.push(`- Notes : ${w.notes}`)
  if (!sets.length) {
    lines.push('- Aucune série enregistrée.')
    return lines.join('\n')
  }
  lines.push('', '| Exercice | Série | Objectif | Réalisé | Ressenti (RIR estimé) | Repos pris / conseillé |', '|---|---|---|---|---|---|')
  const order = t.exerciseIds
  const sorted = [...sets].sort((a, b) => order.indexOf(a.exerciseId) - order.indexOf(b.exerciseId) || a.setIndex - b.setIndex)
  for (const s of sorted) {
    const ex = exerciseById(s.exerciseId)
    const feel = FEELS.find((f) => f.value === s.feel)?.label ?? s.feel
    const rest = s.restTakenSec !== undefined ? restLabel(s.restTakenSec) : '—'
    const name = s.variantName === ex.name ? ex.name : `${s.variantName} (remplace ${ex.name})`
    lines.push(`| ${cell(name)} | ${s.setIndex + 1} | ${objective(ex, s)} | ${describeSet(variantKind(ex, s.variantName), s)} | ${feel} (${s.rir}) | ${rest} / ${restLabel(s.restPlannedSec)} |`)
  }
  const notes = Object.entries(w.exerciseNotes).filter(([, v]) => v.trim())
  for (const [exId, note] of notes) lines.push(`- Note ${exerciseById(exId).name} : ${note}`)
  return lines.join('\n')
}

/** Construit le message Markdown complet à envoyer à Claude. */
export async function buildClaudeMessage(request: ClaudeRequest, question: string, weeks: number): Promise<string> {
  const now = Date.now()
  const since = now - weeks * 7 * DAY
  const [profile, week, weights, allWorkouts] = await Promise.all([
    getProfile(),
    programWeek(),
    db.bodyweights.orderBy('date').toArray(),
    db.workouts.where('startedAt').above(since).sortBy('startedAt'),
  ])
  const workouts = allWorkouts.filter((w) => w.status !== 'en_cours')
  const phase = phaseFor(week)
  const lastWeight = weights[weights.length - 1]
  const out: string[] = []

  out.push(`# Demande de suivi sportif — app Coach (${isoDay(now)})`)
  out.push('', 'Bonjour Claude ! Je t\'envoie les données de mon app de musculation. Réponds en français, simplement : je ne suis pas expert.')

  // Profil
  out.push('', '## Mon profil')
  const ident = [
    profile.prenom,
    profile.age ? `${profile.age} ans` : '',
    profile.tailleCm ? `${profile.tailleCm} cm` : '',
    lastWeight ? `${n(lastWeight.kg)} kg (pesée du ${isoDay(lastWeight.date)})` : profile.poidsDepartKg ? `environ ${profile.poidsDepartKg} kg` : '',
  ].filter(Boolean)
  if (profileIsEmpty(profile) && !lastWeight) out.push('- (profil pas encore rempli dans l\'app)')
  if (ident.length) out.push(`- ${ident.join(', ')}`)
  if (profile.situation) out.push(`- ${profile.situation}`)
  if (profile.salle || profile.disponibilites) {
    out.push(`- ${profile.salle ? `Salle : ${profile.salle}${profile.trajet ? ` (trajet ${profile.trajet})` : ''}. ` : ''}${profile.disponibilites}`.trim())
  }
  if (profile.experience) out.push(`- Expérience : ${profile.experience}`)
  if (profile.objectifs.length) out.push(`- Objectifs : ${profile.objectifs.join(' ; ')}`)

  // Santé
  out.push('', '## Santé (très important)')
  if (profile.sante.length === 0) out.push('- Aucun problème de santé renseigné dans l\'app.')
  for (const s of profile.sante) out.push(`- ${s}`)
  out.push(`- Feu vert du cardiologue : ${profile.feuVertCardiologue ? 'OUI' : 'NON, pas encore reçu'}`)
  if (!profile.feuVertCardiologue) {
    out.push('- Contrainte : ne propose JAMAIS d\'aller à l\'échec ni de dépasser la zone 2 en cardio tant que le feu vert n\'est pas reçu.')
  }
  out.push('- Si un symptôme noté (palpitations, vertige, malaise) t\'inquiète, dis-le clairement et conseille-moi de consulter.')

  // Programme
  out.push('', `## Mon programme actuel (semaine ${week}, phase ${phase.name} : ${phase.text})`)
  out.push('Rotation A → B → C, 3 à 4 séances par semaine. Échauffement de 10 min et retour au calme à chaque fois.')
  out.push('Règles de l\'app : les reps sont imposées (double progression). Quand toutes les séries sont réussies avec RIR ≥ 2, l\'objectif monte d\'une rep ; en haut de la fourchette, la charge augmente et l\'objectif redescend. Après 2 séances ratées : −10 %.')
  for (const t of TEMPLATES) {
    out.push('', `**Séance ${t.id} — ${t.subtitle}**`)
    for (const id of t.exerciseIds) {
      const ex = exerciseById(id)
      out.push(`- ${ex.name} : ${ex.sets} × ${ex.target}, repos ${restLabel(ex.restSec)}`)
    }
  }

  // Bilan par exercice
  out.push('', '## Bilan par exercice (depuis le début)')
  out.push('| Exercice | Séances | Record | Mesure |', '|---|---|---|---|')
  for (const ex of EXERCISES) {
    const st = await exerciseStats(ex.id)
    if (!st.sessions) continue
    const m = metricFor(ex.kind, ex.noLoad)
    out.push(`| ${ex.name} | ${st.sessions} | ${st.record?.detail ?? '—'} | ${m.label} (${m.unit}) |`)
  }

  // Poids corporel
  out.push('', '## Poids corporel (pesées hebdo, balance de la salle)')
  if (weights.length) {
    out.push(weights.map((w) => `- ${isoDay(w.date)} : ${n(w.kg)} kg`).join('\n'))
    if (weights.length > 1) out.push(`- Évolution totale : ${weights[weights.length - 1].kg - weights[0].kg >= 0 ? '+' : ''}${n(weights[weights.length - 1].kg - weights[0].kg)} kg`)
  } else out.push('- Aucune pesée enregistrée pour l\'instant.')

  // Régularité
  const counts = await weeklyCounts(weeks)
  out.push('', `## Régularité (séances par semaine, ${weeks} dernières semaines)`)
  out.push(counts.map((c) => `- Semaine du ${isoDay(c.week)} : ${c.count}`).join('\n'))

  // Séances détaillées
  out.push('', `## Détail des séances (${weeks} dernières semaines : ${workouts.length} séance${workouts.length > 1 ? 's' : ''})`)
  out.push('Ressenti → RIR estimé : Facile = 4, Correct = 2, Dur = 1, Échec = 0. « Repos pris » = temps réel entre deux séries.')
  if (!workouts.length) out.push('', 'Aucune séance terminée sur cette période.')
  for (const w of workouts) {
    const sets = await db.sets.where('workoutId').equals(w.id!).toArray()
    out.push('', workoutBlock(w, sets))
  }

  // Demande
  const base = REQUESTS.find((r) => r.id === request)!.text
  const ask = [base, question.trim()].filter(Boolean).join('\n\n')
  out.push('', '## Ma demande', ask || '(Aucune question précisée : fais une analyse générale.)')

  // Format de réponse
  out.push('', '## Format de ta réponse')
  out.push('Explique d\'abord en texte simple. Puis termine OBLIGATOIREMENT ta réponse par un bloc JSON dans ce format exact (mon app le lira) :')
  out.push('```json', JSON.stringify({
    ajustements: [{ exercice: 'Goblet squat', nouvelle_charge_kg: 14, reps_cibles: '3x8-10', raison: '...' }],
    conseils: ['...'],
    alerte_sante: null,
  }, null, 2), '```')
  out.push('Utilise exactement les noms d\'exercices de mon programme. Mets "alerte_sante" à un texte si quelque chose t\'inquiète, sinon null.')

  return out.join('\n')
}

/**
 * Copie le message puis ouvre le menu de partage Android (pour choisir l'app Claude).
 * Retourne ce qui s'est passé pour l'afficher.
 */
export async function sendToClaude(text: string): Promise<'partage' | 'copie' | 'annule' | 'echec'> {
  let copied = false
  try {
    await navigator.clipboard.writeText(text)
    copied = true
  } catch { /* presse-papiers refusé : on tente quand même le partage */ }

  if (navigator.share) {
    try {
      await navigator.share({ title: 'Mes données Coach', text })
      return 'partage'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return copied ? 'copie' : 'annule'
    }
  }
  return copied ? 'copie' : 'echec'
}
