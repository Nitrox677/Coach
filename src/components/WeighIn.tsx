import { useEffect, useState } from 'react'
import { db } from '../db'
import { Button } from './ui'

/** Saisie rapide du poids (balance de la salle), avec pas de 1 kg et 0,1 kg. */
export default function WeighIn({ onSaved, compact = false }: { onSaved?: () => void; compact?: boolean }) {
  const [kg, setKg] = useState<number | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    db.bodyweights.orderBy('date').last().then((last) => setKg(last?.kg ?? 53))
  }, [])

  if (kg === null) return null
  if (saved) return <p className="text-center font-semibold text-accent">Poids enregistré ✓</p>

  const add = (d: number) => setKg((v) => Math.max(30, Math.round(((v ?? 0) + d) * 10) / 10))
  const btn = 'h-12 flex-1 rounded-xl bg-white/5 font-semibold active:bg-white/10'

  return (
    <div className="space-y-3">
      {!compact && <p className="text-sm text-muted">Pèse-toi sur la balance de la salle, idéalement toujours dans les mêmes conditions.</p>}
      <div className="text-center text-5xl font-extrabold tabular-nums">
        {kg.toFixed(1)}<span className="ml-1 text-xl font-normal text-muted">kg</span>
      </div>
      <div className="flex gap-2">
        <button className={btn} onClick={() => add(-1)}>−1</button>
        <button className={btn} onClick={() => add(-0.1)}>−0,1</button>
        <button className={btn} onClick={() => add(0.1)}>+0,1</button>
        <button className={btn} onClick={() => add(1)}>+1</button>
      </div>
      <Button
        className="w-full"
        onClick={async () => {
          await db.bodyweights.add({ date: Date.now(), kg })
          setSaved(true)
          onSaved?.()
        }}
      >Enregistrer mon poids</Button>
    </div>
  )
}
