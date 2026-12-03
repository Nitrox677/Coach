import { EXERCISES } from '../data/program'
import type { Variant } from '../data/types'
import { getSetting, setSetting } from '../db'

/** Images de free-exercise-db (Unlicense = domaine public). */
export const IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'

export function imageUrls(v: Variant): string[] {
  if (!v.img) return []
  const frames = v.imgStatic ? [0] : [0, 1]
  return frames.map((i) => `${IMG_BASE}${v.img}/${i}.jpg`)
}

/** Toutes les images du programme (exercices + alternatives). */
export function allImageUrls(): string[] {
  const urls = new Set<string>()
  for (const ex of EXERCISES) for (const v of [ex, ...ex.alternatives]) imageUrls(v).forEach((u) => urls.add(u))
  return [...urls]
}

/**
 * Télécharge une fois toutes les images quand on est en ligne : le service worker
 * les garde en cache, elles s'affichent ensuite à la salle même sans réseau.
 */
export async function prefetchImages() {
  if (!navigator.onLine || !('serviceWorker' in navigator)) return
  if (await getSetting<boolean>('imagesCached', false)) return
  await navigator.serviceWorker.ready
  const results = await Promise.allSettled(allImageUrls().map((u) => fetch(u, { mode: 'no-cors' })))
  if (results.every((r) => r.status === 'fulfilled')) await setSetting('imagesCached', true)
}

/** Extrait l'identifiant d'une vidéo YouTube depuis un lien (watch, youtu.be, shorts). */
export function youtubeId(url: string): string | null {
  const m = url.trim().match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/)
  return m ? m[1] : null
}

export const youtubeSearchUrl = (name: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exécution technique musculation`)}`

/** Vidéos choisies par l'utilisateur : nom de l'exercice → identifiant YouTube. */
export const getVideos = () => getSetting<Record<string, string>>('videos', {})

export async function setVideo(name: string, id: string | null) {
  const videos = await getVideos()
  if (id) videos[name] = id
  else delete videos[name]
  await setSetting('videos', videos)
}
