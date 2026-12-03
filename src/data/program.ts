import type { Exercise, Template } from './types'

const BREATH = 'Souffler pendant l\'effort, jamais d\'apnée.'
const GETUP = 'Se relever lentement (s\'asseoir quelques secondes avant de se lever).'

export const EXERCISES: Exercise[] = [
  // ---------- Séance A ----------
  {
    id: 'goblet-squat', name: 'Goblet squat', img: 'Goblet_Squat', kind: 'weight', loadStep: 2,
    sets: 3, target: '8-10', repsMin: 8, repsMax: 10, restSec: 120,
    startLoad: 'haltère de 10-14 kg', initialLoad: 10,
    cues: ['Haltère contre la poitrine, pieds largeur d\'épaules.', 'Descendre cuisses parallèles au sol, dos droit.', 'Genoux dans l\'axe des pieds.', BREATH],
    alternatives: [
      { name: 'Presse à cuisses', img: 'Leg_Press', kind: 'weight', loadStep: 5, cues: ['Pieds au milieu du plateau, genoux à 90°.', 'Ne pas verrouiller les genoux.', 'Souffler en poussant.'] },
      { name: 'Squat à la Smith', img: 'Smith_Machine_Squat', kind: 'weight', loadStep: 2.5 },
    ],
  },
  {
    id: 'rdl-halteres', name: 'Soulevé de terre roumain (haltères)', img: 'Stiff-Legged_Dumbbell_Deadlift', imgNote: 'Sur l\'image, jambes presque tendues : toi, garde les genoux légèrement fléchis.', kind: 'weight', loadStep: 1,
    sets: 3, target: '8-10', repsMin: 8, repsMax: 10, restSec: 120,
    startLoad: '2 × 10-12 kg', initialLoad: 10,
    cues: ['Genoux légèrement fléchis, fesses en arrière.', 'Haltères le long des cuisses jusqu\'à mi-tibia.', 'Dos plat du début à la fin.', BREATH],
    alternatives: [],
  },
  {
    id: 'tirage-poitrine', name: 'Tirage poitrine (poulie haute)', img: 'Wide-Grip_Lat_Pulldown', kind: 'weight', loadStep: 2.5,
    sets: 3, target: '8-10', repsMin: 8, repsMax: 10, restSec: 90,
    startLoad: '25-35 kg', initialLoad: 25,
    cues: ['Prise un peu plus large que les épaules.', 'Barre vers le haut de la poitrine, coudes vers les hanches.', 'Sans balancer le buste.', BREATH],
    alternatives: [{ name: 'Tractions assistées', img: 'Band_Assisted_Pull-Up', imgNote: 'Image avec élastique : à la salle, utilise la machine à contrepoids.', kind: 'assisted', loadStep: 2.5 }],
  },
  {
    id: 'dc-halteres', name: 'Développé couché haltères', img: 'Dumbbell_Bench_Press', kind: 'weight', loadStep: 1,
    sets: 3, target: '8-10', repsMin: 8, repsMax: 10, restSec: 120,
    startLoad: '2 × 8-12 kg', initialLoad: 8,
    cues: ['Haltères au niveau de la poitrine, coudes à environ 45°.', BREATH, GETUP],
    alternatives: [{ name: 'Chest press machine', img: 'Machine_Bench_Press', kind: 'weight', loadStep: 2.5 }],
  },
  {
    id: 'fentes', name: 'Fentes marchées', img: 'Bodyweight_Walking_Lunge', kind: 'bodyweight', loadStep: 2, perSide: true,
    sets: 2, target: '10-12 / jambe', repsMin: 10, repsMax: 12, repriseReps: 10, restSec: 90,
    startLoad: 'sans poids, puis 2 × 4-6 kg', initialLoad: 0,
    cues: ['Grand pas, genou arrière qui frôle le sol.', 'Buste droit.', BREATH],
    alternatives: [{ name: 'Fentes sur place', img: 'Dumbbell_Lunges', kind: 'bodyweight', loadStep: 1 }],
  },
  {
    id: 'planche', name: 'Planche', img: 'Plank', kind: 'time',
    sets: 3, target: '30-60 s', durMin: 30, durMax: 60, durStep: 5, restSec: 60,
    cues: ['Corps aligné, fessiers et abdos serrés.', 'Respirer calmement, pas d\'apnée.', GETUP],
    alternatives: [],
  },

  // ---------- Séance B ----------
  {
    id: 'tractions-assistees', name: 'Tractions assistées (contrepoids)', img: 'Band_Assisted_Pull-Up', imgNote: 'Image avec élastique : à la salle, c\'est le même mouvement sur la machine à contrepoids (genoux posés sur le support).', kind: 'assisted', loadStep: 2.5,
    sets: 3, target: '8-10', repsMin: 8, repsMax: 10, restSec: 120,
    startLoad: '30-35 kg d\'assistance (on progresse en BAISSANT l\'assistance)', initialLoad: 35,
    cues: ['Bras tendus en bas, menton au-dessus de la barre en haut.', 'Descente contrôlée.', BREATH],
    alternatives: [{ name: 'Tirage poitrine prise serrée', img: 'Close-Grip_Front_Lat_Pulldown', kind: 'weight', loadStep: 2.5 }],
  },
  {
    id: 'rowing-1-bras', name: 'Rowing haltère un bras', img: 'One-Arm_Dumbbell_Row', kind: 'weight', loadStep: 1, perSide: true,
    sets: 3, target: '8-10 / bras', repsMin: 8, repsMax: 10, restSec: 90,
    startLoad: '12-16 kg', initialLoad: 12,
    cues: ['Main et genou sur le banc.', 'Haltère vers la hanche, omoplate serrée.', 'Sans tourner le buste.', BREATH],
    alternatives: [{ name: 'Rowing assis machine', img: 'Seated_Cable_Rows', kind: 'weight', loadStep: 2.5 }],
  },
  {
    id: 'dev-militaire', name: 'Développé militaire assis haltères', img: 'Seated_Dumbbell_Press', kind: 'weight', loadStep: 1,
    sets: 3, target: '8-10', repsMin: 8, repsMax: 10, restSec: 90,
    startLoad: '2 × 6-8 kg', initialLoad: 6,
    cues: ['Dossier vertical, sans cambrer.', BREATH, GETUP],
    alternatives: [{ name: 'Shoulder press machine', img: 'Machine_Shoulder_Military_Press', kind: 'weight', loadStep: 2.5 }],
  },
  {
    id: 'pompes', name: 'Pompes', img: 'Pushups', kind: 'bodyweight', noLoad: true,
    sets: 3, target: '8-15', repsMin: 8, repsMax: 15, restSec: 90, initialLoad: 0,
    cues: ['Corps gainé, mains sous les épaules.', 'Poitrine près du sol.', 'Si tu n\'arrives pas à 8 : passe aux pompes mains sur banc.', BREATH, GETUP],
    alternatives: [{ name: 'Pompes mains sur banc', img: 'Incline_Push-Up', kind: 'bodyweight', noLoad: true }],
  },
  {
    id: 'face-pull', name: 'Face pull (poulie, corde)', img: 'Face_Pull', kind: 'weight', loadStep: 2.5,
    sets: 2, target: '12-15', repsMin: 12, repsMax: 15, restSec: 60,
    startLoad: '10-15 kg', initialLoad: 10,
    cues: ['Poulie à hauteur du visage.', 'Tirer vers le front en écartant les mains.', BREATH],
    alternatives: [{ name: 'Face pull élastique', img: 'Face_Pull', kind: 'bodyweight', noLoad: true }],
  },
  {
    id: 'dead-hang', name: 'Suspension à la barre (dead hang)', img: 'Pullups', imgStatic: true, imgNote: 'Reste simplement suspendu dans cette position, bras tendus, sans tirer.', kind: 'time',
    sets: 3, target: '20-60 s', durMin: 20, durMax: 60, durStep: 5, restSec: 90,
    cues: ['Bras tendus, épaules légèrement engagées.', 'Respirer calmement.', 'Redescendre doucement.'],
    alternatives: [],
  },
  {
    id: 'farmer-walk', name: 'Farmer walk', img: 'Farmers_Walk', kind: 'carry', loadStep: 2,
    sets: 3, target: '30 m', defaultDistance: 30, durMin: 40, durMax: 60, durStep: 5, restSec: 90,
    startLoad: '2 × 14-20 kg', initialLoad: 14,
    cues: ['Épaules basses, buste droit.', 'Petits pas réguliers.', BREATH],
    alternatives: [{ name: 'Maintien sur place 40 s', img: 'Farmers_Walk', imgNote: 'Même position, mais sans marcher.', kind: 'time' }],
  },

  // ---------- Séance C ----------
  {
    id: 'step-ups', name: 'Step-ups sur banc (~40 cm)', img: 'Dumbbell_Step_Ups', kind: 'weight', loadStep: 1, perSide: true,
    sets: 3, target: '10-12 / jambe', repsMin: 10, repsMax: 12, repriseReps: 10, restSec: 60,
    startLoad: '2 × 4-8 kg', initialLoad: 4,
    cues: ['Pousser sur le talon de la jambe du haut.', 'Descendre lentement.', BREATH],
    alternatives: [],
  },
  {
    id: 'presse', name: 'Presse à cuisses', img: 'Leg_Press', kind: 'weight', loadStep: 5,
    sets: 3, target: '10-12', repsMin: 10, repsMax: 12, restSec: 90,
    startLoad: '40-60 kg', initialLoad: 40,
    cues: ['Pieds au milieu du plateau, genoux à 90°.', 'Ne pas verrouiller les genoux.', 'Souffler en poussant.', GETUP],
    alternatives: [{ name: 'Goblet squat', img: 'Goblet_Squat', kind: 'weight', loadStep: 2 }],
  },
  {
    id: 'mollets', name: 'Mollets debout', img: 'Standing_Calf_Raises', kind: 'weight', loadStep: 2.5,
    sets: 3, target: '12-15', repsMin: 12, repsMax: 15, restSec: 60,
    startLoad: 'machine', initialLoad: 20,
    cues: ['Amplitude complète, pause d\'1 s en haut.', BREATH],
    alternatives: [{ name: 'Mollets sur une marche avec haltère', img: 'Standing_Dumbbell_Calf_Raise', kind: 'weight', loadStep: 2 }],
  },
  {
    id: 'gainage-lateral', name: 'Gainage latéral', img: 'Side_Bridge', kind: 'time', perSide: true,
    sets: 3, target: '25-45 s / côté', durMin: 25, durMax: 45, durStep: 5, restSec: 45,
    cues: ['Coude sous l\'épaule, corps aligné.', 'Respirer calmement.', GETUP],
    alternatives: [],
  },
  {
    id: 'tapis-incline', name: 'Tapis incliné (zone 2)', img: 'Walking_Treadmill', imgNote: 'Règle la pente du tapis entre 8 et 12 %.', kind: 'cardio',
    sets: 1, target: '20-25 min', durMin: 20 * 60, durMax: 25 * 60, durStep: 60, restSec: 0,
    cues: ['Pente 8-12 %, 5-6 km/h.', 'Zone 2 : tu peux parler en phrases complètes.', 'Ne pas tenir les barres.', 'À la fin : baisser la pente puis la vitesse sur 5 min.'],
    alternatives: [{ name: 'Stepper (à partir de la semaine 4)', img: 'Stairmaster', kind: 'cardio' }],
  },
]

export const TEMPLATES: Template[] = [
  {
    id: 'A', name: 'Séance A', subtitle: 'Jambes et base',
    exerciseIds: ['goblet-squat', 'rdl-halteres', 'tirage-poitrine', 'dc-halteres', 'fentes', 'planche'],
  },
  {
    id: 'B', name: 'Séance B', subtitle: 'Haut du corps et grip',
    exerciseIds: ['tractions-assistees', 'rowing-1-bras', 'dev-militaire', 'pompes', 'face-pull', 'dead-hang', 'farmer-walk'],
  },
  {
    id: 'C', name: 'Séance C', subtitle: 'Endurance montagne',
    exerciseIds: ['step-ups', 'presse', 'mollets', 'gainage-lateral', 'tapis-incline'],
  },
]

export const WARMUP = [
  '5 min de vélo ou rameur facile',
  '10 cercles de bras',
  '10 cercles de hanches',
  '10 squats au poids du corps',
  '1 série légère sur le premier exercice',
]

export const COOLDOWN = [
  '5-10 min de marche, en ralentissant progressivement',
  'Jamais d\'arrêt brutal',
  'Bois de l\'eau, mange une collation dans l\'heure',
]

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id)!
export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id)!
