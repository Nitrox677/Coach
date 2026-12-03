import type { TemplateId } from '../data/types'

/** Une couleur par séance, utilisée partout (cartes, graphiques, historique). */
export const TEMPLATE_STYLE: Record<TemplateId, { grad: string; text: string; ring: string; soft: string; hex: string }> = {
  A: { grad: 'from-emerald-500 to-teal-600', text: 'text-emerald-300', ring: 'ring-emerald-400', soft: 'bg-emerald-500/15', hex: '#34d399' },
  B: { grad: 'from-sky-500 to-indigo-600', text: 'text-sky-300', ring: 'ring-sky-400', soft: 'bg-sky-500/15', hex: '#38bdf8' },
  C: { grad: 'from-orange-500 to-rose-600', text: 'text-orange-300', ring: 'ring-orange-400', soft: 'bg-orange-500/15', hex: '#fb923c' },
}
