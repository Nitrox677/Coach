import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { TEMPLATE_STYLE } from '../lib/theme'
import { Button, Card, Page } from '../components/ui'
import { db, getSetting, setSetting } from '../db'
import { TEMPLATES } from '../data/program'
import type { Checklist, TemplateId } from '../data/types'
import { unlockAudio } from '../lib/device'
import { nextTemplateId } from '../lib/workout'

function YesNo({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <div>
      <div className="mb-2">{label}</div>
      <div className="flex gap-2">
        {[true, false].map((v) => (
          <button
            key={String(v)}
            type="button"
            onClick={() => onChange(v)}
            className={`flex-1 rounded-2xl py-3 font-semibold ${value === v ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950' : 'bg-white/[0.07]'}`}
          >{v ? 'Oui' : 'Non'}</button>
        ))}
      </div>
    </div>
  )
}

export default function SessionStart() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const inProgress = useLiveQuery(() => db.workouts.where('status').equals('en_cours').first(), [], null)
  const [templateId, setTemplateId] = useState<TemplateId | null>(null)
  const [ate, setAte] = useState<boolean | null>(null)
  const [water, setWater] = useState<boolean | null>(null)
  const [palp, setPalp] = useState<boolean | null>(null)
  const [feeling, setFeeling] = useState(7)

  // Séance choisie depuis l'accueil (?t=B), sinon la suivante de la rotation
  useEffect(() => {
    const fromUrl = params.get('t')
    if (fromUrl === 'A' || fromUrl === 'B' || fromUrl === 'C') setTemplateId(fromUrl)
    else nextTemplateId().then((id) => setTemplateId((cur) => cur ?? id))
  }, [params])

  if (inProgress === null || !templateId) return null

  if (inProgress) {
    return (
      <Page title="Séance en cours">
        <Card>
          <p>Tu as une séance {inProgress.templateId} commencée.</p>
          <div className="mt-4 flex flex-col gap-2">
            <Link to={`/seance/${inProgress.id}`} className="rounded-xl bg-accent py-3 text-center font-semibold text-bg">Reprendre</Link>
            <Link to={`/seance/${inProgress.id}/fin`} className="rounded-xl bg-card2 py-3 text-center">Terminer cette séance</Link>
          </div>
        </Card>
      </Page>
    )
  }

  const complete = ate !== null && water !== null && palp !== null
  const warnings: string[] = []
  if (ate === false) warnings.push('Tu n\'as pas mangé récemment : prends une collation (banane, compote, barre) et attends 20-30 min. C\'est un facteur classique de malaise vagal.')
  if (water === false) warnings.push('Prends une bouteille d\'eau avant de commencer.')
  if (palp) warnings.push('Palpitations aujourd\'hui : séance allégée conseillée (charges plus légères, repos plus longs). Si elles sont inhabituelles, plus fortes ou fréquentes que d\'habitude, reporte la séance et parles-en à un médecin.')
  if (feeling <= 3) warnings.push('Tu ne te sens pas en forme : une séance courte et légère, ou du repos, c\'est très bien aussi.')

  async function start() {
    unlockAudio()
    const checklist: Checklist = { ate: !!ate, water: !!water, feeling, palpitations: !!palp }
    if (!(await getSetting<number | null>('programStartDate', null))) {
      const d = new Date(); d.setHours(0, 0, 0, 0)
      await setSetting('programStartDate', d.getTime())
    }
    const id = await db.workouts.add({
      templateId: templateId!, startedAt: Date.now(), status: 'en_cours', checklist,
      substitutions: {}, exerciseNotes: {}, notes: '', symptoms: [], unwellEvents: [],
    })
    navigate(`/seance/${id}`)
  }

  return (
    <Page title="Nouvelle séance" subtitle="Choisis ta séance, puis la checklist">
      <div className="grid grid-cols-3 gap-2">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => setTemplateId(t.id)}
            className={`rounded-2xl p-3 text-left transition ${templateId === t.id
              ? `bg-gradient-to-br ${TEMPLATE_STYLE[t.id].grad} text-white shadow-lg ring-2 ring-white/70`
              : 'border border-white/[0.06] bg-card text-gray-300'}`}
          >
            <div className="text-3xl font-black">{t.id}</div>
            <div className="text-xs leading-tight">{t.subtitle}</div>
          </button>
        ))}
      </div>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Checklist (10 s)</h2>
        <YesNo label="As-tu mangé dans les 1-2 dernières heures ?" value={ate} onChange={setAte} />
        <YesNo label="As-tu de l'eau ?" value={water} onChange={setWater} />
        <div>
          <div className="mb-2 flex justify-between"><span>Comment te sens-tu ?</span><span className="font-bold">{feeling}/10</span></div>
          <input
            type="range" min={0} max={10} value={feeling}
            onChange={(e) => setFeeling(Number(e.target.value))}
            className="w-full accent-emerald-400"
          />
        </div>
        <YesNo label="Des palpitations aujourd'hui ?" value={palp} onChange={setPalp} />
      </Card>

      {warnings.length > 0 && (
        <Card className="space-y-2 border border-amber-500/40 bg-amber-500/10 text-amber-100">
          {warnings.map((w) => <p key={w}>⚠️ {w}</p>)}
        </Card>
      )}

      <Button className="w-full text-lg" disabled={!complete} onClick={start}>
        Démarrer la séance {templateId}
      </Button>
    </Page>
  )
}
