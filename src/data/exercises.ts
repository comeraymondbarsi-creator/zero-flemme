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
