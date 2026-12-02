import Dexie, { type EntityTable } from 'dexie'
import { normalize, type State } from '../logic/state'

/** Clé utilisée par la V1 dans localStorage. */
export const V1_KEY = 'zero-flemme-v1'

interface KV {
  key: string
  value: unknown
  at: number
}

class ZeroFlemmeDB extends Dexie {
  kv!: EntityTable<KV, 'key'>
  constructor(name = 'zero-flemme') {
    super(name)
    this.version(1).stores({ kv: 'key' })
  }
}

export const db = new ZeroFlemmeDB()

/** Charge l'état. Si rien en base, récupère une éventuelle sauvegarde V1 (localStorage). */
export async function loadState(): Promise<State | null> {
  const row = await db.kv.get('state')
  if (row?.value) return normalize(row.value)
  try {
    const ls = (globalThis as { localStorage?: { getItem(k: string): string | null } }).localStorage
    const v1 = ls?.getItem(V1_KEY)
    if (v1) {
      const s = normalize(JSON.parse(v1))
      if (s.profile) {
        await saveState(s)
        return s
      }
    }
  } catch {
    // pas de localStorage, ou données illisibles : on démarre à neuf
  }
  return null
}

export async function saveState(s: State): Promise<void> {
  await db.kv.put({ key: 'state', value: { ...s, at: Date.now() }, at: Date.now() })
}

/** Garde une copie de l'état actuel avant un import ou un « Tout recommencer ». */
export async function backupState(s: State): Promise<void> {
  await db.kv.put({ key: 'backup', value: s, at: Date.now() })
}

export async function loadBackup(): Promise<{ state: State; at: number } | null> {
  const row = await db.kv.get('backup')
  return row?.value ? { state: normalize(row.value), at: row.at } : null
}

/** Petites valeurs techniques (ex. date du dernier rappel). */
export async function getMeta(key: string): Promise<unknown> {
  return (await db.kv.get(`meta:${key}`))?.value ?? null
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.kv.put({ key: `meta:${key}`, value, at: Date.now() })
}

/** Demande au navigateur de ne pas effacer les données (quand c'est possible). */
export async function persistStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true
    const sm = navigator.storage as
      (StorageManager & { persist?: () => Promise<boolean> }) | undefined
    return (await sm?.persist?.()) ?? false
  } catch {
    return false
  }
}
