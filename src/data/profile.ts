import { getSetting, setSetting } from '../db'

/**
 * Profil utilisé dans l'app et dans les messages pour Claude.
 * IMPORTANT : aucune donnée personnelle ici (le code est public sur GitHub).
 * Le vrai profil est saisi dans Plus → Mon profil et reste sur le téléphone
 * (réglage "profile" dans IndexedDB).
 */
export interface Profile {
  prenom: string
  age: number
  tailleCm: number
  poidsDepartKg: number
  situation: string
  salle: string
  trajet: string
  experience: string
  objectifs: string[]
  sante: string[]
  feuVertCardiologue: boolean
  disponibilites: string
}

export const DEFAULT_PROFILE: Profile = {
  prenom: '',
  age: 0,
  tailleCm: 0,
  poidsDepartKg: 0,
  situation: '',
  salle: '',
  trajet: '',
  experience: '',
  objectifs: [],
  sante: [],
  feuVertCardiologue: false,
  disponibilites: '',
}

export function profileIsEmpty(p: Profile) {
  return !p.prenom && !p.age && !p.tailleCm && p.sante.length === 0 && p.objectifs.length === 0
}

export async function getProfile(): Promise<Profile> {
  const saved = await getSetting<Partial<Profile>>('profile', {})
  const cardio = await getSetting<boolean>('cardioClearance', false)
  return { ...DEFAULT_PROFILE, ...saved, feuVertCardiologue: cardio || !!saved.feuVertCardiologue }
}

export async function saveProfile(p: Profile) {
  await setSetting('profile', p)
  await setSetting('cardioClearance', p.feuVertCardiologue)
}
