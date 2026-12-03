import { useState } from 'react'
import { Card, Page } from '../components/ui'
import ExerciseMedia from '../components/ExerciseMedia'
import { TEMPLATES, WARMUP, COOLDOWN, exerciseById } from '../data/program'
import type { Exercise } from '../data/types'
import { restLabel } from '../lib/format'
import { imageUrls } from '../lib/media'
import { TEMPLATE_STYLE } from '../lib/theme'

function ExerciseRow({ ex }: { ex: Exercise }) {
  const [open, setOpen] = useState(false)
  const [variantName, setVariantName] = useState(ex.name)
  const variant = ex.alternatives.find((a) => a.name === variantName) ?? ex
  const thumb = imageUrls(ex)[0]
  const cues = variant.cues ?? (variant.name === ex.name ? ex.cues : [])

  return (
    <div className="rounded-3xl border border-white/[0.06] bg-card/90 p-3">
      <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen((v) => !v)}>
        {thumb && <img src={thumb} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-2xl bg-white object-cover" />}
        <span className="flex-1">
          <span className="block font-semibold leading-snug">{ex.name}</span>
          <span className="block text-sm text-muted">{ex.sets} × {ex.target} · repos {restLabel(ex.restSec)}</span>
        </span>
        <span className="text-muted">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="mt-3 space-y-3">
          {ex.alternatives.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {[ex, ...ex.alternatives].map((v) => (
                <button
                  key={v.name}
                  onClick={() => setVariantName(v.name)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${v.name === variantName ? 'bg-white/20 text-white' : 'bg-white/[0.06] text-muted'}`}
                >{v.name === ex.name ? 'Prévu' : `Alternative : ${v.name}`}</button>
              ))}
            </div>
          )}
          <ExerciseMedia variant={variant} />
          {cues.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm text-gray-300">{cues.map((c) => <li key={c}>{c}</li>)}</ul>}
          {variant.name === ex.name && ex.startLoad && <p className="text-sm text-muted">Charge de départ indicative : {ex.startLoad}</p>}
        </div>
      )}
    </div>
  )
}

export default function Program() {
  return (
    <Page title="Mon programme" subtitle="Touche un exercice pour voir comment le faire" back="/plus">
      <Card className="text-sm">
        <p><b>Semaines 1-2 (reprise)</b> : RIR 3, technique avant tout.</p>
        <p><b>À partir de la semaine 3</b> : RIR 2, l'objectif de reps monte séance après séance.</p>
        <p className="mt-2 text-muted">Échauffement : {WARMUP.join(', ')}.</p>
        <p className="text-muted">Retour au calme : {COOLDOWN[0]}.</p>
      </Card>
      {TEMPLATES.map((t) => (
        <section key={t.id} className="space-y-2">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <span className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${TEMPLATE_STYLE[t.id].grad} text-base font-black text-white`}>{t.id}</span>
            {t.subtitle}
          </h2>
          {t.exerciseIds.map((id) => <ExerciseRow key={id} ex={exerciseById(id)} />)}
        </section>
      ))}
    </Page>
  )
}
