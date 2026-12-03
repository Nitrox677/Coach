import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button, Card, Page } from '../components/ui'
import { describeSet } from '../components/ExerciseCard'
import { db, weighInDue } from '../db'
import WeighIn from '../components/WeighIn'
import { exerciseById, templateById } from '../data/program'
import type { Symptom } from '../data/types'
import { dateTimeFr, mmss } from '../lib/format'

const SYMPTOMS: { value: Symptom; label: string }[] = [
  { value: 'aucun', label: 'Aucun' },
  { value: 'palpitations', label: 'Palpitations' },
  { value: 'vertige', label: 'Vertige' },
  { value: 'malaise', label: 'Malaise' },
  { value: 'autre', label: 'Autre' },
]

export default function FinishSession() {
  const id = Number(useParams().id)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const workout = useLiveQuery(() => db.workouts.get(id), [id])
  const sets = useLiveQuery(() => db.sets.where('workoutId').equals(id).sortBy('doneAt'), [id])
  const [symptoms, setSymptoms] = useState<Symptom[]>([])
  const [other, setOther] = useState('')
  const [notes, setNotes] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  // calculé une seule fois : la carte reste affichée après l'enregistrement du poids
  const [weighDue, setWeighDue] = useState(false)
  useEffect(() => { weighInDue().then(setWeighDue) }, [])

  useEffect(() => {
    if (!workout) return
    setSymptoms(workout.symptoms.length ? workout.symptoms : params.get('malaise') ? ['malaise'] : [])
    setOther(workout.symptomsOther ?? '')
    setNotes(workout.notes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workout?.id])

  if (!workout || !sets) return null
  const template = templateById(workout.templateId)
  const editing = workout.status === 'en_cours'
  const end = workout.endedAt ?? Date.now()

  function toggle(s: Symptom) {
    setSymptoms((cur) => {
      if (s === 'aucun') return ['aucun']
      const without = cur.filter((x) => x !== 'aucun' && x !== s)
      return cur.includes(s) ? without : [...without, s]
    })
  }

  async function save() {
    await db.workouts.update(id, {
      status: params.get('malaise') ? 'interrompue' : 'terminee',
      endedAt: Date.now(),
      symptoms, symptomsOther: symptoms.includes('autre') ? other : undefined, notes,
    })
    navigate('/')
  }

  async function remove() {
    await db.transaction('rw', db.workouts, db.sets, async () => {
      await db.sets.where('workoutId').equals(id).delete()
      await db.workouts.delete(id)
    })
    navigate('/')
  }

  const byExercise = template.exerciseIds
    .map((exId) => ({ ex: exerciseById(exId), sets: sets.filter((s) => s.exerciseId === exId) }))
    .filter((g) => g.sets.length)

  return (
    <Page title={editing ? 'Fin de séance' : `Séance ${template.id}`} back={editing ? `/seance/${id}` : '/progres'}>
      <Card>
        <div className="text-muted">{dateTimeFr(workout.startedAt)}</div>
        <div className="mt-1 text-lg">{template.name} · {mmss((end - workout.startedAt) / 1000)} · {sets.length} séries</div>
        {byExercise.map(({ ex, sets: s }) => (
          <div key={ex.id} className="mt-2 text-sm">
            <b>{s[0].variantName}</b> : <span className="text-gray-300">{s.map((x) => describeSet(
              (ex.alternatives.find((a) => a.name === x.variantName) ?? ex).kind, x)).join(' · ')}</span>
          </div>
        ))}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">Symptômes pendant ou après la séance</h2>
        <div className="flex flex-wrap gap-2">
          {SYMPTOMS.map((s) => (
            <button
              key={s.value}
              disabled={!editing}
              onClick={() => toggle(s.value)}
              className={`rounded-xl px-4 py-3 font-semibold ${symptoms.includes(s.value) ? (s.value === 'aucun' ? 'bg-accent text-bg' : 'bg-amber-600 text-white') : 'bg-card2'}`}
            >{s.label}</button>
          ))}
        </div>
        {symptoms.includes('autre') && (
          <input
            className="w-full rounded-xl bg-card2 p-3" placeholder="Précise…" value={other}
            disabled={!editing} onChange={(e) => setOther(e.target.value)}
          />
        )}
        {symptoms.some((s) => s !== 'aucun') && editing && (
          <p className="text-sm text-amber-200">
            Noté, ce sera dans tes exports pour Claude. Si ces symptômes reviennent ou sont inhabituels, parles-en à ton médecin ou au cardiologue.
          </p>
        )}
      </Card>

      {editing && weighDue && (
        <Card>
          <h2 className="mb-2 text-lg font-semibold">Pesée de la semaine</h2>
          <WeighIn compact />
          <p className="mt-2 text-center text-xs text-muted">Facultatif : pèse-toi sur la balance de la salle avant de partir.</p>
        </Card>
      )}

      <Card>
        <h2 className="mb-2 text-lg font-semibold">Notes de séance</h2>
        <textarea
          className="w-full rounded-xl bg-card2 p-3" rows={3} value={notes} disabled={!editing}
          placeholder="Énergie, sommeil, machine occupée…" onChange={(e) => setNotes(e.target.value)}
        />
      </Card>

      {editing && (
        <Button className="w-full text-lg" disabled={!symptoms.length} onClick={save}>
          Enregistrer la séance
        </Button>
      )}
      {editing && !symptoms.length && <p className="text-center text-sm text-muted">Indique tes symptômes (ou « Aucun ») pour enregistrer.</p>}

      {!confirmDelete
        ? <Button variant="ghost" className="w-full" onClick={() => setConfirmDelete(true)}>Supprimer cette séance</Button>
        : (
          <Card className="space-y-2 border border-rose-500/50">
            <p>Supprimer définitivement cette séance et ses {sets.length} séries ?</p>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setConfirmDelete(false)}>Non</Button>
              <Button variant="danger" className="flex-1" onClick={remove}>Oui, supprimer</Button>
            </div>
          </Card>
        )}
    </Page>
  )
}
