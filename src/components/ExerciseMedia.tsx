import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Variant } from '../data/types'
import { getVideos, imageUrls, setVideo, youtubeId, youtubeSearchUrl } from '../lib/media'

/**
 * Montre comment faire l'exercice : les deux positions (départ / arrivée)
 * qui alternent comme une petite animation, puis une vidéo YouTube.
 */
export default function ExerciseMedia({ variant }: { variant: Variant }) {
  const urls = imageUrls(variant)
  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [failed, setFailed] = useState(false)
  const [editing, setEditing] = useState(false)
  const [link, setLink] = useState('')
  const [linkError, setLinkError] = useState(false)
  const videos = useLiveQuery(getVideos, [], {} as Record<string, string>)
  const videoId = videos[variant.name]

  useEffect(() => { setFrame(0); setFailed(false); setPlaying(true) }, [variant.name])
  useEffect(() => {
    if (!playing || urls.length < 2) return
    const t = setInterval(() => setFrame((f) => (f + 1) % urls.length), 1200)
    return () => clearInterval(t)
  }, [playing, urls.length])

  function saveLink() {
    const id = youtubeId(link)
    if (!id) { setLinkError(true); return }
    void setVideo(variant.name, id)
    setEditing(false); setLink(''); setLinkError(false)
  }

  return (
    <div className="space-y-3">
      {urls.length > 0 && !failed && (
        <figure>
          <button
            type="button"
            className="relative block w-full overflow-hidden rounded-2xl bg-white"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Mettre l\'animation en pause' : 'Relancer l\'animation'}
          >
            {/* les deux images sont chargées ensemble pour une animation fluide */}
            {urls.map((u, i) => (
              <img
                key={u}
                src={u}
                alt={`${variant.name} : ${i === 0 ? 'position de départ' : 'position d\'arrivée'}`}
                loading="lazy"
                onError={() => setFailed(true)}
                className={`w-full object-contain transition-opacity duration-300 ${i === 0 ? '' : 'absolute inset-0 h-full'} ${i === frame ? 'opacity-100' : 'opacity-0'}`}
              />
            ))}
            {urls.length > 1 && (
              <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white">
                {frame === 0 ? '1 · Départ' : '2 · Arrivée'}{!playing && ' · pause'}
              </span>
            )}
          </button>
          <figcaption className="mt-1 text-xs text-muted">
            {variant.imgNote && <span className="block text-amber-200">{variant.imgNote}</span>}
            {urls.length > 1 ? 'Les deux positions alternent : touche l\'image pour mettre en pause. ' : ''}
            Image : free-exercise-db (domaine public).
          </figcaption>
        </figure>
      )}
      {failed && <p className="rounded-xl bg-white/[0.05] p-3 text-sm text-muted">Image indisponible (pas de réseau ?). Elle s'affichera dès que tu seras connecté une fois.</p>}

      {videoId ? (
        <div className="space-y-1">
          <div className="aspect-video overflow-hidden rounded-2xl bg-black">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`}
              title={`Vidéo : ${variant.name}`}
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              loading="lazy"
            />
          </div>
          <div className="flex justify-between text-xs text-muted">
            <span>Ta vidéo (nécessite Internet)</span>
            <button className="underline" onClick={() => setVideo(variant.name, null)}>Changer de vidéo</button>
          </div>
        </div>
      ) : (
        <div className="space-y-2 rounded-2xl bg-white/[0.04] p-3">
          <div className="text-sm font-semibold">Vidéo de démonstration</div>
          <a
            href={youtubeSearchUrl(variant.name)}
            target="_blank" rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 font-semibold text-white"
          >▶ Voir des vidéos sur YouTube</a>
          {!editing ? (
            <button className="w-full text-sm text-muted underline" onClick={() => setEditing(true)}>
              Une vidéo t'a plu ? Garde-la ici
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted">Sur YouTube : Partager → Copier le lien, puis colle-le ici.</p>
              <div className="flex gap-2">
                <input
                  value={link}
                  onChange={(e) => { setLink(e.target.value); setLinkError(false) }}
                  placeholder="https://youtu.be/…"
                  className="min-w-0 flex-1 rounded-xl bg-card2 px-3 py-2 text-sm"
                />
                <button className="rounded-xl bg-accent px-3 py-2 text-sm font-bold text-bg" onClick={saveLink}>OK</button>
              </div>
              {linkError && <p className="text-xs text-rose-300">Ce n'est pas un lien YouTube valide.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
