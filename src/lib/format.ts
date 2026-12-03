export function mmss(totalSec: number) {
  const s = Math.max(0, Math.round(totalSec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function restLabel(sec: number) {
  if (sec <= 0) return '—'
  const m = Math.floor(sec / 60), s = sec % 60
  return m ? (s ? `${m} min ${s}` : `${m} min`) : `${s} s`
}

export const dateFr = (t: number) =>
  new Date(t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

export const dateTimeFr = (t: number) =>
  new Date(t).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const daysSince = (t: number) => Math.floor((Date.now() - t) / (24 * 3600 * 1000))
