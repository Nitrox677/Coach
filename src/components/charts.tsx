import { useId, useState } from 'react'

const W = 340
const H = 180
const PAD = { l: 38, r: 12, t: 22, b: 26 }
const AXIS = '#7d8a9c'

export const shortDate = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
export const fmtNum = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export interface ChartPoint {
  t: number
  y: number
  /** texte complet affiché quand on touche le point, ex. "14 kg × 10 reps" */
  detail?: string
}

function niceRange(values: number[], extra: number[] = []) {
  const all = [...values, ...extra]
  let min = Math.min(...all), max = Math.max(...all)
  if (min === max) { min -= 1; max += 1 }
  const pad = (max - min) * 0.15
  return { min: Math.max(0, min - pad), max: max + pad }
}

export function EmptyChart({ text }: { text: string }) {
  return (
    <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-white/10 px-4 text-center text-sm text-muted">
      {text}
    </div>
  )
}

/** Bandeau au-dessus du graphique : l'élément touché, en clair et avec son unité. */
function Detail({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-2 rounded-xl bg-white/[0.05] px-3 py-2">
      <span className="text-sm text-muted">{title}</span>
      <span className="text-right font-bold">{value}</span>
      <span className="sr-only">{hint}</span>
    </div>
  )
}

/**
 * Courbe avec zone dégradée. `unit` est affichée en titre de l'axe vertical
 * et dans le détail ; on touche un point pour voir sa valeur exacte.
 */
export function LineChart({ points, color, unit, yTitle, goal }: {
  points: ChartPoint[]; color: string; unit: string; yTitle: string; goal?: number
}) {
  const gid = useId()
  const [sel, setSel] = useState<number | null>(null)
  if (!points.length) return <EmptyChart text="Pas encore de données : ça viendra après tes premières séances." />

  const idx = sel !== null && sel < points.length ? sel : points.length - 1
  const cur = points[idx]
  const { min, max } = niceRange(points.map((p) => p.y), goal ? [goal] : [])
  const t0 = points[0].t, t1 = points[points.length - 1].t
  const x = (t: number) => (t1 === t0 ? (PAD.l + W - PAD.r) / 2 : PAD.l + ((t - t0) / (t1 - t0)) * (W - PAD.l - PAD.r))
  const y = (v: number) => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ')
  const area = `${line} L${x(t1).toFixed(1)},${H - PAD.b} L${x(t0).toFixed(1)},${H - PAD.b} Z`
  const ticks = [min, (min + max) / 2, max]

  return (
    <div>
      <Detail
        title={`${shortDate(cur.t)}${idx === points.length - 1 ? ' (dernier)' : ''}`}
        value={cur.detail ?? `${fmtNum(cur.y)} ${unit}`}
        hint="Touche un point pour voir sa valeur"
      />
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-manipulation" role="img" aria-label={`${yTitle}, dernière valeur ${fmtNum(points[points.length - 1].y)} ${unit}`}>
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <text x={4} y={11} fontSize="10" fontWeight="600" fill={AXIS}>{yTitle}</text>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.06)" />
            <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill={AXIS}>{fmtNum(v)}</text>
          </g>
        ))}
        {goal !== undefined && (
          <g>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(goal)} y2={y(goal)} stroke="#facc15" strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={W - PAD.r} y={y(goal) - 5} textAnchor="end" fontSize="10" fill="#facc15">objectif {fmtNum(goal)} {unit}</text>
          </g>
        )}
        {points.length > 1 && <path d={area} fill={`url(#${gid})`} />}
        {points.length > 1 && <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
        {points.map((p, i) => (
          <g key={p.t} onClick={() => setSel(i)} className="cursor-pointer">
            <circle cx={x(p.t)} cy={y(p.y)} r="14" fill="transparent" />
            <circle cx={x(p.t)} cy={y(p.y)} r={i === idx ? 5.5 : 3.5} fill={i === idx ? color : '#0b0f14'} stroke={color} strokeWidth="2" />
          </g>
        ))}
        <text x={PAD.l} y={H - 8} fontSize="10" fill={AXIS}>{shortDate(t0)}</text>
        {t1 !== t0 && <text x={W - PAD.r} y={H - 8} textAnchor="end" fontSize="10" fill={AXIS}>{shortDate(t1)}</text>}
      </svg>
    </div>
  )
}

export interface ChartBar {
  /** étiquette courte sous la barre (date) */
  label: string
  value: number
  color: string
  /** titre complet dans le détail, ex. "30 nov. · Séance C" */
  title: string
}

/** Barres verticales ; on touche une barre pour voir sa valeur exacte avec l'unité. */
export function BarChart({ bars, unit, yTitle, showValues = false, highlightLast }: {
  bars: ChartBar[]; unit: string; yTitle: string; showValues?: boolean; highlightLast?: boolean
}) {
  const [sel, setSel] = useState<number | null>(null)
  if (!bars.length || bars.every((b) => b.value === 0)) return <EmptyChart text="Pas encore de données : ça viendra après tes premières séances." />

  const idx = sel !== null && sel < bars.length ? sel : bars.length - 1
  const max = Math.max(...bars.map((b) => b.value)) || 1
  const slot = (W - PAD.l - PAD.r) / bars.length
  const bw = Math.min(28, slot * 0.65)
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b)
  const every = Math.ceil(bars.length / 6)

  return (
    <div>
      <Detail title={bars[idx].title} value={`${fmtNum(bars[idx].value)} ${unit}`} hint="Touche une barre pour voir sa valeur" />
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-manipulation" role="img" aria-label={`${yTitle} (${unit})`}>
        <text x={4} y={11} fontSize="10" fontWeight="600" fill={AXIS}>{yTitle}</text>
        {[0, max / 2, max].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.06)" />
            <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill={AXIS}>{fmtNum(Math.round(v))}</text>
          </g>
        ))}
        {bars.map((b, i) => {
          const cx = PAD.l + slot * i + slot / 2
          const h = Math.max(b.value ? 3 : 0, H - PAD.b - y(b.value))
          const dim = (highlightLast && i !== bars.length - 1 && sel === null) || (sel !== null && i !== idx)
          return (
            <g key={i} onClick={() => setSel(i)} className="cursor-pointer">
              <rect x={PAD.l + slot * i} y={PAD.t} width={slot} height={H - PAD.t - PAD.b} fill="transparent" />
              <rect x={cx - bw / 2} y={H - PAD.b - h} width={bw} height={h} rx="5" fill={b.color} opacity={dim ? 0.55 : 1}
                stroke={i === idx ? '#fff' : 'none'} strokeWidth="1.5" />
              {showValues && b.value > 0 && (
                <text x={cx} y={H - PAD.b - h - 4} textAnchor="middle" fontSize="10" fill="#cbd5e1">{fmtNum(b.value)}</text>
              )}
              {i % every === 0 && <text x={cx} y={H - 8} textAnchor="middle" fontSize="10" fill={AXIS}>{b.label}</text>}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
