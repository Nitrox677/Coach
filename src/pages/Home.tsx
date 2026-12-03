import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { Card, Icon, Label } from '../components/ui'
import WeighIn from '../components/WeighIn'
import { db, getSetting, weighInDue } from '../db'
import { TEMPLATES } from '../data/program'
import { getProfile, profileIsEmpty } from '../data/profile'
import { dateFr, daysSince } from '../lib/format'
import { TEMPLATE_STYLE } from '../lib/theme'
import { nextTemplateId, phaseFor, programWeek } from '../lib/workout'

function ago(t: number) {
  const d = daysSince(t)
  return d === 0 ? 'aujourd\'hui' : d === 1 ? 'hier' : `il y a ${d} j`
}

export default function Home() {
  const data = useLiveQuery(async () => {
    const [nextId, week, lastBackupAt, cardioOk, inProgress, done, due, lastWeight, profile] = await Promise.all([
      nextTemplateId(),
      programWeek(),
      getSetting<number | null>('lastBackupAt', null),
      getSetting<boolean>('cardioClearance', false),
      db.workouts.where('status').equals('en_cours').first(),
      db.workouts.where('status').anyOf('terminee', 'interrompue').reverse().sortBy('startedAt'),
      weighInDue(),
      db.bodyweights.orderBy('date').last(),
      getProfile(),
    ])
    return { nextId, week, lastBackupAt, cardioOk, inProgress, done, due, lastWeight, profile }
  })
  if (!data) return null

  const phase = phaseFor(data.week)
  const needBackup = data.done.length > 0 && (!data.lastBackupAt || daysSince(data.lastBackupAt) >= 7)
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000
  const thisWeek = data.done.filter((w) => w.startedAt > weekAgo).length

  return (
    <div className="space-y-5 px-4 pt-6">
      <header>
        <p className="text-sm capitalize text-muted">{dateFr(Date.now())}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">
          Salut{data.profile.prenom && <> <span className="text-gradient">{data.profile.prenom}</span></>} 👋
        </h1>
      </header>

      {profileIsEmpty(data.profile) && (
        <Link to="/profil" className="flex items-center gap-4 rounded-3xl border border-accent/40 bg-accent/10 p-4">
          <span className="rounded-2xl bg-accent/20 p-2.5 text-accent"><Icon name="user" /></span>
          <span className="flex-1">
            <span className="block font-bold">Complète ton profil</span>
            <span className="block text-sm text-muted">Âge, taille, santé, objectifs : 1 minute, pour que Claude te conseille bien.</span>
          </span>
          <span className="text-muted">›</span>
        </Link>
      )}

      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: 'flame' as const, value: thisWeek, label: '7 derniers jours' },
          { icon: 'trophy' as const, value: data.done.length, label: 'séances au total' },
          { icon: 'scale' as const, value: data.lastWeight ? `${data.lastWeight.kg.toString().replace('.', ',')}` : '—', label: 'kg (dernière pesée)' },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-white/[0.06] bg-card/90 p-3">
            <Icon name={s.icon} className="h-5 w-5 text-accent" />
            <div className="mt-1 text-2xl font-extrabold">{s.value}</div>
            <div className="text-[11px] leading-tight text-muted">{s.label}</div>
          </div>
        ))}
      </div>

      {data.inProgress && (
        <Link
          to={`/seance/${data.inProgress.id}`}
          className={`block rounded-3xl bg-gradient-to-r ${TEMPLATE_STYLE[data.inProgress.templateId].grad} p-4 font-bold text-white shadow-lg`}
        >
          Séance {data.inProgress.templateId} en cours → reprendre
        </Link>
      )}

      {needBackup && (
        <Link to="/sauvegarde" className="flex items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          <Icon name="save" className="h-5 w-5 shrink-0" />
          {data.lastBackupAt ? `Dernière sauvegarde ${ago(data.lastBackupAt)}.` : 'Aucune sauvegarde pour l\'instant.'} Pense à en faire une.
        </Link>
      )}

      {data.due && (
        <Card>
          <div className="mb-2 flex items-center gap-2">
            <Icon name="scale" className="h-5 w-5 text-accent" />
            <h2 className="text-lg font-bold">Pesée de la semaine</h2>
          </div>
          <WeighIn />
        </Card>
      )}

      <section>
        <Label className="mb-2 px-1">Choisis ta séance du jour</Label>
        <div className="space-y-3">
          {TEMPLATES.map((t) => {
            const st = TEMPLATE_STYLE[t.id]
            const last = data.done.find((w) => w.templateId === t.id)
            const suggested = t.id === data.nextId
            const body = (
              <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${st.grad} p-4 text-white shadow-lg ${suggested ? 'ring-2 ring-white/70' : 'opacity-90'}`}>
                <div className="absolute -right-3 -top-6 text-[7rem] font-black leading-none text-white/10">{t.id}</div>
                <div className="relative">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-extrabold">{t.name}</span>
                    {suggested && <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-bold">Conseillée</span>}
                  </div>
                  <div className="font-medium text-white/90">{t.subtitle}</div>
                  <div className="mt-2 text-sm text-white/80">
                    {t.exerciseIds.length} exercices · ~1h15{last ? ` · dernière ${ago(last.startedAt)}` : ' · jamais faite'}
                  </div>
                </div>
              </div>
            )
            return data.inProgress
              ? <div key={t.id} className="pointer-events-none opacity-40">{body}</div>
              : <Link key={t.id} to={`/seance?t=${t.id}`} className="block active:scale-[0.99]">{body}</Link>
          })}
        </div>
        <p className="mt-2 px-1 text-xs text-muted">Laisse au moins 48 h entre A et C : les deux font travailler les jambes.</p>
      </section>

      <Link
        to="/claude"
        className="flex items-center gap-4 rounded-3xl border border-violet-400/30 bg-gradient-to-r from-violet-500/20 to-fuchsia-500/10 p-4"
      >
        <span className="rounded-2xl bg-violet-500/25 p-2.5 text-violet-200"><Icon name="sparkle" /></span>
        <span className="flex-1">
          <span className="block font-bold">Envoyer mes données à Claude</span>
          <span className="block text-sm text-muted">Séances, poids, santé : tout pour une analyse complète</span>
        </span>
        <span className="text-muted">›</span>
      </Link>

      <Card>
        <Label>Semaine {data.week} · phase {phase.name}</Label>
        <p className="mt-1">{phase.text}</p>
      </Card>

      {!data.cardioOk && (
        <p className="flex gap-2 px-1 pb-2 text-sm text-muted">
          <Icon name="heart" className="h-5 w-5 shrink-0 text-rose-400" />
          Pense à prendre RDV chez le cardiologue. En attendant, l'app garde l'intensité modérée (pas d'échec, cardio en zone 2).
        </p>
      )}
    </div>
  )
}
