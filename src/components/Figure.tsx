import { memo, useMemo } from 'react'
import { ANIMS } from '../anim/poses'
import {
  BONES,
  fitBox,
  jointTransform,
  keyframesCss,
  poseAt,
  rootTransform,
  solve,
  VIEW,
  type Frame,
  type Prop,
} from '../anim/rig'
import { useReducedMotion } from './hooks'

const { TORSO, NECK, HEAD, UARM, FARM, THIGH, SHIN, FOOT } = BONES

interface Props {
  id: string
  /** image fixe (pas d'animation) */
  still?: boolean
  /** force l'animation même si « réduire les animations » est activé */
  play?: boolean
  className?: string
  label?: string
  /** image fixe à ce moment du cycle (0 à 1) */
  at?: number
}

function PropShape({ p }: { p: Prop }) {
  if (p.t === 'rect')
    return <rect className="prop" x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r ?? 2} />
  return <line className="propl" x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} />
}

function Leg({ s, f }: { s: 'F' | 'N'; f: Frame }) {
  return (
    <g className={`j j-th${s}`} style={{ transform: jointTransform(f[`th${s}`]) }}>
      <line className="bone" x1={0} y1={0} x2={0} y2={THIGH} />
      <g transform={`translate(0 ${THIGH})`}>
        <g className={`j j-sh${s}`} style={{ transform: jointTransform(f[`sh${s}`]) }}>
          <line className="bone" x1={0} y1={0} x2={0} y2={SHIN} />
          <line className="bone" x1={0} y1={SHIN} x2={FOOT} y2={SHIN} />
        </g>
      </g>
    </g>
  )
}

function Arm({ s, f, bag }: { s: 'F' | 'N'; f: Frame; bag?: boolean }) {
  return (
    <g transform={`translate(0 ${-TORSO})`}>
      <g className={`j j-ua${s}`} style={{ transform: jointTransform(f[`ua${s}`]) }}>
        <line className="bone" x1={0} y1={0} x2={0} y2={UARM} />
        <g transform={`translate(0 ${UARM})`}>
          <g className={`j j-fa${s}`} style={{ transform: jointTransform(f[`fa${s}`]) }}>
            <line className="bone" x1={0} y1={0} x2={0} y2={FARM} />
            {bag && <rect className="bag" x={-6} y={FARM + 1} width={12} height={13} rx={3} />}
          </g>
        </g>
      </g>
    </g>
  )
}

/** Petit personnage SVG qui montre le mouvement (animé en CSS). */
export const Figure = memo(function Figure({
  id,
  still: still0,
  play,
  className,
  label,
  at,
}: Props) {
  const reduced = useReducedMotion()
  const still = still0 || at !== undefined || (reduced && !play)
  const spec = ANIMS[id]
  const cls = `zf-${id}`
  const css = useMemo(() => (spec && !still ? keyframesCss(cls, spec) : ''), [cls, spec, still])
  // image de repos : la position « en bas » (la plus parlante), sinon le début
  const f = useMemo(() => {
    if (!spec) return null
    const t = spec.tempo ? spec.tempo[0] / (spec.tempo[0] + spec.tempo[1]) : 0
    return solve(poseAt(spec, at ?? (still ? t : 0)))
  }, [spec, still, at])
  const box = useMemo(() => (spec ? fitBox(spec) : null), [spec])
  if (!spec || !f || !box) return null
  return (
    <svg
      viewBox={box.join(' ')}
      className={`figure ${cls}${still ? ' still' : ' anim'}${play ? ' play' : ''}${className ? ` ${className}` : ''}`}
      role="img"
      aria-label={label ?? 'Animation du mouvement'}
    >
      {css && <style>{css}</style>}
      {spec.props?.map((p, i) => (
        <PropShape key={i} p={p} />
      ))}
      {spec.floor !== false && (
        <line
          className="floor"
          x1={box[0] + 3}
          x2={box[0] + box[2] - 3}
          y1={VIEW.FLOOR}
          y2={VIEW.FLOOR}
        />
      )}
      <g className="j j-root" style={{ transform: rootTransform(f) }}>
        <g className="far">
          <Leg s="F" f={f} />
          <Arm s="F" f={f} />
        </g>
        <line className="bone" x1={0} y1={0} x2={0} y2={-TORSO} />
        {spec.backBag && (
          <rect className="bag" x={-13} y={-TORSO + 2} width={9} height={17} rx={3} />
        )}
        <g transform={`translate(0 ${-TORSO})`}>
          <g className="j j-neck" style={{ transform: jointTransform(f.neck) }}>
            <circle className="head" cx={0} cy={-(NECK + HEAD)} r={HEAD} />
          </g>
        </g>
        <Leg s="N" f={f} />
        <Arm s="N" f={f} bag={spec.handBag} />
      </g>
    </svg>
  )
})
