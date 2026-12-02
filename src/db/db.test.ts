import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { finishOnboarding } from '../logic/actions'
import { blank, parseImport, exportData } from '../logic/state'
import { NOW } from '../logic/testUtils'
import { backupState, db, loadBackup, loadState, saveState, V1_KEY } from './db'

const form = {
  name: 'Sam',
  equip: [],
  days: [0, 2, 4],
  dur: 15,
  goal: 'muscle' as const,
  time: '17:30',
}

describe('stockage IndexedDB', () => {
  beforeEach(async () => {
    await db.kv.clear()
    const store: Record<string, string> = {}
    globalThis.localStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => void (store[k] = v),
      removeItem: (k: string) => void delete store[k],
      clear: () => undefined,
      key: () => null,
      length: 0,
    }
  })

  it('rien au premier lancement', async () => {
    expect(await loadState()).toBeNull()
  })

  it('enregistre et relit l’état', async () => {
    const s = finishOnboarding(blank(NOW), form, null, NOW)
    await saveState(s)
    const back = await loadState()
    expect(back?.profile).toEqual(s.profile)
    expect(back?.prog).toEqual(s.prog)
    expect(back?.at).toBeGreaterThan(0)
  })

  it('récupère une vieille sauvegarde V1 du navigateur', async () => {
    const s = finishOnboarding(blank(NOW), form, null, NOW)
    localStorage.setItem(V1_KEY, JSON.stringify({ ...s, v: 1 }))
    const back = await loadState()
    expect(back?.profile?.name).toBe('Sam')
    // et c'est maintenant dans IndexedDB
    localStorage.removeItem(V1_KEY)
    expect((await loadState())?.profile?.name).toBe('Sam')
  })

  it('sauvegarde de secours avant import', async () => {
    const s = finishOnboarding(blank(NOW), form, null, NOW)
    await backupState(s)
    const b = await loadBackup()
    expect(b?.state.profile?.name).toBe('Sam')
  })

  it('aller-retour export / import / stockage', async () => {
    const s = finishOnboarding(
      blank(NOW),
      form,
      { push: 3, knees: '', legs: 12, core: 25, pull: 5 },
      NOW,
    )
    const imported = parseImport(exportData(s), NOW)
    await saveState(imported)
    const back = await loadState()
    expect(back?.tests).toEqual(s.tests)
    expect(back?.prog).toEqual(s.prog)
  })
})
