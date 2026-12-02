import type { TestValues } from '../logic/actions'

export type TestDraft = Record<keyof TestValues, string>

export const emptyTest = (): TestDraft => ({ push: '', knees: '', legs: '', core: '', pull: '' })

/** Transforme le brouillon en valeurs, ou null si tout est vide. */
export function readTest(d: TestDraft): TestValues | null {
  let any = false
  const out = {} as TestValues
  for (const k of Object.keys(d) as (keyof TestValues)[]) {
    const v = d[k].trim()
    if (v === '') out[k] = ''
    else {
      any = true
      out[k] = Math.max(0, Math.min(999, Math.round(Number(v)) || 0))
    }
  }
  return any ? out : null
}
