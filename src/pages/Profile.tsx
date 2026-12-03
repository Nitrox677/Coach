import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Button, Card, Label, Page } from '../components/ui'
import { getProfile, saveProfile, type Profile } from '../data/profile'

const input = 'mt-1 w-full rounded-xl bg-card2 p-3 text-base'

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <Label>{label}</Label>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

/** Profil et santé : enregistrés uniquement sur ce téléphone, utilisés dans les messages pour Claude. */
export default function ProfilePage() {
  const navigate = useNavigate()
  const [p, setP] = useState<Profile | null>(null)
  const [sante, setSante] = useState('')
  const [objectifs, setObjectifs] = useState('')

  useEffect(() => {
    getProfile().then((pr) => {
      setP(pr)
      setSante(pr.sante.join('\n'))
      setObjectifs(pr.objectifs.join('\n'))
    })
  }, [])
  if (!p) return null

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP({ ...p, [k]: v })
  const lines = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean)

  async function save() {
    await saveProfile({ ...p!, sante: lines(sante), objectifs: lines(objectifs) })
    navigate('/plus')
  }

  return (
    <Page title="Mon profil" subtitle="Reste sur ton téléphone (sauf quand tu l'envoies à Claude)" back="/plus">
      <Card className="space-y-4">
        <Field label="Prénom">
          <input className={input} value={p.prenom} onChange={(e) => set('prenom', e.target.value)} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          {([
            ['age', 'Âge (ans)'],
            ['tailleCm', 'Taille (cm)'],
            ['poidsDepartKg', 'Poids (kg)'],
          ] as const).map(([k, label]) => (
            <Field key={k} label={label}>
              <input
                className={input} type="number" inputMode="decimal" min={0}
                value={p[k] || ''}
                onChange={(e) => set(k, Number(e.target.value.replace(',', '.')) || 0)}
              />
            </Field>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <Field label="Santé" hint="Une info par ligne. Elles sont transmises à Claude pour adapter ses conseils.">
          <textarea className={input} rows={3} value={sante} onChange={(e) => setSante(e.target.value)}
            placeholder={'Ex. : problème cardiaque, malaises, blessure…'} />
        </Field>
        <label className="flex items-center gap-3 rounded-xl bg-card2 p-3">
          <input type="checkbox" className="h-5 w-5 accent-emerald-400" checked={p.feuVertCardiologue}
            onChange={(e) => set('feuVertCardiologue', e.target.checked)} />
          <span>J'ai reçu le feu vert du cardiologue pour l'effort intense</span>
        </label>
      </Card>

      <Card className="space-y-4">
        <Field label="Objectifs" hint="Un objectif par ligne.">
          <textarea className={input} rows={3} value={objectifs} onChange={(e) => setObjectifs(e.target.value)}
            placeholder="Ex. : prendre de la masse" />
        </Field>
        <Field label="Expérience en musculation">
          <input className={input} value={p.experience} onChange={(e) => set('experience', e.target.value)} placeholder="Ex. : 6 mois, puis arrêt" />
        </Field>
        <Field label="Situation">
          <input className={input} value={p.situation} onChange={(e) => set('situation', e.target.value)} placeholder="Ex. : étudiant, emploi du temps variable" />
        </Field>
        <Field label="Salle">
          <input className={input} value={p.salle} onChange={(e) => set('salle', e.target.value)} />
        </Field>
        <Field label="Trajet jusqu'à la salle">
          <input className={input} value={p.trajet} onChange={(e) => set('trajet', e.target.value)} placeholder="Ex. : 30 min aller" />
        </Field>
        <Field label="Disponibilités">
          <input className={input} value={p.disponibilites} onChange={(e) => set('disponibilites', e.target.value)} placeholder="Ex. : soir en semaine et samedi" />
        </Field>
      </Card>

      <Button className="w-full text-lg" onClick={save}>Enregistrer</Button>
    </Page>
  )
}
