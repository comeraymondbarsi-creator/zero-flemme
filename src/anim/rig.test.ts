import { describe, expect, it } from 'vitest'
import { FIN, WU, X } from '../data/exercises'
import { ANIMS } from './poses'
import { BONES, fk, ik2, JOINTS, keyframesCss, poseAt, sample, solve, type Pose } from './rig'

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1])

describe('cinématique inverse', () => {
  it('atteint la cible quand c’est possible, avec les bonnes longueurs', () => {
    const { mid, end } = ik2([0, 0], [10, 20], 16, 15, 1)
    expect(dist(end, [10, 20])).toBeLessThan(1e-6)
    expect(dist(mid, [0, 0])).toBeCloseTo(16, 5)
    expect(dist(mid, end)).toBeCloseTo(15, 5)
  })

  it('bras tendu vers une cible trop loin', () => {
    const { end } = ik2([0, 0], [0, 100], 16, 15, 1)
    expect(dist(end, [0, 0])).toBeCloseTo(31, 1)
  })

  it('le sens de pliage choisit le côté du coude', () => {
    const a = ik2([0, 0], [0, 20], 16, 15, 1).mid
    const b = ik2([0, 0], [0, 20], 16, 15, -1).mid
    expect(a[0]).toBeGreaterThan(0) // genou vers l'avant (droite)
    expect(b[0]).toBeLessThan(0)
  })

  it('angles -> positions : on retombe sur les cibles', () => {
    const p: Pose = {
      hip: [70, 63],
      torso: 10,
      hands: [
        [90, 50],
        [95, 45],
      ],
      feet: [
        [66, 101],
        [74, 101],
      ],
    }
    const j = fk(solve(p))
    expect(dist(j.armF.end, p.hands[0])).toBeLessThan(1e-6)
    expect(dist(j.armN.end, p.hands[1])).toBeLessThan(1e-6)
    expect(dist(j.legF.end, p.feet[0])).toBeLessThan(1e-6)
    expect(dist(j.legN.end, p.feet[1])).toBeLessThan(1e-6)
    expect(dist(j.sh, j.hip)).toBeCloseTo(BONES.TORSO, 6)
  })
})

describe('animations du catalogue', () => {
  const ids = [...Object.keys(X), ...WU.map((w) => w.id), ...FIN.map((f) => f.id)]

  it('chaque exercice, échauffement et défi final a son animation', () => {
    for (const id of ids) expect(ANIMS[id], id).toBeDefined()
  })

  it.each(ids)('%s : images valides, sans saut, dans le cadre', (id) => {
    const spec = ANIMS[id]
    const frames = sample(spec)
    expect(frames.length).toBeGreaterThan(15)
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i]
      for (const v of Object.values(f)) expect(Number.isFinite(v)).toBe(true)
      if (i > 0) {
        for (const k of JOINTS)
          expect(Math.abs(f[k] - frames[i - 1][k]), `${id} ${k}`).toBeLessThan(120)
      }
      // le corps reste dans la boîte 160 × 110 (un peu de marge pour la tête et les mains)
      const j = fk(f)
      for (const p of [
        j.hip,
        j.sh,
        j.armF.end,
        j.armN.end,
        j.legF.end,
        j.legN.end,
        j.legF.mid,
        j.legN.mid,
      ]) {
        expect(p[0], id).toBeGreaterThan(-4)
        expect(p[0], id).toBeLessThan(164)
        expect(p[1], id).toBeGreaterThan(-6)
        expect(p[1], id).toBeLessThan(112)
      }
    }
  })

  it('les mains et pieds posés atteignent vraiment leur cible (pas de membre qui flotte)', () => {
    for (const id of ['p4', 'p3', 'g2', 'c2', 'l8']) {
      const spec = ANIMS[id]
      for (const t of [0, 0.25, 0.5, 0.75]) {
        const p = poseAt(spec, t)
        const j = fk(solve(p))
        expect(dist(j.legN.end, p.feet[1]), `${id} pied t=${t}`).toBeLessThan(2.5)
        expect(dist(j.armN.end, p.hands[1]), `${id} main t=${t}`).toBeLessThan(2.5)
      }
    }
  })

  it('produit du CSS @keyframes pour chaque articulation', () => {
    const css = keyframesCss('zf-p4', ANIMS.p4)
    expect(css).toContain('@keyframes zf-p4-root{0%{transform:translate(')
    for (const j of JOINTS)
      expect(css).toContain(
        `.zf-p4.anim .j-${j}{animation-name:zf-p4-${j};animation-duration:calc(3s * var(--zf-speed, 1))}`,
      )
    expect(css).not.toContain('NaN')
  })
})
