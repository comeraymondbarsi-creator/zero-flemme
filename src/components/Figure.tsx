import { memo, useId, useMemo, type CSSProperties } from 'react'
import { ANIMS } from '../anim/poses'
import {
  BONES,
  fitBox,
  jointsOf,
  jointTransform,
  keyframesCss,
  poseAt,
  rootTransform,
  solve,
  VIEW,
  type Frame,
  type JointName,
  type Pose,
  type Prop,
  type Pt,
} from '../anim/rig'
import { GUIDE, X, type Cue, type Muscle } from '../data/exercises'
import { useReducedMotion } from './hooks'

const { TORSO, NECK, HEAD, UARM, FARM, THIGH, SHIN, FOOT } = BONES

/** Épaisseur des membres (unités du dessin). */
const W = { thigh: 10, shin: 8.5, uarm: 8, farm: 7, foot: 5.5, hand: 3.4 } as const
/** Liseré autour des membres de devant, pour les détacher du reste. */
const HALO = 3

/** Quels repères montrer : Départ (flèches + lignes), Milieu (lignes + angles), Retour (flèches inversées). */
export type CuePhase = 'start' | 'mid' | 'back' | 'all'

interface Props {
  id: string
  /** image fixe (position « en bas », la plus parlante) */
  still?: boolean
  /** force l'animation même si « réduire les animations » est activé */
  play?: boolean
  /** image fixe à ce moment du cycle (0 à 1) */
  at?: number
  /** image fixe d'une pose donnée (erreurs fréquentes) */
  pose?: Pose
  /** repères dessinés (seulement sur une image fixe) */
  cues?: CuePhase
  /** 1 = vitesse normale, 2 = ralenti */
  speed?: number
  /** animation en pause */
  paused?: boolean
  className?: string
  label?: string
}

// ---------- accessoires

function PropShape({ p }: { p: Prop }) {
  const F = VIEW.FLOOR
  switch (p.t) {
    case 'rect':
      return <rect className="fp" x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r ?? 2} />
    case 'line':
      return <line className="fpl" x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} />
    case 'wall':
      return (
        <g>
          <rect className="fp" x={p.x} y={4} width={8} height={F - 4} />
          {[20, 40, 60, 80].map((y) => (
            <line key={y} className="fpd" x1={p.x} x2={p.x + 8} y1={y} y2={y} />
          ))}
        </g>
      )
    case 'bed':
      return (
        <g>
          <rect className="fpd" x={p.x} y={p.y + 5} width={p.w} height={F - p.y - 5} rx={2} />
          <rect className="fp" x={p.x - 1} y={p.y} width={p.w + 2} height={8} rx={4} />
        </g>
      )
    case 'chair':
      return (
        <g>
          <rect className="fpd" x={p.x} y={p.y - 26} width={3.5} height={26} rx={1.5} />
          <rect className="fpd" x={p.x + 1} y={p.y + 3} width={2.8} height={F - p.y - 3} />
          <rect className="fpd" x={p.x + p.w - 3.8} y={p.y + 3} width={2.8} height={F - p.y - 3} />
          <rect className="fp" x={p.x} y={p.y} width={p.w} height={4} rx={1.5} />
        </g>
      )
    case 'table':
      return (
        <g>
          <rect className="fpd" x={p.x + 3} y={p.y + 4} width={3.2} height={F - p.y - 4} />
          <rect className="fpd" x={p.x + p.w - 6} y={p.y + 4} width={3.2} height={F - p.y - 4} />
          <rect className="fp" x={p.x} y={p.y} width={p.w} height={5} rx={1.5} />
        </g>
      )
    case 'bar':
      return (
        <g>
          <rect className="fp" x={p.x1 - 2} y={p.y - 8} width={4} height={16} rx={1.5} />
          <rect className="fp" x={p.x2 - 2} y={p.y - 8} width={4} height={16} rx={1.5} />
          <line className="fbar" x1={p.x1} x2={p.x2} y1={p.y} y2={p.y} />
        </g>
      )
    case 'pole':
      return <rect className="fp" x={p.x - 2} y={p.y} width={4} height={F - p.y} rx={1.5} />
  }
}

// ---------- membres

const has = (m: Muscle[], ...ks: Muscle[]) => ks.some((k) => m.includes(k))

function Limb({ len, w, near, hot }: { len: number; w: number; near: boolean; hot: boolean }) {
  return (
    <>
      {near && <line className="fhalo" x1={0} y1={0} x2={0} y2={len} strokeWidth={w + HALO} />}
      <line
        className={hot ? (near ? 'fmus' : 'fmusf') : near ? 'fnear' : 'ffar'}
        x1={0}
        y1={0}
        x2={0}
        y2={len}
        strokeWidth={w}
      />
    </>
  )
}

function Leg({ s, f, m, front }: { s: 'F' | 'N'; f: Frame; m: Muscle[]; front?: boolean }) {
  const near = s === 'N'
  const toe = front && !near ? -(FOOT + 1.5) : FOOT + 1.5
  const cls = near ? 'fnear' : 'ffar'
  return (
    <g className={`j j-th${s}`} style={{ transform: jointTransform(f[`th${s}`]) }}>
      <Limb len={THIGH} w={W.thigh} near={near} hot={has(m, 'quads', 'glutes')} />
      <g transform={`translate(0 ${THIGH})`}>
        <g className={`j j-sh${s}`} style={{ transform: jointTransform(f[`sh${s}`]) }}>
          <Limb len={SHIN} w={W.shin} near={near} hot={has(m, 'calves')} />
          {near && (
            <line
              className="fhalo"
              x1={0}
              y1={SHIN}
              x2={toe}
              y2={SHIN + 0.5}
              strokeWidth={W.foot + HALO}
            />
          )}
          <line className={cls} x1={0} y1={SHIN} x2={toe} y2={SHIN + 0.5} strokeWidth={W.foot} />
        </g>
      </g>
    </g>
  )
}

function Arm({ s, f, m, bag }: { s: 'F' | 'N'; f: Frame; m: Muscle[]; bag?: boolean }) {
  const near = s === 'N'
  return (
    <g transform={`translate(0 ${-TORSO})`}>
      <g className={`j j-ua${s}`} style={{ transform: jointTransform(f[`ua${s}`]) }}>
        <Limb len={UARM} w={W.uarm} near={near} hot={has(m, 'triceps', 'biceps')} />
        {has(m, 'shoulders') && (
          <circle className={near ? 'fmusfill' : 'fmusfillf'} cx={0} cy={1.5} r={4.6} />
        )}
        <g transform={`translate(0 ${UARM})`}>
          <g className={`j j-fa${s}`} style={{ transform: jointTransform(f[`fa${s}`]) }}>
            <Limb len={FARM} w={W.farm} near={near} hot={false} />
            <circle className={near ? 'fnearfill' : 'ffarfill'} cx={0} cy={FARM} r={W.hand} />
            {bag && (
              <g>
                <rect className="fbag" x={-6} y={FARM + 2} width={12} height={13} rx={3.5} />
                <line className="fbagl" x1={-3} x2={3} y1={FARM + 7} y2={FARM + 7} />
              </g>
            )}
          </g>
        </g>
      </g>
    </g>
  )
}

/** Buste avec du volume : poitrine devant (+x), dos derrière (-x), hanche en (0, 0). */
const TORSO_PATH =
  'M -6.5 3 C -8.2 -8, -8.6 -20, -7.6 -27.5 C -6.6 -34.5, 6.8 -34.5, 8.6 -27 C 9.2 -20, 7.6 -8, 6.6 3 C 3 6.2, -3 6.2, -6.5 3 Z'

function Torso({ m, clip }: { m: Muscle[]; clip: string }) {
  const zones: [Muscle[], number, number, number, number][] = [
    [['chest'], 0, -31, 11, 13],
    [['abs', 'obliques'], 0, -17, 11, 23],
    [['back'], -11, -31, 11, 22],
    [['glutes'], -11, -7, 11, 13],
  ]
  return (
    <>
      <path className="fhalo" d={TORSO_PATH} strokeWidth={HALO} />
      <path className="fbody" d={TORSO_PATH} />
      <g clipPath={`url(#${clip})`}>
        {zones.map(
          ([ks, x, y, w, h], i) =>
            has(m, ...ks) && <rect key={i} className="fmusfill" x={x} y={y} width={w} height={h} />,
        )}
      </g>
    </>
  )
}

// ---------- repères

const DIRS: Record<'up' | 'down' | 'fwd' | 'back', Pt> = {
  up: [0, -1],
  down: [0, 1],
  fwd: [1, 0],
  back: [-1, 0],
}
const FLIP = { up: 'down', down: 'up', fwd: 'back', back: 'fwd' } as const

/** Pour un angle : les deux articulations voisines. */
const ANGLE_ENDS: Partial<Record<JointName, [JointName, JointName]>> = {
  elbow: ['shoulder', 'hand'],
  knee: ['hip', 'ankle'],
  hip: ['shoulder', 'knee'],
  shoulder: ['hip', 'elbow'],
}

/** Texte d'un repère : 2 lignes max, toujours dans le cadre. */
function CueText({
  x,
  y,
  text,
  anchor,
  box,
}: {
  x: number
  y: number
  text: string
  anchor: 'start' | 'middle' | 'end'
  box: [number, number, number, number]
}) {
  let lines = [text]
  if (text.length > 12 && text.includes(' ')) {
    const mid = text.length / 2
    let cut = -1
    for (let i = 0; i < text.length; i++)
      if (text[i] === ' ' && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i
    lines = [text.slice(0, cut), text.slice(cut + 1)]
  }
  const w = Math.max(...lines.map((l) => l.length)) * 4.9
  let left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2
  left = Math.min(Math.max(left, box[0] + 2), box[0] + box[2] - 2 - w)
  const top = Math.max(y - (lines.length - 1) * 9, box[1] + 9)
  return (
    <text x={left} y={top} textAnchor="start" className="fcue-txt">
      {lines.map((l, i) => (
        <tspan key={i} x={left} dy={i ? 9 : 0}>
          {l}
        </tspan>
      ))}
    </text>
  )
}

function CueMarks({
  cues,
  j,
  phase,
  hold,
  box,
}: {
  cues: Cue[]
  j: Record<JointName, Pt>
  phase: CuePhase
  /** gainage tenu : les flèches ne s'inversent pas */
  hold: boolean
  box: [number, number, number, number]
}) {
  const cx = box[0] + box[2] / 2
  const hasAngle = cues.some((c) => c.k === 'angle')
  const out = []
  let k = 0
  for (const c of cues) {
    if (c.k === 'line') {
      const a = j[c.from]
      const b = j[c.to]
      const dx = b[0] - a[0]
      const dy = b[1] - a[1]
      const ext = 0.12
      const p0: Pt = [a[0] - dx * ext, a[1] - dy * ext]
      const p1: Pt = [b[0] + dx * ext, b[1] + dy * ext]
      // texte au tiers de la ligne (loin de la tête, où vont souvent les flèches)
      const mid: Pt = [a[0] + dx * 0.38, a[1] + dy * 0.38]
      // au « Milieu », l'angle a la priorité : la ligne reste, sans texte
      const showText = !(phase === 'mid' && hasAngle)
      out.push(
        <g key={k++} className="fcue">
          <line x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} className="fcue-line" />
          {showText && (
            <CueText x={mid[0]} y={mid[1] - 7} text={c.label} anchor="middle" box={box} />
          )}
        </g>,
      )
    } else if (c.k === 'arrow' && (hold || phase !== 'mid')) {
      const rev = phase === 'back' && !hold
      if (rev && !c.back) continue
      const text = (rev ? c.back : c.label) ?? ''
      const dir = DIRS[rev ? FLIP[c.dir] : c.dir]
      const o = j[c.at]
      // la flèche se met du côté où il reste de la place
      const left = dir[0] === 0 && o[0] > cx
      const side: Pt = dir[0] === 0 ? [left ? -12 : 12, 0] : [0, -12]
      const s0: Pt = [o[0] + side[0], o[1] + side[1]]
      const s1: Pt = [s0[0] + dir[0] * 15, s0[1] + dir[1] * 15]
      const n: Pt = [-dir[1], dir[0]]
      const head = [
        [s1[0] + dir[0] * 4, s1[1] + dir[1] * 4],
        [s1[0] + n[0] * 3.5, s1[1] + n[1] * 3.5],
        [s1[0] - n[0] * 3.5, s1[1] - n[1] * 3.5],
      ]
        .map((p) => p.join(','))
        .join(' ')
      out.push(
        <g key={k++} className="fcue">
          <line x1={s0[0]} y1={s0[1]} x2={s1[0]} y2={s1[1]} className="fcue-arrow" />
          <polygon points={head} className="fcue-head" />
          <CueText
            x={(s0[0] + s1[0]) / 2 + (dir[0] === 0 ? (left ? -5 : 5) : 0)}
            y={(s0[1] + s1[1]) / 2 + (dir[0] === 0 ? 3 : -6)}
            text={text}
            anchor={dir[0] === 0 ? (left ? 'end' : 'start') : 'middle'}
            box={box}
          />
        </g>,
      )
    } else if (c.k === 'angle' && (phase === 'mid' || phase === 'all')) {
      const ends = ANGLE_ENDS[c.at]
      if (!ends) continue
      const o = j[c.at]
      const a = Math.atan2(j[ends[0]][1] - o[1], j[ends[0]][0] - o[0])
      const b = Math.atan2(j[ends[1]][1] - o[1], j[ends[1]][0] - o[0])
      let d = b - a
      while (d > Math.PI) d -= 2 * Math.PI
      while (d < -Math.PI) d += 2 * Math.PI
      const r = 8
      const pA: Pt = [o[0] + r * Math.cos(a), o[1] + r * Math.sin(a)]
      const pB: Pt = [o[0] + r * Math.cos(a + d), o[1] + r * Math.sin(a + d)]
      const mid = a + d / 2
      out.push(
        <g key={k++} className="fcue">
          <path
            d={`M ${pA[0]} ${pA[1]} A ${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${pB[0]} ${pB[1]}`}
            className="fcue-arc"
          />
          <CueText
            x={o[0] - Math.cos(mid) * 13}
            y={o[1] - Math.sin(mid) * 13 + 3}
            text={c.label}
            anchor="middle"
            box={box}
          />
        </g>,
      )
    }
  }
  return <g aria-hidden="true">{out}</g>
}

/** Petit personnage SVG qui montre le mouvement (animé en CSS). */
export const Figure = memo(function Figure({
  id,
  still: still0,
  play,
  className,
  label,
  at,
  pose,
  cues,
  speed = 1,
  paused,
}: Props) {
  const reduced = useReducedMotion()
  const uid = useId().replace(/:/g, '')
  const still = still0 || at !== undefined || !!pose || (reduced && !play)
  const spec = ANIMS[id]
  const cls = `zf-${id}`
  const muscles = GUIDE[id]?.muscles ?? []
  const css = useMemo(() => (spec && !still ? keyframesCss(cls, spec) : ''), [cls, spec, still])
  // image fixe : la position « en bas » (la plus parlante), un moment donné, ou une pose donnée
  const shown = useMemo(() => {
    if (!spec) return null
    if (pose) return pose
    const t = spec.tempo ? spec.tempo[0] / (spec.tempo[0] + spec.tempo[1]) : 0
    return poseAt(spec, at ?? (still ? t : 0))
  }, [spec, still, at, pose])
  const f = useMemo(() => (shown ? solve(shown) : null), [shown])
  const box = useMemo(() => (spec ? fitBox(spec) : null), [spec])
  const joints = useMemo(
    () => (cues && still && shown ? jointsOf(shown) : null),
    [cues, still, shown],
  )
  if (!spec || !f || !box) return null
  const clip = `ft-${uid}`
  const style = speed !== 1 ? ({ '--zf-speed': speed } as CSSProperties) : undefined
  return (
    <svg
      viewBox={box.join(' ')}
      className={`figure ${cls}${still ? ' still' : ' anim'}${paused ? ' paused' : ''}${className ? ` ${className}` : ''}`}
      style={style}
      role="img"
      aria-label={label ?? 'Animation du mouvement'}
    >
      {css && <style>{css}</style>}
      <defs>
        <clipPath id={clip}>
          <path d={TORSO_PATH} />
        </clipPath>
      </defs>
      {spec.floor !== false && (
        <g>
          <rect
            className="ffloor"
            x={box[0]}
            y={VIEW.FLOOR}
            width={box[2]}
            height={Math.max(0, box[1] + box[3] - VIEW.FLOOR)}
          />
          <line
            className="ffloorl"
            x1={box[0]}
            x2={box[0] + box[2]}
            y1={VIEW.FLOOR}
            y2={VIEW.FLOOR}
          />
        </g>
      )}
      {spec.props?.map((p, i) => (
        <PropShape key={i} p={p} />
      ))}
      <g className="j j-root" style={{ transform: rootTransform(f) }}>
        <g className="far">
          <Leg s="F" f={f} m={muscles} front={spec.front} />
          <Arm s="F" f={f} m={muscles} />
        </g>
        <line
          className="fhalo"
          x1={0}
          y1={-TORSO}
          x2={0}
          y2={-TORSO - NECK - 2}
          strokeWidth={6 + HALO}
        />
        <line className="fbodyl" x1={0} y1={-TORSO} x2={0} y2={-TORSO - NECK - 2} strokeWidth={6} />
        <Torso m={muscles} clip={clip} />
        {spec.backBag && (
          <g>
            <rect className="fbag" x={-16} y={-TORSO + 1} width={10} height={19} rx={3.5} />
            <line className="fbagl" x1={-14} x2={-8} y1={-TORSO + 8} y2={-TORSO + 8} />
          </g>
        )}
        <g transform={`translate(0 ${-TORSO})`}>
          <g className="j j-neck" style={{ transform: jointTransform(f.neck) }}>
            <circle className="fhalofill" cx={0} cy={-(NECK + HEAD)} r={HEAD + HALO / 2} />
            <circle className="fhead" cx={0} cy={-(NECK + HEAD)} r={HEAD} />
            {!spec.front && <circle className="feye" cx={3.3} cy={-(NECK + HEAD) - 1.2} r={1.25} />}
          </g>
        </g>
        <Leg s="N" f={f} m={muscles} front={spec.front} />
        <Arm s="N" f={f} m={muscles} bag={spec.handBag} />
      </g>
      {joints && cues && GUIDE[id] && (
        <CueMarks cues={GUIDE[id].cues} j={joints} phase={cues} hold={X[id]?.t === 's'} box={box} />
      )}
    </svg>
  )
})
