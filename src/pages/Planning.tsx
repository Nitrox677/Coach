import { Card, Page } from '../components/ui'

export default function Planning() {
  return (
    <Page title="Planning">
      <Card>
        <p>La synchronisation avec Google Agenda (sport + révisions) arrive à l'étape 5.</p>
        <p className="mt-2 text-sm text-muted">
          D'ici là, la rotation A → B → C est gérée depuis l'onglet Séance. Laisse au moins 48 h entre A et C (les deux travaillent les jambes).
        </p>
      </Card>
    </Page>
  )
}
