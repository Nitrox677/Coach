import { useRef, useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, Card, Page } from '../components/ui'
import { getSetting } from '../db'
import { exportBackup, readBackupFile, restoreBackup, type BackupSummary } from '../lib/backup'
import { dateTimeFr } from '../lib/format'

const TABLE_LABELS: Record<string, string> = { workouts: 'séances', sets: 'séries', settings: 'réglages' }

export default function Backup() {
  const info = useLiveQuery(async () => ({
    last: await getSetting<number | null>('lastBackupAt', null),
    persisted: await getSetting<boolean>('persisted', false),
  }))
  const [msg, setMsg] = useState<string | null>(null)
  const [pending, setPending] = useState<BackupSummary | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  async function doExport(mode: 'share' | 'download') {
    const r = await exportBackup(mode)
    setMsg(r === 'annule' ? null : r === 'partage' ? 'Sauvegarde partagée ✓' : 'Sauvegarde téléchargée ✓ (dossier Téléchargements)')
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setPending(await readBackupFile(file))
      setMsg(null)
    } catch (err) {
      setMsg(`❌ ${(err as Error).message}`)
    }
  }

  async function confirmRestore() {
    if (!pending) return
    await restoreBackup(pending.raw)
    setPending(null)
    setMsg('Données restaurées ✓')
  }

  if (!info) return null
  return (
    <Page title="Sauvegarde" back="/plus">
      <Card className="text-sm">
        <p>Tes données sont <b>uniquement sur ce téléphone</b>. Si tu changes de téléphone ou effaces Chrome, elles disparaissent : fais une sauvegarde chaque semaine et range-la dans ton Google Drive.</p>
        <p className="mt-2 text-muted">Dernière sauvegarde : {info.last ? dateTimeFr(info.last) : 'jamais'}</p>
        <p className="text-muted">Stockage protégé par Android : {info.persisted ? 'oui ✓' : 'non (installe l\'app sur l\'écran d\'accueil pour l\'obtenir)'}</p>
      </Card>

      <div className="space-y-2">
        <Button className="w-full" onClick={() => doExport('share')}>Sauvegarder vers Drive / partager</Button>
        <Button variant="secondary" className="w-full" onClick={() => doExport('download')}>Télécharger le fichier</Button>
      </div>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">Restaurer une sauvegarde</h2>
        <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
        <Button variant="secondary" className="w-full" onClick={() => fileInput.current?.click()}>Choisir un fichier .json</Button>
        {pending && (
          <div className="space-y-2 rounded-xl border border-amber-500/50 bg-amber-500/10 p-3">
            <p>Sauvegarde du {dateTimeFr(new Date(pending.exportedAt).getTime())} :{' '}
              {Object.entries(pending.counts).map(([k, n]) => `${n} ${TABLE_LABELS[k] ?? k}`).join(', ')}.</p>
            <p className="font-semibold text-amber-200">Cela remplace toutes les données actuelles de l'app.</p>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setPending(null)}>Annuler</Button>
              <Button variant="danger" className="flex-1" onClick={confirmRestore}>Remplacer</Button>
            </div>
          </div>
        )}
      </Card>

      {msg && <p className="text-center">{msg}</p>}
    </Page>
  )
}
