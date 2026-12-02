// Catalogue repris de la V1 (reference/index.html), sans changement de contenu.

export type Cat = 'push' | 'pull' | 'legs' | 'core'
export type Equip = 'chaise' | 'table' | 'sac' | 'barre'
export type GoalId = 'muscle' | 'force' | 'endu' | 'skill'
export type PullTest = 'barre' | 'table' | 'sac' | 'none'

export interface Exercise {
  id: string
  /** nom */
  n: string
  /** catégorie */
  c: Cat
  /** 'r' = répétitions, 's' = secondes (gainage tenu) */
  t: 'r' | 's'
  /** matériel nécessaire, séparé par des virgules ('' = rien) */
  eq: string
  /** 1 = unilatéral (par jambe / par côté) */
  u: 0 | 1
  how: string
  tip: string
}

const E = (
  id: string,
  n: string,
  c: Cat,
  t: 'r' | 's',
  eq: string,
  u: 0 | 1,
  how: string,
  tip: string,
): Exercise => ({ id, n, c, t, eq, u, how, tip })

const LIST: Exercise[] = [
  E(
    'p1',
    'Pompes contre le mur',
    'push',
    'r',
    '',
    0,
    'Mains sur le mur à hauteur d’épaules, pieds reculés. Corps droit comme une planche, la poitrine vient presque toucher le mur.',
    'Plus tes pieds sont loin du mur, plus c’est dur.',
  ),
  E(
    'p2',
    'Pompes inclinées',
    'push',
    'r',
    '',
    0,
    'Mains sur un lit, un canapé ou le bord d’une table. Descends la poitrine vers le bord, coudes à 45°, puis pousse.',
    'Ne laisse pas tomber les hanches.',
  ),
  E(
    'p3',
    'Pompes sur les genoux',
    'push',
    'r',
    '',
    0,
    'Genoux au sol, corps droit des genoux aux épaules. Descends jusqu’à frôler le sol avec la poitrine.',
    'Va jusqu’en bas : mieux vaut moins de répétitions mais complètes.',
  ),
  E(
    'p4',
    'Pompes classiques',
    'push',
    'r',
    '',
    0,
    'Mains un peu plus larges que les épaules, abdos serrés. Descends la poitrine près du sol, puis pousse fort.',
    'Coudes à 45°, pas écartés en croix.',
  ),
  E(
    'p5',
    'Pompes diamant',
    'push',
    'r',
    '',
    0,
    'Mains rapprochées sous la poitrine, pouces et index en losange. Ça cible les triceps.',
    'Garde les coudes près du corps.',
  ),
  E(
    'p6',
    'Pompes pieds surélevés',
    'push',
    'r',
    '',
    0,
    'Pieds sur un lit, un canapé ou une chaise, mains au sol. Descends en contrôlant.',
    'Plus les pieds sont hauts, plus les épaules travaillent.',
  ),
  E(
    'p7',
    'Pompes archer',
    'push',
    'r',
    '',
    1,
    'Mains très écartées. Descends vers une main en gardant l’autre bras tendu, puis alterne.',
    'C’est le chemin vers la pompe sur un bras.',
  ),
  E(
    'p8',
    'Pompes pseudo-planche',
    'push',
    'r',
    '',
    0,
    'Mains au niveau du ventre, doigts vers les pieds, épaules penchées loin devant les mains.',
    'Échauffe bien tes poignets avant.',
  ),
  E(
    'l1',
    'Y-T-W au sol',
    'pull',
    'r',
    '',
    0,
    'À plat ventre, front au sol. Lève les bras en Y, puis en T, puis en W en serrant les omoplates. Y + T + W = 1 répétition.',
    'Lent et contrôlé : tu dois sentir le haut du dos.',
  ),
  E(
    'l2',
    'Superman tenu',
    'pull',
    's',
    '',
    0,
    'À plat ventre, décolle bras et jambes du sol en même temps et tiens la position.',
    'Regarde le sol pour ne pas tirer sur la nuque.',
  ),
  E(
    'l3',
    'Rowing sac à dos',
    'pull',
    'r',
    'sac',
    0,
    'Sac rempli de livres. Buste penché, dos droit, tire le sac vers le nombril en serrant les omoplates.',
    'Garde 1 seconde en haut.',
  ),
  E(
    'l4',
    'Rowing sous la table, genoux pliés',
    'pull',
    'r',
    'table',
    0,
    'Allongé sous une table solide, attrape le bord, pieds au sol, genoux pliés. Tire ta poitrine vers la table.',
    'Vérifie que la table ne bascule pas avant de commencer.',
  ),
  E(
    'l5',
    'Rowing sous la table, jambes tendues',
    'pull',
    'r',
    'table',
    0,
    'Même mouvement, jambes tendues, corps gainé comme une planche.',
    'Pour corser : pieds posés sur une chaise.',
  ),
  E(
    'l6',
    'Suspension active',
    'pull',
    's',
    'barre',
    0,
    'Suspendu à la barre bras tendus, tire les épaules vers le bas sans plier les coudes, et tiens.',
    'Ça prépare ta première traction.',
  ),
  E(
    'l7',
    'Tractions négatives',
    'pull',
    'r',
    'barre',
    0,
    'Monte en haut de la barre (saute ou aide-toi d’une chaise), puis descends le plus lentement possible, 5 secondes.',
    'Contrôle jusqu’aux bras tendus.',
  ),
  E(
    'l8',
    'Tractions',
    'pull',
    'r',
    'barre',
    0,
    'Mains en pronation, largeur d’épaules. Tire jusqu’au menton au-dessus de la barre, redescends bras tendus.',
    'Pas d’élan : le corps reste calme.',
  ),
  E(
    'l9',
    'Tractions lestées',
    'pull',
    'r',
    'barre,sac',
    0,
    'Tractions avec un sac à dos léger sur le dos.',
    'Ajoute du poids petit à petit.',
  ),
  E(
    'g1',
    'Squat assisté',
    'legs',
    'r',
    '',
    0,
    'Tiens-toi à une porte ou un meuble. Descends les fesses en arrière comme pour t’asseoir, puis remonte.',
    'Talons au sol tout le long.',
  ),
  E(
    'g2',
    'Squat',
    'legs',
    'r',
    '',
    0,
    'Pieds largeur d’épaules. Descends jusqu’aux cuisses parallèles au sol, dos droit, remonte en poussant dans les talons.',
    'Les genoux suivent la direction des pieds.',
  ),
  E(
    'g3',
    'Fentes alternées',
    'legs',
    'r',
    '',
    1,
    'Grand pas en avant, descends le genou arrière près du sol, remonte et change de jambe.',
    'Buste droit, genou avant au-dessus de la cheville.',
  ),
  E(
    'g4',
    'Squat bulgare',
    'legs',
    'r',
    'chaise',
    1,
    'Dos à une chaise, pose le dessus du pied arrière dessus. Descends sur la jambe avant puis remonte.',
    'Un des meilleurs exos jambes sans matériel.',
  ),
  E(
    'g5',
    'Squats sautés',
    'legs',
    'r',
    '',
    0,
    'Descends en squat puis saute le plus haut possible. Réceptionne-toi en douceur en pliant les genoux.',
    'Atterrissage silencieux = bonne technique.',
  ),
  E(
    'g6',
    'Fentes sautées',
    'legs',
    'r',
    '',
    1,
    'En position de fente, saute et inverse les jambes en l’air, réceptionne-toi en fente.',
    'Garde le buste droit.',
  ),
  E(
    'g7',
    'Pistol squat assisté',
    'legs',
    'r',
    '',
    1,
    'Sur une jambe, l’autre tendue devant toi. Descends en te tenant à un cadre de porte.',
    'Aide-toi le moins possible des bras.',
  ),
  E(
    'g8',
    'Pistol squat',
    'legs',
    'r',
    '',
    1,
    'Squat complet sur une jambe, l’autre tendue devant, sans appui.',
    'Bras devant toi pour l’équilibre.',
  ),
  E(
    'c1',
    'Planche sur les genoux',
    'core',
    's',
    '',
    0,
    'Avant-bras au sol, genoux posés, corps droit des genoux aux épaules.',
    'Serre les abdos comme si on allait te pousser.',
  ),
  E(
    'c2',
    'Planche',
    'core',
    's',
    '',
    0,
    'Sur les avant-bras et la pointe des pieds, corps parfaitement droit.',
    'Ni fesses en l’air, ni dos creusé.',
  ),
  E(
    'c3',
    'Dead bug',
    'core',
    'r',
    '',
    1,
    'Sur le dos, bras vers le plafond, genoux à 90°. Descends un bras et la jambe opposée en gardant le bas du dos collé au sol.',
    'Expire en descendant.',
  ),
  E(
    'c4',
    'Planche latérale',
    'core',
    's',
    '',
    1,
    'Sur un avant-bras, de côté, hanches hautes, corps aligné de la tête aux pieds.',
    'Ne laisse pas tomber la hanche.',
  ),
  E(
    'c5',
    'Hollow body groupé',
    'core',
    's',
    '',
    0,
    'Sur le dos, bas du dos plaqué au sol, épaules et pieds décollés, genoux ramenés vers la poitrine.',
    'Le bas du dos ne décolle jamais.',
  ),
  E(
    'c6',
    'Hollow body',
    'core',
    's',
    '',
    0,
    'Même position, bras et jambes tendus, comme une banane.',
    'Si le dos se creuse, replie un peu les jambes.',
  ),
  E(
    'c7',
    'Relevés de jambes',
    'core',
    'r',
    '',
    0,
    'Sur le dos, jambes tendues : monte-les à la verticale puis redescends sans toucher le sol.',
    'Mains sous les fesses si le dos se creuse.',
  ),
  E(
    'c8',
    'L-sit groupé',
    'core',
    's',
    'chaise',
    0,
    'Mains sur deux chaises stables, bras tendus. Soulève les fesses et les pieds, genoux pliés.',
    'Vérifie que les chaises ne glissent pas.',
  ),
  E(
    'c9',
    'Relevés de genoux suspendu',
    'core',
    'r',
    'barre',
    0,
    'Suspendu à la barre, monte les genoux vers la poitrine sans te balancer.',
    'Redescends lentement.',
  ),
]

export const X: Record<string, Exercise> = Object.fromEntries(LIST.map((e) => [e.id, e]))

/** Échelles de progression, de la plus facile à la plus dure. */
export const LAD: Record<Cat, string[]> = {
  push: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'],
  pull: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9'],
  legs: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8'],
  core: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'],
}

/** Ordre des exercices dans une séance. */
export const ORDER: Cat[] = ['push', 'legs', 'pull', 'core']

export const CAT: Record<Cat, [string, string]> = {
  push: ['Pousser', 'pectoraux, épaules, triceps'],
  pull: ['Tirer', 'dos, biceps'],
  legs: ['Jambes', 'cuisses, fessiers'],
  core: ['Gainage', 'abdos, dos'],
}

export const EQUIPS: Equip[] = ['chaise', 'table', 'sac', 'barre']
/** forme courte (« il faut une chaise ») */
export const EQS: Record<Equip, string> = {
  chaise: 'une chaise',
  table: 'une table',
  sac: 'un sac',
  barre: 'une barre',
}
export const EQ: Record<Equip, string> = {
  chaise: 'une chaise solide',
  table: 'une table solide',
  sac: 'un sac à dos',
  barre: 'une barre de traction',
}
export const EQN: Record<Equip, string> = {
  chaise: 'Une chaise solide',
  table: 'Une table solide (pour se glisser dessous)',
  sac: 'Un sac à dos',
  barre: 'Une barre de traction',
}

export interface SimpleMove {
  id: string
  n: string
  how: string
}

/** Échauffement (V1 : WU). */
export const WU: SimpleMove[] = [
  { id: 'w1', n: 'Jumping jacks', how: 'Saute en écartant bras et jambes, puis reviens.' },
  {
    id: 'w2',
    n: 'Rotations des bras',
    how: 'Grands cercles avec les bras, vers l’avant puis vers l’arrière.',
  },
  { id: 'w3', n: 'Montées de genoux', how: 'Cours sur place en montant les genoux.' },
  { id: 'w4', n: 'Squats lents', how: 'Squats tranquilles, 3 secondes pour descendre.' },
  {
    id: 'w5',
    n: 'Poignets et chevilles',
    how: 'Fais tourner poignets et chevilles dans les deux sens.',
  },
  {
    id: 'w6',
    n: 'Fentes avec rotation',
    how: 'Fente avant, puis tourne le buste vers la jambe de devant.',
  },
  {
    id: 'w7',
    n: 'Pompes faciles',
    how: 'Quelques pompes contre le mur ou sur les genoux, tranquille.',
  },
  { id: 'w8', n: 'Chat-vache', how: 'À quatre pattes, creuse puis arrondis le dos lentement.' },
]

/** Défi cardio final (V1 : FIN). */
export const FIN: SimpleMove[] = [
  {
    id: 'f1',
    n: 'Mountain climbers',
    how: 'En position de pompe, ramène les genoux vers la poitrine à toute vitesse.',
  },
  {
    id: 'f2',
    n: 'Burpees',
    how: 'Accroupi, pieds en arrière, pieds en avant, saute. Sans le saut si c’est trop dur.',
  },
  { id: 'f3', n: 'Jumping jacks', how: 'À fond, le plus vite possible.' },
  { id: 'f4', n: 'Montées de genoux', how: 'Sprint sur place, genoux hauts.' },
  { id: 'f5', n: 'Squats rapides', how: 'Squats complets, vite mais propres.' },
  { id: 'f6', n: 'Patineur', how: 'Saute de côté d’un pied sur l’autre.' },
]

export interface Goal {
  n: string
  d: string
  /** fourchette de répétitions */
  r: [number, number]
  /** fourchette de secondes */
  s: [number, number]
  /** repos entre exercices (s) */
  r1: number
  /** repos entre tours (s) */
  r2: number
}

export const GOALS: Record<GoalId, Goal> = {
  muscle: {
    n: 'Me muscler',
    d: 'Plus de muscle et de force. Le choix le plus courant.',
    r: [8, 15],
    s: [20, 45],
    r1: 30,
    r2: 60,
  },
  force: {
    n: 'Devenir fort',
    d: 'Moins de répétitions, des exos plus durs, plus vite.',
    r: [5, 8],
    s: [15, 30],
    r1: 40,
    r2: 90,
  },
  endu: {
    n: 'Endurance',
    d: 'Tenir plus longtemps, être en forme pour le sport.',
    r: [12, 25],
    s: [30, 60],
    r1: 20,
    r2: 45,
  },
  skill: {
    n: 'Figures',
    d: 'Viser les tractions, le pistol squat, le L-sit…',
    r: [5, 10],
    s: [15, 30],
    r1: 40,
    r2: 90,
  },
}

/** Test de tirage selon le matériel : [libellé, aide, exemple]. */
export const PT: Record<PullTest, [string, string, string]> = {
  barre: [
    'Tractions (max)',
    'Menton au-dessus de la barre, bras tendus en bas. 0 si aucune.',
    'ex : 2',
  ],
  table: [
    'Rowing sous la table, genoux pliés (max)',
    'Table bien solide, poitrine jusqu’au bord.',
    'ex : 10',
  ],
  sac: ['Rowing sac à dos (max)', 'Sac rempli de livres, dos droit.', 'ex : 15'],
  none: ['Superman tenu (secondes)', 'À plat ventre, bras et jambes décollés.', 'ex : 30'],
}

export const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
export const DAYL = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
export const MON = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
]
export const MONL = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
]

// ---------- V2.1 : guide visuel de chaque exercice

/** Muscles qui travaillent (mis en orange sur le personnage). */
export type Muscle =
  | 'chest'
  | 'shoulders'
  | 'triceps'
  | 'biceps'
  | 'back'
  | 'abs'
  | 'obliques'
  | 'glutes'
  | 'quads'
  | 'calves'

export const MUSCLE_NAMES: Record<Muscle, string> = {
  chest: 'pectoraux',
  shoulders: 'épaules',
  triceps: 'triceps',
  biceps: 'biceps',
  back: 'dos',
  abs: 'abdos',
  obliques: 'obliques',
  glutes: 'fessiers',
  quads: 'cuisses',
  calves: 'mollets',
}

/** Articulations du personnage (côté devant) utilisables pour les repères. */
export type Joint = 'head' | 'shoulder' | 'elbow' | 'hand' | 'hip' | 'knee' | 'ankle'

/**
 * Repère dessiné sur l'image :
 * - line : ligne droite entre deux articulations (« corps droit ») ;
 * - arrow : sens du mouvement (vers le haut, le bas, l'avant, l'arrière) ;
 * - angle : arc à une articulation (« coudes à 45° », « 90° »).
 */
export type Cue =
  | { k: 'line'; from: Joint; to: Joint; label: string }
  | { k: 'arrow'; at: Joint; dir: 'up' | 'down' | 'fwd' | 'back'; label: string; back?: string }
  | { k: 'angle'; at: Joint; label: string }

export interface MoveError {
  /** identifiant (sert à retrouver la pose « mauvaise » dans anim/poses.ts) */
  id: string
  /** l'erreur, en quelques mots */
  bad: string
  /** comment corriger */
  fix: string
}

export interface Guide {
  /** « Place-toi » (12 mots max) */
  setup: string
  /** « Fais » (12 mots max) */
  move: string
  /** « Attention » (12 mots max) */
  watch: string
  muscles: Muscle[]
  /** 2 repères maximum */
  cues: Cue[]
  /** 1 ou 2 erreurs fréquentes */
  errors: MoveError[]
}

const line = (from: Joint, to: Joint, label: string): Cue => ({ k: 'line', from, to, label })
/** Flèche : sens du mouvement au départ (label), et texte de la flèche inverse au retour (back). */
const arrow = (
  at: Joint,
  dir: 'up' | 'down' | 'fwd' | 'back',
  label: string,
  back?: string,
): Cue => ({ k: 'arrow', at, dir, label, back })
const angle = (at: Joint, label: string): Cue => ({ k: 'angle', at, label })
const err = (id: string, bad: string, fix: string): MoveError => ({ id, bad, fix })

const SAG = err('sag', 'Dos creusé, hanches qui tombent', 'Serre les abdos et les fesses')
const PIKE = err('pike', 'Fesses en l’air', 'Hanches alignées avec les épaules')
const BODY = line('ankle', 'shoulder', 'corps droit')

export const GUIDE: Record<string, Guide> = {
  p1: {
    setup: 'Mains sur le mur à hauteur d’épaules, pieds reculés.',
    move: 'Plie les coudes, poitrine vers le mur, puis pousse.',
    watch: 'Corps droit comme une planche, du talon à la tête.',
    muscles: ['chest', 'triceps', 'shoulders'],
    cues: [BODY, arrow('shoulder', 'fwd', 'vers le mur', 'pousse')],
    errors: [err('pike', 'Fesses en arrière', 'Serre les fesses, corps aligné')],
  },
  p2: {
    setup: 'Mains sur le bord d’un lit ou d’un canapé.',
    move: 'Descends la poitrine vers le bord, puis pousse fort.',
    watch: 'Coudes à 45°, hanches alignées avec les épaules.',
    muscles: ['chest', 'triceps', 'shoulders'],
    cues: [BODY, angle('elbow', 'coudes à 45°')],
    errors: [SAG],
  },
  p3: {
    setup: 'Genoux au sol, mains un peu plus larges que les épaules.',
    move: 'Descends la poitrine près du sol, puis pousse.',
    watch: 'Corps droit des genoux jusqu’à la tête.',
    muscles: ['chest', 'triceps', 'shoulders'],
    cues: [
      line('knee', 'shoulder', 'corps droit'),
      arrow('shoulder', 'down', 'descends', 'pousse'),
    ],
    errors: [err('pike', 'Fesses en l’air', 'Hanches alignées genoux-épaules')],
  },
  p4: {
    setup: 'Mains un peu plus larges que les épaules, sur les orteils.',
    move: 'Descends la poitrine près du sol, puis pousse fort.',
    watch: 'Coudes à 45°, abdos serrés, corps bien droit.',
    muscles: ['chest', 'triceps', 'shoulders', 'abs'],
    cues: [BODY, angle('elbow', 'coudes à 45°')],
    errors: [SAG, err('half', 'Descente trop courte', 'Poitrine à un poing du sol')],
  },
  p5: {
    setup: 'Mains rapprochées sous la poitrine, en forme de losange.',
    move: 'Descends en gardant les coudes contre le corps.',
    watch: 'Coudes près des côtes, jamais écartés.',
    muscles: ['triceps', 'chest'],
    cues: [BODY, arrow('shoulder', 'down', 'descends', 'pousse')],
    errors: [SAG],
  },
  p6: {
    setup: 'Pieds sur une chaise ou un lit, mains au sol.',
    move: 'Descends la tête devant les mains, puis pousse.',
    watch: 'Corps droit, ne laisse pas pendre le ventre.',
    muscles: ['shoulders', 'chest', 'triceps'],
    cues: [BODY, arrow('shoulder', 'down', 'descends', 'pousse')],
    errors: [PIKE],
  },
  p7: {
    setup: 'Mains très écartées, un bras part tendu sur le côté.',
    move: 'Descends vers une main, l’autre bras reste tendu.',
    watch: 'Alterne les côtés, corps bien droit.',
    muscles: ['chest', 'triceps', 'shoulders'],
    cues: [BODY, arrow('shoulder', 'down', 'vers une main', 'pousse')],
    errors: [SAG],
  },
  p8: {
    setup: 'Mains au niveau du ventre, doigts tournés vers les pieds.',
    move: 'Penche les épaules loin devant, puis fais la pompe.',
    watch: 'Échauffe tes poignets avant. Arrête si ça tire.',
    muscles: ['shoulders', 'chest', 'triceps', 'abs'],
    cues: [arrow('shoulder', 'fwd', 'épaules devant'), BODY],
    errors: [err('nolean', 'Épaules au-dessus des mains', 'Penche-toi bien vers l’avant')],
  },
  l1: {
    setup: 'À plat ventre, front près du sol, bras devant.',
    move: 'Lève les bras en Y, puis en T, puis en W.',
    watch: 'Serre les omoplates, la nuque reste longue.',
    muscles: ['back', 'shoulders'],
    cues: [arrow('hand', 'up', 'bras tendus')],
    errors: [err('bent', 'Bras pliés en Y', 'Bras bien tendus, comme un Y')],
  },
  l2: {
    setup: 'À plat ventre, bras tendus devant toi.',
    move: 'Décolle bras et jambes du sol, et tiens.',
    watch: 'Regarde le sol pour protéger ta nuque.',
    muscles: ['back', 'glutes'],
    cues: [arrow('hand', 'up', 'bras levés'), arrow('ankle', 'up', 'jambes levées')],
    errors: [err('neck', 'Tête relevée, nuque tirée', 'Regarde le sol')],
  },
  l3: {
    setup: 'Buste penché, dos droit, sac dans les mains.',
    move: 'Tire le sac vers le nombril, coudes en arrière.',
    watch: 'Dos plat du début à la fin.',
    muscles: ['back', 'biceps'],
    cues: [line('hip', 'shoulder', 'dos plat'), arrow('elbow', 'down', 'descends', 'tire')],
    errors: [err('upright', 'Buste trop redressé', 'Penche-toi, dos plat')],
  },
  l4: {
    setup: 'Allongé sous la table, mains au bord, genoux pliés.',
    move: 'Tire ta poitrine vers la table, puis redescends lentement.',
    watch: 'Vérifie d’abord que la table ne bascule pas.',
    muscles: ['back', 'biceps'],
    cues: [line('knee', 'shoulder', 'corps droit'), arrow('shoulder', 'down', 'descends', 'tire')],
    errors: [err('sag', 'Fesses qui tombent', 'Hanches hautes, corps droit')],
  },
  l5: {
    setup: 'Sous la table, jambes tendues, talons au sol.',
    move: 'Tire ta poitrine vers le bord, corps gainé.',
    watch: 'Corps droit comme une planche, du talon à la tête.',
    muscles: ['back', 'biceps', 'abs'],
    cues: [BODY, arrow('shoulder', 'down', 'descends', 'tire')],
    errors: [err('sag', 'Fesses qui tombent', 'Serre les fesses, corps droit')],
  },
  l6: {
    setup: 'Suspendu à la barre, bras tendus.',
    move: 'Tire les épaules vers le bas, sans plier les coudes.',
    watch: 'Pas de balancement, respire calmement.',
    muscles: ['back', 'shoulders'],
    cues: [arrow('shoulder', 'down', 'épaules basses')],
    errors: [err('bent', 'Bras pliés', 'Bras tendus : ce sont les épaules qui travaillent')],
  },
  l7: {
    setup: 'Monte en haut de la barre avec une chaise.',
    move: 'Descends le plus lentement possible, en 5 secondes.',
    watch: 'Contrôle jusqu’aux bras complètement tendus.',
    muscles: ['back', 'biceps'],
    cues: [arrow('shoulder', 'down', 'descends lentement', 'remonte')],
    errors: [err('swing', 'Jambes qui balancent', 'Corps calme et gainé')],
  },
  l8: {
    setup: 'Mains en pronation, largeur d’épaules, bras tendus.',
    move: 'Tire jusqu’au menton au-dessus de la barre.',
    watch: 'Pas d’élan : le corps reste calme.',
    muscles: ['back', 'biceps'],
    cues: [arrow('shoulder', 'down', 'descends', 'tire')],
    errors: [
      err('swing', 'Élan avec les jambes', 'Corps gainé, sans balancer'),
      err('half', 'Menton sous la barre', 'Monte le menton au-dessus'),
    ],
  },
  l9: {
    setup: 'Sac léger sur le dos, mains en pronation.',
    move: 'Tire jusqu’au menton au-dessus de la barre.',
    watch: 'Ajoute du poids petit à petit.',
    muscles: ['back', 'biceps'],
    cues: [arrow('shoulder', 'down', 'descends', 'tire')],
    errors: [err('swing', 'Élan avec les jambes', 'Corps gainé, sans balancer')],
  },
  g1: {
    setup: 'Tiens-toi à une porte, pieds largeur d’épaules.',
    move: 'Descends les fesses en arrière, puis remonte.',
    watch: 'Talons au sol tout le long.',
    muscles: ['quads', 'glutes'],
    cues: [arrow('hip', 'down', 'fesses en arrière', 'remonte')],
    errors: [err('lean', 'Buste qui tombe en avant', 'Poitrine fière, regard devant')],
  },
  g2: {
    setup: 'Pieds largeur d’épaules, pointes un peu ouvertes.',
    move: 'Descends cuisses parallèles au sol, puis remonte.',
    watch: 'Dos droit, talons au sol, genoux vers les pieds.',
    muscles: ['quads', 'glutes'],
    cues: [arrow('hip', 'down', 'descends', 'remonte'), line('hip', 'shoulder', 'dos droit')],
    errors: [
      err('lean', 'Buste trop penché', 'Poitrine fière, regard devant'),
      err('half', 'Squat trop haut', 'Descends jusqu’aux cuisses parallèles au sol'),
    ],
  },
  g3: {
    setup: 'Debout, pieds écartés largeur de hanches.',
    move: 'Grand pas devant, genou arrière vers le sol.',
    watch: 'Buste droit, genou avant au-dessus de la cheville.',
    muscles: ['quads', 'glutes'],
    cues: [line('hip', 'shoulder', 'buste droit'), angle('knee', '90°')],
    errors: [err('kneefwd', 'Genou avant qui dépasse les orteils', 'Fais un plus grand pas')],
  },
  g4: {
    setup: 'Dos à une chaise, pied arrière posé dessus.',
    move: 'Descends sur la jambe avant, puis remonte.',
    watch: 'Genou avant au-dessus de la cheville.',
    muscles: ['quads', 'glutes'],
    cues: [arrow('hip', 'down', 'descends', 'remonte'), angle('knee', '90°')],
    errors: [err('kneefwd', 'Pied avant trop près', 'Avance le pied avant')],
  },
  g5: {
    setup: 'Pieds largeur d’épaules, bras le long du corps.',
    move: 'Descends en squat, puis saute le plus haut possible.',
    watch: 'Atterris en douceur, genoux pliés.',
    muscles: ['quads', 'glutes', 'calves'],
    cues: [arrow('hip', 'down', 'descends', 'saute')],
    errors: [err('stiff', 'Atterrir jambes tendues', 'Plie les genoux en touchant le sol')],
  },
  g6: {
    setup: 'En fente, genou arrière près du sol.',
    move: 'Saute et inverse les jambes en l’air.',
    watch: 'Buste droit, atterrissage en douceur.',
    muscles: ['quads', 'glutes', 'calves'],
    cues: [line('hip', 'shoulder', 'buste droit'), arrow('hip', 'up', 'saute', 'atterris')],
    errors: [err('lean', 'Buste penché en avant', 'Buste droit, regard devant')],
  },
  g7: {
    setup: 'Sur une jambe, l’autre tendue devant, main au cadre.',
    move: 'Descends lentement sur une jambe, puis remonte.',
    watch: 'Aide-toi le moins possible avec les bras.',
    muscles: ['quads', 'glutes'],
    cues: [arrow('hip', 'down', 'descends lentement', 'remonte')],
    errors: [err('half', 'Descente trop courte', 'Descends le plus bas possible, en contrôle')],
  },
  g8: {
    setup: 'Sur une jambe, l’autre tendue devant, bras devant.',
    move: 'Descends complètement sur une jambe, puis remonte.',
    watch: 'Talon au sol, genou dans l’axe du pied.',
    muscles: ['quads', 'glutes', 'abs'],
    cues: [arrow('hip', 'down', 'descends', 'remonte')],
    errors: [err('half', 'Descente trop courte', 'Descends le plus bas possible, en contrôle')],
  },
  c1: {
    setup: 'Avant-bras au sol, coudes sous les épaules, genoux posés.',
    move: 'Serre les abdos et tiens la position.',
    watch: 'Corps droit des genoux jusqu’à la tête.',
    muscles: ['abs'],
    cues: [line('knee', 'shoulder', 'corps droit')],
    errors: [err('pike', 'Fesses en l’air', 'Hanches alignées genoux-épaules')],
  },
  c2: {
    setup: 'Avant-bras au sol, coudes sous les épaules.',
    move: 'Monte sur la pointe des pieds et tiens.',
    watch: 'Ni fesses en l’air, ni dos creusé.',
    muscles: ['abs', 'shoulders'],
    cues: [BODY],
    errors: [SAG, PIKE],
  },
  c3: {
    setup: 'Sur le dos, bras vers le plafond, genoux à 90°.',
    move: 'Descends un bras et la jambe opposée, puis reviens.',
    watch: 'Bas du dos collé au sol.',
    muscles: ['abs'],
    cues: [angle('knee', '90°')],
    errors: [err('arch', 'Bas du dos qui décolle', 'Plaque le dos au sol')],
  },
  c4: {
    setup: 'Sur un avant-bras, de côté, pieds l’un sur l’autre.',
    move: 'Monte les hanches et tiens.',
    watch: 'Ne laisse pas tomber la hanche.',
    muscles: ['obliques', 'abs'],
    cues: [line('ankle', 'shoulder', 'corps aligné')],
    errors: [err('sag', 'Hanche qui tombe', 'Pousse la hanche vers le plafond')],
  },
  c5: {
    setup: 'Sur le dos, genoux ramenés vers la poitrine.',
    move: 'Décolle les épaules et les pieds, et tiens.',
    watch: 'Bas du dos plaqué au sol.',
    muscles: ['abs'],
    cues: [arrow('shoulder', 'up', 'épaules décollées')],
    errors: [err('arch', 'Bas du dos qui décolle', 'Plaque le dos au sol')],
  },
  c6: {
    setup: 'Sur le dos, bras et jambes tendus.',
    move: 'Décolle épaules et jambes, comme une banane.',
    watch: 'Si le dos se creuse, plie un peu les jambes.',
    muscles: ['abs'],
    cues: [arrow('ankle', 'up', 'jambes décollées')],
    errors: [err('arch', 'Dos creusé', 'Bas du dos plaqué au sol')],
  },
  c7: {
    setup: 'Sur le dos, jambes tendues, mains sous les fesses.',
    move: 'Monte les jambes à la verticale, puis redescends lentement.',
    watch: 'Ne touche pas le sol en bas.',
    muscles: ['abs'],
    cues: [arrow('ankle', 'down', 'descends lentement', 'remonte')],
    errors: [err('arch', 'Dos creusé en bas', 'Plaque le dos, descends moins bas')],
  },
  c8: {
    setup: 'Mains sur deux chaises stables, bras tendus.',
    move: 'Soulève fesses et pieds, genoux pliés, et tiens.',
    watch: 'Épaules basses, loin des oreilles.',
    muscles: ['abs', 'triceps', 'shoulders'],
    cues: [arrow('shoulder', 'down', 'épaules basses')],
    errors: [err('bent', 'Bras pliés', 'Bras tendus, pousse sur les chaises')],
  },
  c9: {
    setup: 'Suspendu à la barre, bras tendus.',
    move: 'Monte les genoux vers la poitrine sans te balancer.',
    watch: 'Redescends lentement, sans élan.',
    muscles: ['abs'],
    cues: [arrow('knee', 'down', 'redescends lentement', 'genoux vers la poitrine')],
    errors: [err('swing', 'Corps qui balance', 'Gaine-toi, monte sans élan')],
  },
}

/** Lien vers une recherche YouTube pour voir l'exo en vidéo. */
export const videoUrl = (name: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exercice technique`).replace(/%20/g, '+')}`
