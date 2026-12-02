import { describe, expect, it } from 'vitest'
import { ANIMS, errorPoses } from '../anim/poses'
import { demoTimes, jointsOf, solve } from '../anim/rig'
import { GUIDE, videoUrl, X } from './exercises'

const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
const ids = Object.keys(X)

describe('guide de chaque exercice', () => {
  it('chaque exo a son guide', () => {
    for (const id of ids) expect(GUIDE[id], id).toBeDefined()
    expect(Object.keys(GUIDE).sort()).toEqual([...ids].sort())
  })

  it.each(ids)('%s : 3 puces courtes (12 mots max)', (id) => {
    const g = GUIDE[id]
    for (const t of [g.setup, g.move, g.watch]) {
      expect(t.length, id).toBeGreaterThan(5)
      expect(words(t), `${id} : « ${t} »`).toBeLessThanOrEqual(12)
    }
  })

  it.each(ids)('%s : muscles, 2 repères max, 1 ou 2 erreurs avec leurs images', (id) => {
    const g = GUIDE[id]
    expect(g.muscles.length).toBeGreaterThan(0)
    expect(g.cues.length).toBeGreaterThan(0)
    expect(g.cues.length).toBeLessThanOrEqual(2)
    expect(g.errors.length).toBeGreaterThanOrEqual(1)
    expect(g.errors.length).toBeLessThanOrEqual(2)
    for (const e of g.errors) {
      const poses = errorPoses(id, e.id)
      expect(poses, `${id}:${e.id}`).not.toBeNull()
      const good = jointsOf(poses!.good)
      const bad = jointsOf(poses!.bad)
      // l'image ✗ est vraiment différente de l'image ✓
      const moved = Object.keys(good).some((k) => {
        const a = good[k as keyof typeof good]
        const b = bad[k as keyof typeof bad]
        return JSON.stringify(a) !== JSON.stringify(b)
      })
      expect(moved, `${id}:${e.id}`).toBe(true)
      for (const v of Object.values(solve(poses!.bad))) expect(Number.isFinite(v)).toBe(true)
    }
  })

  it('les repères trouvent leurs articulations', () => {
    for (const id of ids) {
      const j = jointsOf(ANIMS[id].keys[0].p)
      for (const c of GUIDE[id].cues) {
        const pts = c.k === 'line' ? [j[c.from], j[c.to]] : [j[c.at]]
        for (const p of pts) expect(p.every(Number.isFinite), id).toBe(true)
      }
    }
  })

  it('démo en 3 temps : 3 moments dans l’ordre', () => {
    for (const id of ids) {
      const t = demoTimes(ANIMS[id])
      expect(t).toHaveLength(3)
      expect(t[0]).toBeGreaterThanOrEqual(0)
      expect(t[1]).toBeGreaterThan(t[0])
      expect(t[2]).toBeGreaterThan(t[1])
      expect(t[2]).toBeLessThan(1)
    }
  })

  it('lien vidéo YouTube', () => {
    expect(videoUrl('Pompes classiques')).toBe(
      'https://www.youtube.com/results?search_query=Pompes+classiques+exercice+technique',
    )
    expect(videoUrl('Pompes sur les genoux')).toContain('search_query=Pompes+sur+les+genoux+')
  })
})
