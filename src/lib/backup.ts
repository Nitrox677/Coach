import { db, setSetting } from '../db'

const FORMAT = 'coach-backup'
const VERSION = 1

interface BackupFile {
  format: typeof FORMAT
  version: number
  exportedAt: string
  data: Record<string, unknown[]>
}

async function buildBackup(): Promise<BackupFile> {
  const data: Record<string, unknown[]> = {}
  for (const table of db.tables) data[table.name] = await table.toArray()
  return { format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), data }
}

function fileName() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `coach-sauvegarde-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`
}

/**
 * Exporte toute la base. mode "share" ouvre le menu de partage Android
 * (Drive, mail…), sinon téléchargement classique.
 */
export async function exportBackup(mode: 'share' | 'download'): Promise<'partage' | 'telecharge' | 'annule'> {
  const backup = await buildBackup()
  const json = JSON.stringify(backup, null, 1)
  const file = new File([json], fileName(), { type: 'application/json' })

  if (mode === 'share' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Sauvegarde Coach' })
      await setSetting('lastBackupAt', Date.now())
      return 'partage'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'annule'
      // partage impossible → on retombe sur le téléchargement
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
  await setSetting('lastBackupAt', Date.now())
  return 'telecharge'
}

export interface BackupSummary {
  exportedAt: string
  counts: Record<string, number>
  raw: BackupFile
}

export async function readBackupFile(file: File): Promise<BackupSummary> {
  let parsed: BackupFile
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new Error('Ce fichier n\'est pas un JSON valide.')
  }
  if (parsed?.format !== FORMAT || typeof parsed.data !== 'object') {
    throw new Error('Ce fichier n\'est pas une sauvegarde Coach.')
  }
  if (parsed.version > VERSION) {
    throw new Error('Sauvegarde créée par une version plus récente de l\'app : mets l\'app à jour d\'abord.')
  }
  const counts: Record<string, number> = {}
  for (const [k, v] of Object.entries(parsed.data)) counts[k] = Array.isArray(v) ? v.length : 0
  return { exportedAt: parsed.exportedAt, counts, raw: parsed }
}

/** Remplace TOUTES les données actuelles par celles de la sauvegarde. */
export async function restoreBackup(backup: BackupFile) {
  const known = db.tables.map((t) => t.name)
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
    for (const [name, rows] of Object.entries(backup.data)) {
      if (known.includes(name) && Array.isArray(rows)) await db.table(name).bulkPut(rows)
    }
  })
}
