// Animations de chaque exercice : quelques poses clés, le reste est calculé (rig.ts).
// Repère : boîte 160 × 110, sol à y = 104, chevilles et mains au sol à y ≈ 101.
// Vue de côté, personnage tourné vers la droite ; sur le dos : tête à gauche.

import {
  demoTimes,
  poseAt,
  shoulderOf,
  type AnimSpec,
  type Bend,
  type Key,
  type Pose,
  type Prop,
  type Pt,
} from './rig'

const FL = 101
const rad = (d: number) => (d * Math.PI) / 180

type Pair = [Pt, Pt]
const both = (p: Pt): Pair => [p, p]

/** Corps gainé, tête à droite, posé sur `base` (pieds ou genoux), incliné de `a` degrés. */
function lineR(base: Pt, a: number, leg = 39) {
  const u: Pt = [Math.cos(rad(a)), -Math.sin(rad(a))]
  const hip: Pt = [base[0] + u[0] * leg, base[1] + u[1] * leg]
  return { hip, torso: 90 - a }
}

/** Pareil, tête à gauche (sur le dos). */
function lineL(base: Pt, a: number, leg = 39) {
  const u: Pt = [-Math.cos(rad(a)), -Math.sin(rad(a))]
  const hip: Pt = [base[0] + u[0] * leg, base[1] + u[1] * leg]
  return { hip, torso: a - 90 }
}

const pose = (p: Pose): Pose => p

function stand(x = 70, o: Partial<Pose> = {}): Pose {
  return {
    hip: [x, 63],
    torso: 0,
    hands: [
      [x - 1, 62],
      [x + 2, 62],
    ],
    feet: [
      [x - 3, FL],
      [x + 3, FL],
    ],
    ...o,
  }
}

/** Position de pompe : pieds en fx, inclinaison a, mains posées. */
function plank(fx: number, a: number, hands: Pair, o: Partial<Pose> = {}): Pose {
  return { ...lineR([fx, FL], a), hands, feet: both([fx, FL]), ...o }
}

/** Sur les genoux : genou en (kx, 100), pieds relevés. */
function kneel(kx: number, a: number, hands: Pair, o: Partial<Pose> = {}): Pose {
  return { ...lineR([kx, 100], a, 20), hands, feet: both([kx - 14, 88]), ...o }
}

/** Aller (0 → bas) en `down` secondes, retour en `up` : clés haut / bas / haut. */
function rep(top: Pose, bottom: Pose, down = 2, up = 1, hold = 0.08): Key[] {
  const m = down / (down + up)
  return [
    { t: 0, p: top },
    { t: Math.max(0.05, m - hold / 2), p: bottom },
    { t: Math.min(0.95, m + hold / 2), p: bottom },
    { t: 1, p: top },
  ]
}

/** Gainage tenu : petite respiration entre deux poses. */
const breathe = (a: Pose, b: Pose): Key[] => [
  { t: 0, p: a },
  { t: 0.5, p: b },
  { t: 1, p: a },
]

const loop = (...ps: Pose[]): Key[] => ps.map((p, i) => ({ t: i / ps.length, p }))

// ---------- accessoires (dessinés par components/Figure.tsx)
const WALL: Prop[] = [{ t: 'wall', x: 118 }]
const BED: Prop[] = [{ t: 'bed', x: 96, y: 81, w: 60 }]
const CHAIR_LEFT: Prop[] = [{ t: 'chair', x: 12, y: 78, w: 30 }]
const CHAIR_MID: Prop[] = [{ t: 'chair', x: 56, y: 79, w: 34 }]
const TABLE: Prop[] = [{ t: 'table', x: 62, y: 54, w: 96 }]
const BAR: Prop[] = [{ t: 'bar', x1: 28, x2: 124, y: 10 }]
const POLE = (x: number): Prop[] => [{ t: 'pole', x, y: 14 }]

// ---------- poses réutilisées
const PUSH_TOP = plank(26, 26, both([92, FL]))
const PUSH_BOT = plank(26, 8, both([92, FL]))
const SQUAT_BOT = pose({
  hip: [56, 84],
  torso: 40,
  hands: both([104, 58]),
  feet: [
    [68, FL],
    [72, FL],
  ],
})
const HANG = (y: number, x = 68, feet: Pt = [56, 100]): Pose => ({
  hip: [x, y],
  torso: 0,
  hands: both([72, 10]),
  feet: [feet, [feet[0] + 2, feet[1]]],
})
const PULL_TOP = HANG(46, 64, [52, 74])
const PULL_BOT = HANG(73)

function lunge(front: 0 | 1, hipX = 80): Pose {
  const back: Pt = [hipX - 22, 100]
  const fr: Pt = [hipX + 19, FL]
  return {
    hip: [hipX, 82],
    torso: 0,
    hands: [
      [hipX - 3, 80],
      [hipX + 3, 80],
    ],
    feet: front === 1 ? [back, fr] : [fr, back],
  }
}

function stepMid(front: 0 | 1): Pose {
  const s = stand(72)
  const lift: Pt = [84, 93]
  return { ...s, hip: [74, 65], feet: front === 1 ? [s.feet[0], lift] : [lift, s.feet[1]] }
}

const circle = (c: Pt, r: number, a: number): Pt => [
  c[0] + r * Math.cos(rad(a)),
  c[1] + r * Math.sin(rad(a)),
]

const supine = (hipX: number, y = 98): Pick<Pose, 'hip' | 'torso' | 'head'> => ({
  hip: [hipX, y],
  torso: -90,
  head: 10,
})

const HIGH_KNEE = (side: 0 | 1, x = 70): Pose => {
  const up: Pt = [x + 12, 82]
  const down: Pt = [x - 2, FL]
  return {
    hip: [x, 62],
    torso: 4,
    hands: side
      ? [
          [x + 20, 50],
          [x - 14, 54],
        ]
      : [
          [x - 14, 54],
          [x + 20, 50],
        ],
    feet: side ? [down, up] : [up, down],
    elbow: [-1, -1] as [Bend, Bend],
  }
}

const JACK_IN = pose({
  hip: [80, 63],
  torso: 0,
  hands: [
    [72, 62],
    [88, 62],
  ],
  feet: [
    [76, FL],
    [84, FL],
  ],
  elbow: [1, -1],
  knee: [-1, 1],
})
const JACK_OUT = pose({
  hip: [80, 60],
  torso: 0,
  hands: [
    [64, 8],
    [96, 8],
  ],
  feet: [
    [66, 98],
    [94, 98],
  ],
  elbow: [1, -1],
  knee: [-1, 1],
})

// ---------- catalogue
const SPECS: Record<string, AnimSpec> = {
  // Pousser
  p1: ((): AnimSpec => {
    const hands = both([117, 42])
    const top = { ...lineR([55, FL], 62), hands, feet: both([55, FL]) as Pair }
    const bot = { ...lineR([55, FL], 45), hands, feet: both([55, FL]) as Pair }
    return { dur: 3, tempo: [2, 1], props: WALL, keys: rep(top, bot) }
  })(),
  p2: ((): AnimSpec => {
    const hands = both([100, 80])
    return {
      dur: 3,
      tempo: [2, 1],
      props: BED,
      keys: rep(plank(48, 44, hands), plank(48, 30, hands)),
    }
  })(),
  p3: {
    dur: 3,
    tempo: [2, 1],
    keys: rep(kneel(46, 35, both([88, FL])), kneel(46, 10, both([88, FL]))),
  },
  p4: { dur: 3, tempo: [2, 1], keys: rep(PUSH_TOP, PUSH_BOT) },
  p5: {
    dur: 3,
    tempo: [2, 1],
    keys: rep(plank(24, 26, both([86, FL])), plank(24, 8, both([86, FL]), { elbow: [-1, -1] })),
  },
  p6: {
    dur: 3,
    tempo: [2, 1],
    props: CHAIR_LEFT,
    keys: rep(
      { ...lineR([32, 77], 5), hands: both([102, FL]), feet: both([32, 77]) },
      { ...lineR([32, 77], -12), hands: both([102, FL]), feet: both([32, 77]) },
    ),
  },
  p7: ((): AnimSpec => {
    const hands: Pair = [
      [114, FL],
      [86, FL],
    ]
    const top = plank(24, 22, hands)
    return {
      dur: 6,
      tempo: [2, 1],
      keys: [
        { t: 0, p: top },
        { t: 0.3, p: plank(24, 8, hands) },
        { t: 0.5, p: top },
        { t: 0.8, p: plank(30, 9, hands) },
        { t: 1, p: top },
      ],
    }
  })(),
  p8: {
    dur: 3,
    tempo: [2, 1],
    keys: rep(plank(20, 22, both([68, FL])), plank(20, 8, both([68, FL]))),
  },

  // Tirer
  // vu de dessus : à plat ventre, la tête en haut (comme debout vu de face)
  l1: ((): AnimSpec => {
    const base = {
      hip: [80, 70] as Pt,
      torso: 0,
      feet: [
        [76, 106],
        [84, 106],
      ] as Pair,
      elbow: [1, -1] as [Bend, Bend],
      knee: [-1, 1] as [Bend, Bend],
    }
    const Y = {
      ...base,
      hands: [
        [60, 14],
        [100, 14],
      ] as Pair,
    }
    const T = {
      ...base,
      hands: [
        [50, 40],
        [110, 40],
      ] as Pair,
    }
    const W = {
      ...base,
      hands: [
        [64, 26],
        [96, 26],
      ] as Pair,
    }
    return {
      dur: 4.5,
      floor: false,
      front: true,
      keys: [
        { t: 0, p: Y },
        { t: 0.22, p: Y },
        { t: 0.33, p: T },
        { t: 0.55, p: T },
        { t: 0.66, p: W },
        { t: 0.88, p: W },
      ],
    }
  })(),
  l2: {
    dur: 3,
    keys: breathe(
      { hip: [60, 98], torso: 80, hands: both([118, 84]), feet: both([22, 92]), elbow: [1, 1] },
      { hip: [60, 98], torso: 77, hands: both([118, 80]), feet: both([22, 89]), elbow: [1, 1] },
    ),
  },
  l3: {
    dur: 3,
    tempo: [2, 1],
    handBag: true,
    keys: rep(
      {
        hip: [60, 64],
        torso: 65,
        hands: both([76, 66]),
        feet: [
          [57, FL],
          [63, FL],
        ],
      },
      {
        hip: [60, 64],
        torso: 65,
        hands: both([89, 81]),
        feet: [
          [57, FL],
          [63, FL],
        ],
      },
    ),
  },
  l4: {
    dur: 3,
    tempo: [2, 1],
    props: TABLE,
    keys: rep(
      { hip: [100, 82], torso: -66, head: 5, hands: both([68, 62]), feet: both([126, FL]) },
      { hip: [100, 96], torso: -76, head: 10, hands: both([68, 62]), feet: both([126, FL]) },
    ),
  },
  l5: {
    dur: 3,
    tempo: [2, 1],
    props: TABLE,
    keys: rep(
      { ...lineL([139, 100], 24), head: 5, hands: both([70, 61]), feet: both([139, 100]) },
      { ...lineL([139, 100], 6), head: 10, hands: both([70, 61]), feet: both([139, 100]) },
    ),
  },
  l6: { dur: 3, floor: false, props: BAR, keys: breathe(HANG(72), HANG(68)) },
  l7: {
    dur: 6,
    tempo: [5, 1],
    floor: false,
    props: BAR,
    keys: [
      { t: 0, p: PULL_TOP },
      { t: 0.8, p: PULL_BOT },
      { t: 0.86, p: PULL_BOT },
      { t: 1, p: PULL_TOP },
    ],
  },
  l8: { dur: 3, tempo: [2, 1], floor: false, props: BAR, keys: rep(PULL_TOP, PULL_BOT) },
  l9: {
    dur: 3,
    tempo: [2, 1],
    floor: false,
    props: BAR,
    backBag: true,
    keys: rep(PULL_TOP, PULL_BOT),
  },

  // Jambes
  g1: {
    dur: 3,
    tempo: [2, 1],
    props: POLE(110),
    keys: rep(stand(86, { hands: both([108, 50]) }), {
      hip: [72, 84],
      torso: 30,
      hands: both([108, 64]),
      feet: [
        [84, FL],
        [88, FL],
      ],
    }),
  },
  g2: { dur: 3, tempo: [2, 1], keys: rep(stand(70), SQUAT_BOT) },
  g3: {
    dur: 6,
    tempo: [2, 1],
    keys: [
      { t: 0, p: stand(72) },
      { t: 0.12, p: stepMid(1) },
      { t: 0.3, p: lunge(1) },
      { t: 0.36, p: lunge(1) },
      { t: 0.44, p: stepMid(1) },
      { t: 0.5, p: stand(72) },
      { t: 0.62, p: stepMid(0) },
      { t: 0.8, p: lunge(0) },
      { t: 0.86, p: lunge(0) },
      { t: 0.94, p: stepMid(0) },
    ],
  },
  g4: {
    dur: 3,
    tempo: [2, 1],
    props: CHAIR_LEFT,
    keys: rep(
      {
        hip: [76, 65],
        torso: 5,
        hands: both([80, 62]),
        feet: [
          [40, 76],
          [90, FL],
        ],
      },
      {
        hip: [70, 82],
        torso: 12,
        hands: both([78, 80]),
        feet: [
          [40, 76],
          [90, FL],
        ],
      },
    ),
  },
  g5: {
    dur: 2,
    tempo: [1, 1],
    keys: [
      { t: 0, p: stand(70) },
      { t: 0.32, p: { ...SQUAT_BOT, torso: 35, hands: both([44, 76]) } },
      {
        t: 0.5,
        p: {
          hip: [70, 50],
          torso: 0,
          hands: [
            [70, 0],
            [74, 0],
          ],
          feet: [
            [68, 88],
            [72, 88],
          ],
        },
      },
      { t: 0.66, p: { ...stand(70), hip: [66, 72], torso: 15, hands: both([96, 56]) } },
      { t: 0.85, p: stand(70) },
    ],
  },
  g6: {
    dur: 2.4,
    tempo: [1.2, 1.2],
    keys: [
      { t: 0, p: lunge(1, 78) },
      {
        t: 0.25,
        p: {
          hip: [78, 58],
          torso: 0,
          hands: both([80, 56]),
          feet: [
            [70, 92],
            [86, 92],
          ],
        },
      },
      { t: 0.5, p: lunge(0, 78) },
      {
        t: 0.75,
        p: {
          hip: [78, 58],
          torso: 0,
          hands: both([80, 56]),
          feet: [
            [86, 92],
            [70, 92],
          ],
        },
      },
    ],
  },
  g7: {
    dur: 3,
    tempo: [2, 1],
    props: POLE(98),
    keys: rep(
      {
        hip: [70, 63],
        torso: 0,
        hands: both([96, 48]),
        feet: [
          [70, FL],
          [84, 96],
        ],
      },
      {
        hip: [58, 85],
        torso: 38,
        hands: both([96, 66]),
        feet: [
          [70, FL],
          [96, 82],
        ],
      },
    ),
  },
  g8: {
    dur: 3,
    tempo: [2, 1],
    keys: rep(
      {
        hip: [70, 63],
        torso: 0,
        hands: both([94, 46]),
        feet: [
          [70, FL],
          [84, 96],
        ],
      },
      {
        hip: [58, 85],
        torso: 38,
        hands: both([104, 58]),
        feet: [
          [70, FL],
          [96, 82],
        ],
      },
    ),
  },

  // Gainage
  c1: { dur: 3, keys: breathe(kneel(44, 17.5, both([106, FL])), kneel(44, 19, both([106, FL]))) },
  c2: { dur: 3, keys: breathe(plank(22, 13.4, both([104, FL])), plank(22, 14.6, both([104, FL]))) },
  c3: ((): AnimSpec => {
    const s = supine(96)
    const knee: Pair = [
      [115, 79],
      [115, 79],
    ]
    const start = { ...s, hands: both([66, 68]), feet: knee }
    const A = {
      ...s,
      hands: [
        [66, 68],
        [38, 94],
      ] as Pair,
      feet: [[134, 94], knee[1]] as Pair,
    }
    const B = {
      ...s,
      hands: [
        [38, 94],
        [66, 68],
      ] as Pair,
      feet: [knee[0], [134, 94]] as Pair,
    }
    return {
      dur: 6,
      tempo: [2, 1],
      keys: [
        { t: 0, p: start },
        { t: 0.3, p: A },
        { t: 0.38, p: A },
        { t: 0.5, p: start },
        { t: 0.8, p: B },
        { t: 0.88, p: B },
      ],
    }
  })(),
  c4: ((): AnimSpec => {
    const base = plank(24, 16, [
      [90, 46],
      [104, FL],
    ])
    return {
      dur: 3,
      keys: breathe(base, {
        ...plank(24, 13.5, [
          [89, 50],
          [104, FL],
        ]),
      }),
    }
  })(),
  c5: {
    dur: 3,
    keys: breathe(
      { hip: [96, 99], torso: -65, head: 15, hands: both([110, 82]), feet: both([112, 84]) },
      { hip: [96, 99], torso: -62, head: 15, hands: both([111, 80]), feet: both([113, 82]) },
    ),
  },
  c6: {
    dur: 3,
    keys: breathe(
      { hip: [96, 99], torso: -72, head: 12, hands: both([38, 84]), feet: both([132, 88]) },
      { hip: [96, 99], torso: -70, head: 12, hands: both([38, 81]), feet: both([132, 86]) },
    ),
  },
  c7: {
    dur: 3,
    tempo: [2, 1],
    keys: rep(
      { ...supine(92), hands: both([92, FL]), feet: both([94, 61]) },
      { ...supine(92), hands: both([92, FL]), feet: both([130, 94]) },
    ),
  },
  c8: {
    dur: 3,
    props: CHAIR_MID,
    keys: breathe(
      { hip: [72, 78], torso: 0, hands: both([72, 78]), feet: both([90, 82]) },
      { hip: [72, 76], torso: -2, hands: both([72, 78]), feet: both([91, 79]) },
    ),
  },
  c9: {
    dur: 3,
    tempo: [2, 1],
    floor: false,
    props: BAR,
    keys: rep(
      { hip: [70, 74], torso: -4, hands: both([72, 10]), feet: both([88, 84]) },
      {
        hip: [68, 72],
        torso: 0,
        hands: both([72, 10]),
        feet: [
          [64, 108],
          [66, 108],
        ],
      },
    ),
  },

  // Échauffement
  w1: {
    dur: 1.2,
    front: true,
    keys: [
      { t: 0, p: JACK_IN },
      { t: 0.5, p: JACK_OUT },
    ],
  },
  w2: ((): AnimSpec => {
    const sh: Pt = [70, 33]
    const keys: Key[] = []
    for (let i = 0; i < 12; i++) {
      const a = 90 - i * 30
      keys.push({
        t: i / 12,
        p: stand(70, { hands: [circle(sh, 29, a + 40), circle(sh, 29, a)], elbow: [-1, -1] }),
      })
    }
    return { dur: 2.4, ease: 'linear', keys }
  })(),
  w3: { dur: 1.2, keys: loop(HIGH_KNEE(1), HIGH_KNEE(0)) },
  w4: { dur: 4, tempo: [3, 1], keys: rep(stand(70), SQUAT_BOT, 3, 1) },
  w5: ((): AnimSpec => {
    const keys: Key[] = []
    for (let i = 0; i < 8; i++) {
      const a = i * 45
      keys.push({
        t: i / 8,
        p: stand(70, {
          hands: [circle([90, 48], 3, a + 90), circle([94, 46], 3, a)],
          feet: [[67, FL], circle([82, 94], 3, -a)],
        }),
      })
    }
    return { dur: 2, ease: 'linear', keys }
  })(),
  w6: ((): AnimSpec => {
    const A = {
      ...lunge(1),
      hands: [
        [42, 56],
        [104, 46],
      ] as Pair,
    }
    const B = {
      ...lunge(1),
      hands: [
        [104, 46],
        [42, 56],
      ] as Pair,
    }
    return {
      dur: 4,
      keys: [
        { t: 0, p: stand(72) },
        { t: 0.25, p: lunge(1) },
        { t: 0.42, p: A },
        { t: 0.6, p: B },
        { t: 0.75, p: lunge(1) },
      ],
    }
  })(),
  w8: ((): AnimSpec => {
    const base = (dy: number, torso: number, head: number): Pose => ({
      hip: [60, 81 + dy],
      torso,
      head,
      hands: both([92, FL]),
      feet: both([41, 101]),
    })
    return {
      dur: 4,
      keys: [
        { t: 0, p: base(0, 75, 0) },
        { t: 0.2, p: base(-3, 71, 35) },
        { t: 0.4, p: base(-3, 71, 35) },
        { t: 0.6, p: base(2, 80, -25) },
        { t: 0.8, p: base(2, 80, -25) },
      ],
    }
  })(),

  // Défi cardio
  f1: ((): AnimSpec => {
    const h = both([90, FL]) as Pair
    const A = plank(24, 24, h, {
      feet: [
        [24, FL],
        [58, 99],
      ],
    })
    const B = plank(24, 24, h, {
      feet: [
        [58, 99],
        [24, FL],
      ],
    })
    return { dur: 0.8, ease: 'linear', keys: loop(A, B) }
  })(),
  f2: ((): AnimSpec => {
    const crouch: Pose = {
      hip: [64, 86],
      torso: 55,
      hands: both([92, FL]),
      feet: [
        [66, FL],
        [70, FL],
      ],
    }
    const jump: Pose = {
      hip: [70, 54],
      torso: 0,
      hands: [
        [68, 0],
        [74, 0],
      ],
      feet: [
        [68, 92],
        [72, 92],
      ],
    }
    return {
      dur: 3,
      keys: [
        { t: 0, p: stand(70) },
        { t: 0.18, p: crouch },
        { t: 0.34, p: plank(26, 24, both([92, FL])) },
        { t: 0.5, p: crouch },
        { t: 0.66, p: stand(70) },
        { t: 0.72, p: stand(70, { hip: [70, 60], hands: both([98, 26]) }) },
        { t: 0.8, p: jump },
        { t: 0.88, p: stand(70, { hip: [70, 61], hands: both([96, 34]) }) },
        { t: 0.95, p: stand(70) },
      ],
    }
  })(),
  f6: ((): AnimSpec => {
    const land = (dir: 1 | -1): Pose => ({
      hip: [80 + 14 * dir, 72],
      torso: 14 * dir,
      hands:
        dir === 1
          ? [
              [72, 62],
              [110, 52],
            ]
          : [
              [50, 52],
              [88, 62],
            ],
      feet:
        dir === 1
          ? [
              [80, 94],
              [96, FL],
            ]
          : [
              [64, FL],
              [80, 94],
            ],
      knee: [-1, 1],
    })
    const air: Pose = {
      hip: [80, 60],
      torso: 0,
      hands: [
        [70, 66],
        [90, 66],
      ],
      feet: [
        [74, 96],
        [86, 96],
      ],
      knee: [-1, 1],
    }
    return {
      dur: 1.4,
      front: true,
      keys: [
        { t: 0, p: land(1) },
        { t: 0.25, p: air },
        { t: 0.5, p: land(-1) },
        { t: 0.75, p: air },
      ],
    }
  })(),
}

// mêmes mouvements
SPECS.w7 = SPECS.p1
SPECS.f3 = { ...SPECS.w1, dur: 0.8 }
SPECS.f4 = { ...SPECS.w3, dur: 0.7 }
SPECS.f5 = { ...SPECS.g2, dur: 1.2 }

export const ANIMS: Record<string, AnimSpec> = SPECS

export const animFor = (id: string): AnimSpec | undefined => SPECS[id]

// ---------- démo en 3 temps : moments choisis à la main pour les mouvements en plusieurs parties
SPECS.p7.demo = [0, 0.3, 0.4]
SPECS.l1.demo = [0.1, 0.44, 0.77]
SPECS.l7.demo = [0, 0.4, 0.83]
SPECS.g3.demo = [0, 0.33, 0.44]
SPECS.g5.demo = [0, 0.32, 0.5]
SPECS.g6.demo = [0, 0.25, 0.5]
SPECS.c3.demo = [0, 0.34, 0.45]

// ---------- erreurs fréquentes : la pose « ✗ » est fabriquée à partir de la bonne pose

const deg = (r: number) => (r * 180) / Math.PI

/** Déplace la hanche en gardant l'épaule à peu près au même endroit (corps cassé à la hanche). */
function moveHip(p: Pose, dx: number, dy: number): Pose {
  const sh = shoulderOf(p)
  const hip: Pt = [p.hip[0] + dx, p.hip[1] + dy]
  return { ...p, hip, torso: deg(Math.atan2(sh[0] - hip[0], -(sh[1] - hip[1]))) }
}

/** Tout le corps monte ou descend (bras qui se plient quand on est suspendu ou en appui). */
const shift = (p: Pose, dy: number): Pose => ({ ...p, hip: [p.hip[0], p.hip[1] + dy] })

/** Corps qui se balance sous la barre : jambes en avant. */
const swing = (p: Pose): Pose => ({
  ...p,
  hip: [p.hip[0] - 5, p.hip[1]],
  torso: -12,
  feet: [
    [p.hip[0] + 22, p.hip[1] + 26],
    [p.hip[0] + 24, p.hip[1] + 26],
  ],
})

export interface ErrorPose {
  /** moment du cycle montré (bonne et mauvaise image) ; par défaut le « Milieu » de la démo */
  t?: number
  bad: (good: Pose, spec: AnimSpec) => Pose
}

const sag: ErrorPose = { bad: (p) => moveHip(p, 0, 6) }
const pike: ErrorPose = { bad: (p) => moveHip(p, -2, -10) }
const arch: ErrorPose = { bad: (p) => moveHip(p, 0, -6) }
const neck: ErrorPose = { bad: (p) => ({ ...p, head: (p.head ?? 0) - 40 }) }
const swingE: ErrorPose = { t: 0, bad: swing }
const halfDown: ErrorPose = { bad: (_, spec) => poseAt(spec, demoTimes(spec)[1] * 0.45) }
const lean: ErrorPose = { bad: (p) => ({ ...p, torso: p.torso + 28 }) }

/** Clé : `${id exo}:${id erreur}` (voir GUIDE dans data/exercises.ts). */
export const ERRORS: Record<string, ErrorPose> = {
  'p1:pike': { bad: (p) => moveHip(p, -9, -1) },
  'p2:sag': sag,
  'p3:pike': { bad: (p) => moveHip(p, -1, -8) },
  'p4:sag': { t: 0, bad: (p) => moveHip(p, 0, 7) },
  'p4:half': halfDown,
  'p5:sag': { t: 0, bad: (p) => moveHip(p, 0, 7) },
  'p6:pike': { t: 0, bad: (p) => moveHip(p, 0, -9) },
  'p7:sag': { t: 0, bad: (p) => moveHip(p, 0, 7) },
  'p8:nolean': { t: 0, bad: (p) => plank(4, 24, p.hands) },
  'l1:bent': {
    t: 0.1,
    bad: (p) => ({
      ...p,
      hands: [
        [68, 24],
        [92, 24],
      ],
    }),
  },
  'l2:neck': { t: 0, bad: neck.bad },
  'l3:upright': {
    bad: (p) => {
      const q = { ...p, torso: 22 }
      const sh = shoulderOf(q)
      return { ...q, hands: both([sh[0] + 4, sh[1] + 29]) }
    },
  },
  'l4:sag': { t: 0, bad: (p) => moveHip(p, 0, 8) },
  'l5:sag': { t: 0, bad: (p) => moveHip(p, 0, 8) },
  'l6:bent': { t: 0, bad: (p) => shift(p, -14) },
  'l7:swing': swingE,
  'l8:swing': { t: 0.66, bad: swing },
  'l8:half': { t: 0, bad: (p) => shift(p, 11) },
  'l9:swing': { t: 0.66, bad: swing },
  'g1:lean': lean,
  'g2:lean': lean,
  'g2:half': halfDown,
  'g3:kneefwd': {
    t: 0.33,
    bad: (p) => ({ ...p, feet: [p.feet[0], [p.feet[1][0] - 18, p.feet[1][1]]] }),
  },
  'g4:kneefwd': { bad: (p) => ({ ...p, feet: [p.feet[0], [p.feet[1][0] - 18, p.feet[1][1]]] }) },
  'g5:stiff': { t: 0.66, bad: (p) => ({ ...p, hip: [p.hip[0] + 4, 63], torso: 0 }) },
  'g6:lean': { t: 0, bad: (p) => ({ ...p, torso: p.torso + 30, hip: [p.hip[0] - 4, p.hip[1]] }) },
  'g7:half': halfDown,
  'g8:half': halfDown,
  'c1:pike': { t: 0, bad: (p) => moveHip(p, -1, -8) },
  'c2:sag': { t: 0, ...sag },
  'c2:pike': { t: 0, ...pike },
  'c3:arch': { t: 0, ...arch },
  'c4:sag': { t: 0, bad: (p) => moveHip(p, 0, 8) },
  'c5:arch': { t: 0, ...arch },
  'c6:arch': { t: 0, ...arch },
  'c7:arch': { bad: (p) => moveHip(p, 0, -7) },
  'c8:bent': { t: 0, bad: (p) => shift(p, 7) },
  'c9:swing': swingE,
}

/** Bonne et mauvaise pose d'une erreur fréquente. */
export function errorPoses(id: string, errId: string): { good: Pose; bad: Pose } | null {
  const spec = SPECS[id]
  const e = ERRORS[`${id}:${errId}`]
  if (!spec || !e) return null
  const good = poseAt(spec, e.t ?? demoTimes(spec)[1])
  return { good, bad: e.bad(good, spec) }
}
