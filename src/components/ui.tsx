import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function Page({ title, subtitle, back, children }: { title: string; subtitle?: string; back?: string; children: ReactNode }) {
  return (
    <div className="px-4 pt-5">
      <header className="mb-5 flex items-center gap-3">
        {back && (
          <Link to={back} className="-ml-1 rounded-full bg-white/5 p-2 text-gray-300" aria-label="Retour">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M15 18l-6-6 6-6" /></svg>
          </Link>
        )}
        <div>
          <h1 className="text-[1.7rem] font-extrabold leading-tight tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
      </header>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-white/[0.06] bg-card/90 p-4 shadow-lg shadow-black/20 ${className}`}>
      {children}
    </section>
  )
}

/** Petit titre de section en majuscules. */
export function Label({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`text-xs font-semibold uppercase tracking-wider text-muted ${className}`}>{children}</div>
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }

export function Button({ variant = 'primary', className = '', ...rest }: BtnProps) {
  const styles = {
    primary: 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-bold shadow-lg shadow-emerald-500/20',
    secondary: 'bg-white/[0.07] text-gray-100 font-semibold',
    danger: 'bg-rose-600 text-white font-semibold',
    ghost: 'bg-transparent text-muted',
  }[variant]
  return (
    <button
      className={`min-h-12 rounded-2xl px-4 py-3 text-base transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none ${styles} ${className}`}
      {...rest}
    />
  )
}

/** Gros sélecteur numérique − valeur + utilisable d'une main. */
export function Stepper({
  label, value, onChange, step = 1, min = 0, unit, decimals = 0,
}: {
  label: string; value: number; onChange: (v: number) => void
  step?: number; min?: number; unit?: string; decimals?: number
}) {
  const round = (v: number) => Math.round(v * 100) / 100
  return (
    <div className="flex-1">
      <Label className="mb-1.5 text-center">{label}</Label>
      <div className="flex items-stretch overflow-hidden rounded-2xl border border-white/[0.06] bg-card2">
        <button
          type="button"
          aria-label={`${label} moins`}
          className="w-14 text-3xl font-bold text-gray-300 active:bg-white/10"
          onClick={() => onChange(Math.max(min, round(value - step)))}
        >−</button>
        <div className="flex flex-1 items-center justify-center py-3 text-3xl font-extrabold tabular-nums">
          {value.toFixed(decimals).replace('.', ',')}
          {unit && <span className="ml-1 text-sm font-normal text-muted">{unit}</span>}
        </div>
        <button
          type="button"
          aria-label={`${label} plus`}
          className="w-14 text-3xl font-bold text-gray-300 active:bg-white/10"
          onClick={() => onChange(round(value + step))}
        >+</button>
      </div>
    </div>
  )
}

/** Icônes au trait (24×24). */
export const ICONS = {
  home: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  dumbbell: 'M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  scale: 'M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM9 9a4 4 0 016 0l-3 3',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3',
  flame: 'M12 3c1 3 4 5 4 9a4 4 0 01-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z',
  save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  check: 'M5 12l5 5 9-10',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
}

export function Icon({ name, className = 'h-6 w-6' }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}
