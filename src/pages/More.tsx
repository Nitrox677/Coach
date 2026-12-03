import { Link } from 'react-router-dom'
import { Card, Icon, Label, Page, type ICONS } from '../components/ui'

const LINKS: { to: string; title: string; text: string; icon: keyof typeof ICONS }[] = [
  { to: '/claude', title: 'Envoyer à Claude', text: 'Toutes mes données pour une analyse', icon: 'sparkle' },
  { to: '/profil', title: 'Mon profil', text: 'Âge, taille, santé, objectifs (reste sur le téléphone)', icon: 'user' },
  { to: '/programme', title: 'Mon programme', text: 'Séances A, B, C, consignes, alternatives', icon: 'list' },
  { to: '/securite', title: 'Sécurité', text: 'Prévenir et gérer un malaise, numéros d\'urgence', icon: 'heart' },
  { to: '/sauvegarde', title: 'Sauvegarde', text: 'Exporter / importer toutes mes données', icon: 'save' },
]

const SOON = ['Importer la réponse de Claude', 'Alimentation', 'Équipement de ma salle']

export default function More() {
  return (
    <Page title="Plus">
      {LINKS.map((l) => (
        <Link key={l.to} to={l.to} className="flex items-center gap-4 rounded-3xl border border-white/[0.06] bg-card/90 p-4">
          <span className="rounded-2xl bg-accent/15 p-2.5 text-accent"><Icon name={l.icon} /></span>
          <span className="flex-1">
            <span className="block font-bold">{l.title}</span>
            <span className="block text-sm text-muted">{l.text}</span>
          </span>
          <span className="text-muted">›</span>
        </Link>
      ))}
      <Card>
        <Label className="mb-2">Bientôt</Label>
        <ul className="space-y-1 text-muted">{SOON.map((s) => <li key={s}>· {s}</li>)}</ul>
      </Card>
      <p className="px-1 text-xs text-muted">Coach v0.2 · pas un dispositif médical.</p>
    </Page>
  )
}
