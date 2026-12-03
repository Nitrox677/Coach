import { useEffect, useState } from 'react'
import { Button, Card, Icon, Label, Page } from '../components/ui'
import { setSetting } from '../db'
import { REQUESTS, buildClaudeMessage, sendToClaude, type ClaudeRequest } from '../lib/claudeExport'

const PERIODS = [2, 4, 8, 12]

const RESULT_TEXT = {
  partage: '✓ Envoyé. Si tu as choisi l\'app Claude, le message est prêt : appuie sur Envoyer dans Claude.',
  copie: '✓ Message copié. Ouvre l\'app Claude et colle-le (appui long → Coller).',
  annule: 'Envoi annulé.',
  echec: '❌ Impossible de copier ou partager sur cet appareil. Utilise « Voir le message » et copie-le à la main.',
}

export default function Claude() {
  const [request, setRequest] = useState<ClaudeRequest>('analyse')
  const [question, setQuestion] = useState('')
  const [weeks, setWeeks] = useState(4)
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  // Le message est recalculé à chaque changement d'option
  useEffect(() => {
    let alive = true
    buildClaudeMessage(request, question, weeks).then((m) => alive && setMessage(m))
    return () => { alive = false }
  }, [request, question, weeks])

  async function send() {
    const r = await sendToClaude(message)
    if (r === 'partage' || r === 'copie') await setSetting('lastClaudeExportAt', Date.now())
    setResult(RESULT_TEXT[r])
  }

  const needsQuestion = request === 'libre' && !question.trim()

  return (
    <Page title="Envoyer à Claude" subtitle="Toutes tes données, prêtes à être analysées" back="/">
      <Card className="space-y-2 text-sm text-gray-300">
        <p>Le message contient :</p>
        <ul className="list-disc space-y-0.5 pl-5">
          <li>ton profil, tes objectifs et tes contraintes de santé ;</li>
          <li>ton programme et ses règles de progression ;</li>
          <li>chaque séance : séries, charges, reps, ressenti, repos réellement pris ;</li>
          <li>la checklist d'avant séance et tes symptômes ;</li>
          <li>tes pesées, tes records et ta régularité.</li>
        </ul>
        <p className="text-muted">Rien n'est envoyé automatiquement : c'est toi qui choisis l'app Claude dans le menu de partage.</p>
      </Card>

      <Card className="space-y-4">
        <div>
          <Label className="mb-2">Ta demande</Label>
          <div className="flex flex-wrap gap-2">
            {REQUESTS.map((r) => (
              <button
                key={r.id}
                onClick={() => setRequest(r.id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${request === r.id ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950' : 'bg-white/[0.07]'}`}
              >{r.label}</button>
            ))}
          </div>
        </div>
        <textarea
          className="w-full rounded-2xl bg-card2 p-3 text-sm"
          rows={3}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={request === 'libre' ? 'Écris ta question pour Claude…' : 'Précision facultative (ex. « j\'ai eu mal à l\'épaule mardi »)'}
        />
        <div>
          <Label className="mb-2">Période des séances détaillées</Label>
          <div className="grid grid-cols-4 gap-2">
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setWeeks(p)}
                className={`rounded-2xl py-2.5 text-sm font-semibold ${weeks === p ? 'bg-white/20 text-white ring-1 ring-white/40' : 'bg-white/[0.07] text-gray-300'}`}
              >{p} sem.</button>
            ))}
          </div>
        </div>
      </Card>

      <Button className="flex w-full items-center justify-center gap-2 py-4 text-lg" disabled={!message || needsQuestion} onClick={send}>
        <Icon name="send" className="h-5 w-5" /> Envoyer à Claude
      </Button>
      {needsQuestion && <p className="text-center text-sm text-muted">Écris ta question pour pouvoir envoyer.</p>}
      {result && <p className="text-center text-sm">{result}</p>}

      <Card>
        <button className="flex w-full items-center justify-between" onClick={() => setPreview((v) => !v)}>
          <span className="font-semibold">Voir le message</span>
          <span className="text-sm text-muted">{message.length.toLocaleString('fr-FR')} caractères {preview ? '▲' : '▼'}</span>
        </button>
        {preview && (
          <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-black/30 p-3 text-xs text-gray-300">{message}</pre>
        )}
      </Card>
      <p className="px-1 pb-4 text-xs text-muted">
        Bientôt : coller la réponse de Claude ici pour appliquer ses ajustements en un clic.
      </p>
    </Page>
  )
}
