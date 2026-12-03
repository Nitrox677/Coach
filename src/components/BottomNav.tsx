import { NavLink } from 'react-router-dom'
import { Icon, type ICONS } from './ui'

const TABS: { to: string; label: string; icon: keyof typeof ICONS }[] = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/seance', label: 'Séance', icon: 'dumbbell' },
  { to: '/progres', label: 'Progrès', icon: 'chart' },
  { to: '/planning', label: 'Planning', icon: 'calendar' },
  { to: '/plus', label: 'Plus', icon: 'more' },
]

export default function BottomNav() {
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-white/[0.06] bg-bg/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg px-2">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.to === '/'}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 pt-2 text-[11px] font-medium ${isActive ? 'text-accent' : 'text-muted'}`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`rounded-full px-4 py-1 transition ${isActive ? 'bg-accent/15' : ''}`}>
                  <Icon name={t.icon} className="h-6 w-6" />
                </span>
                {t.label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
