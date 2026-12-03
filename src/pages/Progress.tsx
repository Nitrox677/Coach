import { useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { BarChart, LineChart, shortDate } from '../components/charts'
import { Card, Icon, Label, Page } from '../components/ui'
import WeighIn from '../components/WeighIn'
import { db, getSetting, setSetting } from '../db'
import { TEMPLATES, exerciseById, templateById } from '../data/program'
import { dateFr, dateTimeFr } from '../lib/format'
import { bodyweightSeries, exerciseStats, metricFor, volumePerWorkout, weeklyCounts } from '../lib/stats'
import { TEMPLATE_STYLE } from '../lib/theme'

const dm = (t: number) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}` }
const num = (v: number) => String(v).replace('.', ',')

function ChartCard({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </Card>
  )
}

function WeightSection() {
  const [adding, setAdding] = useState(false)
  const [editGoal, setEditGoal] = useState(false)
  const data = useLiveQuery(async () => ({
    points: await bodyweightSeries(),
    goal: await getSetting<number | null>('weightGoal', null),
  }))
  if (!data) return null
  const { points, goal } = data
  const first = points[0], last = points[points.length - 1]
  const delta = first && last ? Math.round((last.y - first.y) * 10) / 10 : 0

  return (
    <ChartCard
      title="Poids corporel"
      subtitle={last ? `${num(last.y)} kg${points.length > 1 ? ` · ${delta >= 0 ? '+' : ''}${num(delta)} kg depuis le ${dateFr(first.t)}` : ''}` : 'Une pesée par semaine, à la salle'}
      right={<button className="rounded-full bg-white/[0.07] px-3 py-1.5 text-sm font-semibold" onClick={() => setAdding((v) => !v)}>{adding ? 'Fermer' : '+ Pesée'}</button>}
    >
      {adding && <div className="mb-4"><WeighIn compact onSaved={() => setTimeout(() => setAdding(false), 800)} /></div>}
      <LineChart
        points={points.map((p) => ({ ...p, detail: `${num(p.y)} kg` }))}
        color="#34d399" unit="kg" yTitle="Poids (kg)" goal={goal ?? undefined}
      />
      <div className="mt-2 flex items-center justify-between text-sm">
        {editGoal ? (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const v = Number(String(new FormData(e.currentTarget).get('goal')).replace(',', '.'))
              if (v > 30 && v < 150) void setSetting('weightGoal', v)
              setEditGoal(false)
            }}
          >
            <input name="goal" inputMode="decimal" defaultValue={goal ?? ''} placeholder="ex. 60" className="w-20 rounded-xl bg-card2 px-3 py-2" autoFocus />
            <span>kg</span>
            <button className="rounded-xl bg-accent px-3 py-2 font-semibold text-bg">OK</button>
          </form>
        ) : (
          <button className="text-muted underline" onClick={() => setEditGoal(true)}>
            {goal ? `Objectif : ${num(goal)} kg (modifier)` : 'Fixer un objectif de poids'}
          </button>
        )}
      </div>
    </ChartCard>
  )
}

function ExerciseSection() {
  const [exId, setExId] = useState(TEMPLATES[0].exerciseIds[0])
  const ex = exerciseById(exId)
  const tpl = TEMPLATES.find((t) => t.exerciseIds.includes(exId))!
  const stats = useLiveQuery(() => exerciseStats(exId), [exId])
  const m = metricFor(ex.kind, ex.noLoad)

  return (
    <ChartCard title="Évolution par exercice" subtitle={`${m.label} à chaque séance`}>
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {TEMPLATES.flatMap((t) => t.exerciseIds.map((id) => (
          <button
            key={id}
            onClick={() => setExId(id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${id === exId
              ? `bg-gradient-to-r ${TEMPLATE_STYLE[t.id].grad} text-white`
              : 'bg-white/[0.07] text-gray-300'}`}
          >
            <span className="mr-1 opacity-70">{t.id}</span>{exerciseById(id).name.replace(/ \(.*\)/, '')}
          </button>
        )))}
      </div>
      {stats && <>
        {stats.record && (
          <div className={`mb-3 flex items-center gap-3 rounded-2xl ${TEMPLATE_STYLE[tpl.id].soft} p-3`}>
            <Icon name="trophy" className={`h-6 w-6 ${TEMPLATE_STYLE[tpl.id].text}`} />
            <div>
              <div className="text-xs uppercase tracking-wider text-muted">Record</div>
              <div className="font-bold">{stats.record.detail} <span className="font-normal text-muted">· {dm(stats.record.t)}</span></div>
            </div>
          </div>
        )}
        <LineChart points={stats.points} color={TEMPLATE_STYLE[tpl.id].hex} unit={m.unit} yTitle={`${m.label} (${m.unit})`} />
        <p className="mt-1 text-xs text-muted">
          Chaque point = ta meilleure série de la séance. Touche un point pour voir le détail.
          {' '}{stats.sessions} séance{stats.sessions > 1 ? 's' : ''}, version prévue de l'exercice seulement (pas les alternatives).
        </p>
      </>}
    </ChartCard>
  )
}

function VolumeSection() {
  const data = useLiveQuery(() => volumePerWorkout())
  if (!data) return null
  const last = data.slice(-12)
  return (
    <ChartCard title="Volume par séance" subtitle="Total soulevé en kg, sur tes 12 dernières séances terminées">
      <BarChart
        unit="kg" yTitle="Volume (kg)"
        bars={last.map((w) => ({
          label: dm(w.t), value: w.y, color: TEMPLATE_STYLE[w.templateId].hex,
          title: `${shortDate(w.t)} · Séance ${w.templateId}`,
        }))}
      />
      <p className="mt-1 text-xs text-muted">
        Volume = charge × reps, additionné sur toutes les séries (×2 pour les exercices faits par côté).
        Les tractions assistées et les exercices sans charge ne comptent pas. Touche une barre pour voir sa valeur.
      </p>
      <div className="mt-2 flex gap-3 text-xs text-muted">
        {TEMPLATES.map((t) => (
          <span key={t.id} className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: TEMPLATE_STYLE[t.id].hex }} />Séance {t.id}
          </span>
        ))}
      </div>
    </ChartCard>
  )
}

function RegularitySection() {
  const data = useLiveQuery(() => weeklyCounts(10))
  if (!data) return null
  const total = data.reduce((n, w) => n + w.count, 0)
  return (
    <ChartCard title="Régularité" subtitle={`Séances par semaine · ${total} sur les 10 dernières semaines`}>
      <BarChart
        unit="séance(s)" yTitle="Séances / semaine" showValues highlightLast
        bars={data.map((w) => ({ label: dm(w.week), value: w.count, color: '#22d3ee', title: `Semaine du lundi ${shortDate(w.week)}` }))}
      />
      <p className="mt-1 text-xs text-muted">Chaque barre = une semaine, du lundi au dimanche (date du lundi en dessous).</p>
      <p className="mt-1 text-xs text-muted">Objectif : 3 séances par semaine (4 si tu as des après-midis libres).</p>
    </ChartCard>
  )
}

function History() {
  const workouts = useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().limit(30).toArray())
  if (!workouts) return null
  return (
    <section>
      <Label className="mb-2 px-1">Historique</Label>
      {workouts.length === 0 && <p className="px-1 text-muted">Aucune séance pour l'instant.</p>}
      <div className="space-y-2">
        {workouts.map((w) => {
          const t = templateById(w.templateId)
          return (
            <Link
              key={w.id}
              to={w.status === 'en_cours' ? `/seance/${w.id}` : `/seance/${w.id}/fin`}
              className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-card/90 p-3"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${TEMPLATE_STYLE[t.id].grad} font-black text-white`}>{t.id}</span>
              <span className="flex-1">
                <span className="block font-semibold">{t.subtitle}</span>
                <span className="block text-sm text-muted">
                  {dateTimeFr(w.startedAt)}
                  {w.status === 'en_cours' && ' · en cours'}
                  {w.status === 'interrompue' && ' · interrompue'}
                  {w.symptoms.some((s) => s !== 'aucun') && ` · ⚠️ ${w.symptoms.join(', ')}`}
                </span>
              </span>
              <span className="text-muted">›</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default function Progress() {
  return (
    <Page title="Progrès" subtitle="Ton évolution au fil des semaines">
      <WeightSection />
      <ExerciseSection />
      <VolumeSection />
      <RegularitySection />
      <History />
    </Page>
  )
}
