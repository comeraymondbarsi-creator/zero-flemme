// Personnage articulé en 2D (vue de côté, tourné vers la droite).
// Une pose = position de la hanche, angle du buste, cibles des mains et des pieds.
// On calcule les angles de chaque os (cinématique inverse à 2 os), puis on produit des @keyframes CSS.

export type Pt = [number, number]
/** Sens de pliage d'un membre : 1 ou -1 (genou vers l'avant = 1, coude vers l'arrière = -1). */
export type Bend = 1 | -1

export const BONES = {
  TORSO: 30,
  NECK: 4,
  HEAD: 7,
  UARM: 16,
  FARM: 15,
  THIGH: 20,
  SHIN: 19,
  FOOT: 6,
} as const

export const VIEW = { W: 160, H: 110, FLOOR: 104 } as const

export interface Pose {
  hip: Pt
  /** angle du buste, en degrés, dans le sens horaire depuis la verticale (0 = debout, 90 = tête à droite) */
  torso: number
  /** inclinaison de la tête par rapport au buste */
  head?: number
  /** [main du fond, main de devant] */
  hands: [Pt, Pt]
  /** [cheville du fond, cheville de devant] */
  feet: [Pt, Pt]
  elbow?: [Bend, Bend]
  knee?: [Bend, Bend]
}

export interface Key {
  /** moment dans le cycle, de 0 à 1 */
  t: number
  p: Pose
}

/** Accessoires dessinés autour du personnage. */
export type Prop =
  | { t: 'rect'; x: number; y: number; w: number; h: number; r?: number }
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number }
  /** mur vertical (bord gauche en x) */
  | { t: 'wall'; x: number }
  /** lit ou canapé : dessus en y */
  | { t: 'bed'; x: number; y: number; w: number }
  /** chaise : assise en y, dossier à gauche */
  | { t: 'chair'; x: number; y: number; w: number }
  /** table : plateau en y */
  | { t: 'table'; x: number; y: number; w: number }
  /** barre de traction à la hauteur y */
  | { t: 'bar'; x1: number; x2: number; y: number }
  /** montant de porte, à partir de y */
  | { t: 'pole'; x: number; y: number }

/** Rectangle occupé par un accessoire : [x0, y0, x1, y1]. */
export function propBox(p: Prop): [number, number, number, number] {
  switch (p.t) {
    case 'rect':
      return [p.x, p.y, p.x + p.w, p.y + p.h]
    case 'line':
      return [
        Math.min(p.x1, p.x2) - 2,
        Math.min(p.y1, p.y2) - 2,
        Math.max(p.x1, p.x2) + 2,
        Math.max(p.y1, p.y2) + 2,
      ]
    case 'wall':
      return [p.x, 4, p.x + 8, VIEW.FLOOR]
    case 'bed':
    case 'table':
      return [p.x, p.y, p.x + p.w, VIEW.FLOOR]
    case 'chair':
      return [p.x, p.y - 28, p.x + p.w, VIEW.FLOOR]
    case 'bar':
      return [p.x1, p.y - 8, p.x2, p.y + 8]
    case 'pole':
      return [p.x - 3, p.y, p.x + 3, VIEW.FLOOR]
  }
}

export interface AnimSpec {
  /** durée d'un cycle (s) */
  dur: number
  keys: Key[]
  props?: Prop[]
  /** sol dessiné (par défaut oui) */
  floor?: boolean
  /** sac tenu dans la main de devant */
  handBag?: boolean
  /** sac sur le dos */
  backBag?: boolean
  /** métronome : [descente, montée] en secondes */
  tempo?: [number, number]
  /** 'linear' pour un mouvement continu (cercles de bras) */
  ease?: 'smooth' | 'linear'
  /** moments (0..1) des 3 images de la démo : Départ, Milieu, Retour */
  demo?: [number, number, number]
  /** vu de face (ou de dessus) : pas d'œil, pieds tournés vers l'extérieur */
  front?: boolean
}

/** Moments des images « Départ / Milieu / Retour » de la démo. */
export function demoTimes(spec: AnimSpec): [number, number, number] {
  if (spec.demo) return spec.demo
  if (!spec.tempo) return [0, 0.25, 0.5]
  const m = spec.tempo[0] / (spec.tempo[0] + spec.tempo[1])
  return [0, m, m + (1 - m) / 2]
}

/** Angles calculés pour dessiner une image. */
export interface Frame {
  x: number
  y: number
  /** rotation du buste (racine) */
  r: number
  neck: number
  uaF: number
  faF: number
  uaN: number
  faN: number
  thF: number
  shF: number
  thN: number
  shN: number
}

export const JOINTS = ['neck', 'uaF', 'faF', 'uaN', 'faN', 'thF', 'shF', 'thN', 'shN'] as const

const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

/** Angle « os » : rotation qui amène le vecteur (0, 1) dans la direction (dx, dy). */
export const boneAngle = (dx: number, dy: number) => deg(Math.atan2(-dx, dy))

/** Cinématique inverse à 2 os : renvoie le coude (ou genou) et l'extrémité atteinte. */
export function ik2(base: Pt, target: Pt, a: number, b: number, bend: Bend): { mid: Pt; end: Pt } {
  let dx = target[0] - base[0]
  let dy = target[1] - base[1]
  let d = Math.hypot(dx, dy)
  if (d < 1e-6) {
    dx = 0
    dy = 1
    d = 1e-6
  }
  const ux = dx / d
  const uy = dy / d
  const dd = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, d))
  const cosA = Math.min(1, Math.max(-1, (a * a + dd * dd - b * b) / (2 * a * dd)))
  const sinA = Math.sqrt(1 - cosA * cosA)
  // perpendiculaire (uy, -ux)
  const mx = base[0] + a * (cosA * ux + bend * sinA * uy)
  const my = base[1] + a * (cosA * uy - bend * sinA * ux)
  return { mid: [mx, my], end: [base[0] + dd * ux, base[1] + dd * uy] }
}

export const shoulderOf = (p: Pose): Pt => [
  p.hip[0] + BONES.TORSO * Math.sin(rad(p.torso)),
  p.hip[1] - BONES.TORSO * Math.cos(rad(p.torso)),
]

/** Pose -> angles relatifs de chaque articulation. */
export function solve(p: Pose): Frame {
  const { UARM, FARM, THIGH, SHIN } = BONES
  const sh = shoulderOf(p)
  const elbow = p.elbow ?? [-1, -1]
  const knee = p.knee ?? [1, 1]
  const limb = (base: Pt, target: Pt, a: number, b: number, bend: Bend, parent: number) => {
    const { mid, end } = ik2(base, target, a, b, bend)
    const w1 = boneAngle(mid[0] - base[0], mid[1] - base[1])
    const w2 = boneAngle(end[0] - mid[0], end[1] - mid[1])
    return [w1 - parent, w2 - w1]
  }
  const [uaF, faF] = limb(sh, p.hands[0], UARM, FARM, elbow[0], p.torso)
  const [uaN, faN] = limb(sh, p.hands[1], UARM, FARM, elbow[1], p.torso)
  const [thF, shF] = limb(p.hip, p.feet[0], THIGH, SHIN, knee[0], p.torso)
  const [thN, shN] = limb(p.hip, p.feet[1], THIGH, SHIN, knee[1], p.torso)
  return {
    x: p.hip[0],
    y: p.hip[1],
    r: p.torso,
    neck: p.head ?? 0,
    uaF,
    faF,
    uaN,
    faN,
    thF,
    shF,
    thN,
    shN,
  }
}

/** Positions des articulations à partir des angles (pour les tests et le contrôle). */
export function fk(f: Frame) {
  const { TORSO, UARM, FARM, THIGH, SHIN } = BONES
  const hip: Pt = [f.x, f.y]
  const dir = (w: number): Pt => [-Math.sin(rad(w)), Math.cos(rad(w))]
  const add = (a: Pt, w: number, l: number): Pt => {
    const d = dir(w)
    return [a[0] + d[0] * l, a[1] + d[1] * l]
  }
  const sh = add(hip, f.r + 180, TORSO)
  const chain = (base: Pt, w1: number, w2: number, a: number, b: number) => {
    const mid = add(base, w1, a)
    return { mid, end: add(mid, w1 + w2, b) }
  }
  return {
    hip,
    sh,
    armF: chain(sh, f.r + f.uaF, f.faF, UARM, FARM),
    armN: chain(sh, f.r + f.uaN, f.faN, UARM, FARM),
    legF: chain(hip, f.r + f.thF, f.shF, THIGH, SHIN),
    legN: chain(hip, f.r + f.thN, f.shN, THIGH, SHIN),
  }
}

export type JointName = 'head' | 'shoulder' | 'elbow' | 'hand' | 'hip' | 'knee' | 'ankle'

/** Positions des articulations (côté devant) d'une pose, pour dessiner les repères. */
export function jointsOf(p: Pose): Record<JointName, Pt> {
  const f = solve(p)
  const j = fk(f)
  const a = rad(f.r + (p.head ?? 0))
  const hd = BONES.NECK + BONES.HEAD
  return {
    head: [j.sh[0] + hd * Math.sin(a), j.sh[1] - hd * Math.cos(a)],
    shoulder: j.sh,
    elbow: j.armN.mid,
    hand: j.armN.end,
    hip: j.hip,
    knee: j.legN.mid,
    ankle: j.legN.end,
  }
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const lerpP = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]

export function interp(a: Pose, b: Pose, k: number): Pose {
  return {
    hip: lerpP(a.hip, b.hip, k),
    torso: lerp(a.torso, b.torso, k),
    head: lerp(a.head ?? 0, b.head ?? 0, k),
    hands: [lerpP(a.hands[0], b.hands[0], k), lerpP(a.hands[1], b.hands[1], k)],
    feet: [lerpP(a.feet[0], b.feet[0], k), lerpP(a.feet[1], b.feet[1], k)],
    elbow: k < 0.5 ? a.elbow : b.elbow,
    knee: k < 0.5 ? a.knee : b.knee,
  }
}

const smooth = (u: number) => u * u * (3 - 2 * u)

/** Pose au moment t (0..1) du cycle, la boucle revient à la première clé. */
export function poseAt(spec: AnimSpec, t: number): Pose {
  const keys = [...spec.keys].sort((a, b) => a.t - b.t)
  if (keys[0].t > 0) keys.unshift({ t: 0, p: keys[keys.length - 1].p })
  if (keys[keys.length - 1].t < 1) keys.push({ t: 1, p: keys[0].p })
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i]
    const b = keys[i + 1]
    if (t >= a.t && t <= b.t) {
      const u = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0
      return interp(a.p, b.p, spec.ease === 'linear' ? u : smooth(u))
    }
  }
  return keys[0].p
}

const unwrap = (prev: number, cur: number) => {
  let c = cur
  while (c - prev > 180) c -= 360
  while (c - prev < -180) c += 360
  return c
}

/** Images du cycle (n + 1, la dernière = la première), angles « déroulés » pour éviter les tours complets. */
export function sample(spec: AnimSpec, n = framesFor(spec)): Frame[] {
  const out: Frame[] = []
  for (let i = 0; i <= n; i++) {
    const f = solve(poseAt(spec, i / n))
    if (out.length) {
      const prev = out[out.length - 1]
      f.r = unwrap(prev.r, f.r)
      for (const j of JOINTS) f[j] = unwrap(prev[j], f[j])
    } else {
      f.r = unwrap(0, f.r)
      for (const j of JOINTS) f[j] = unwrap(0, f[j])
    }
    out.push(f)
  }
  return out
}

/** Cadre (viewBox) serré autour du mouvement et des accessoires, au format 160 × 110. */
export function fitBox(spec: AnimSpec): [number, number, number, number] {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  const add = (p: Pt, r = 0) => {
    x0 = Math.min(x0, p[0] - r)
    y0 = Math.min(y0, p[1] - r)
    x1 = Math.max(x1, p[0] + r)
    y1 = Math.max(y1, p[1] + r)
  }
  for (const f of sample(spec, 24)) {
    const j = fk(f)
    add(j.hip, 4)
    add(j.sh, BONES.NECK + 2 * BONES.HEAD + 2)
    for (const l of [j.armF, j.armN, j.legF, j.legN]) {
      add(l.mid, 4)
      add(l.end, BONES.FOOT + 3)
    }
  }
  for (const p of spec.props ?? []) {
    const b = propBox(p)
    add([b[0], b[1]])
    add([b[2], b[3]])
  }
  if (spec.floor !== false) add([x0, VIEW.FLOOR + 2])
  const pad = 5
  let w = x1 - x0 + 2 * pad
  let h = y1 - y0 + 2 * pad
  const ratio = VIEW.W / VIEW.H
  if (w / h > ratio) h = w / ratio
  else w = h * ratio
  // jamais plus petit que 60 % du cadre d'origine (sinon le personnage paraît énorme)
  if (w < VIEW.W * 0.6) {
    w = VIEW.W * 0.6
    h = w / ratio
  }
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  // le sol reste en bas : on cale le bas du cadre juste sous le sol quand il y en a un
  let top = cy - h / 2
  if (spec.floor !== false) top = Math.min(top, VIEW.FLOOR + 6 - h)
  return [r2(cx - w / 2), r2(top), r2(w), r2(h)]
}

export const framesFor = (spec: AnimSpec) => Math.max(16, Math.min(60, Math.round(spec.dur * 12)))

const r2 = (v: number) => Math.round(v * 100) / 100

export const rootTransform = (f: Frame) =>
  `translate(${r2(f.x)}px,${r2(f.y)}px) rotate(${r2(f.r)}deg)`
export const jointTransform = (v: number) => `rotate(${r2(v)}deg)`

/** CSS de l'animation : un @keyframes par articulation, préfixé par la classe de l'exercice. */
export function keyframesCss(cls: string, spec: AnimSpec): string {
  const frames = sample(spec)
  const n = frames.length - 1
  const pct = (i: number) => `${r2((i / n) * 100)}%`
  // on ne garde que les images utiles (supprime les valeurs identiques en ligne droite)
  const block = (name: string, val: (f: Frame) => string) => {
    const vals = frames.map(val)
    const kept = vals
      .map((v, i) => ({ v, i }))
      .filter(({ v, i }) => i === 0 || i === n || v !== vals[i - 1] || v !== vals[i + 1])
    return `@keyframes ${cls}-${name}{${kept.map(({ v, i }) => `${pct(i)}{transform:${v}}`).join('')}}`
  }
  // --zf-speed : 1 = vitesse normale, 2 = ralenti (deux fois plus lent)
  const anim = (name: string) =>
    `.${cls}.anim .j-${name}{animation-name:${cls}-${name};animation-duration:calc(${spec.dur}s * var(--zf-speed, 1))}`
  let css = block('root', rootTransform) + anim('root')
  for (const j of JOINTS) {
    css += block(j, (f) => jointTransform(f[j])) + anim(j)
  }
  return css
}
