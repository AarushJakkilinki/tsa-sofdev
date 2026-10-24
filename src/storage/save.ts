import { MAX_LOG_ENTRIES, SAVE_VERSION, defaultSave, migrateSave, type Save } from './migrate'

export { SAVE_VERSION, defaultSave, migrateSave }
export type { Save }
export type { AttemptLog, LevelRecord, Settings } from './migrate'

export const STORAGE_KEY = 'codeup.save'

/** Kept as an interface so tests can run without a browser. */
export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export function browserStorage(): StorageLike | null {
  try {
    if (typeof localStorage === 'undefined') return null
    const probe = `${STORAGE_KEY}.probe`
    localStorage.setItem(probe, '1')
    localStorage.removeItem(probe)
    return localStorage
  } catch {
    // Private mode or a full quota. The app still runs, it just cannot persist.
    return null
  }
}

export function loadSave(storage: StorageLike | null, now = Date.now()): Save {
  if (!storage) return defaultSave(now)
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return defaultSave(now)
    return migrateSave(JSON.parse(raw), now)
  } catch {
    return defaultSave(now)
  }
}

export interface PersistResult {
  ok: boolean
  error?: string
}

export function persistSave(storage: StorageLike | null, save: Save): PersistResult {
  if (!storage) return { ok: false, error: 'This browser is blocking local storage.' }
  const trimmed: Save = {
    ...save,
    version: SAVE_VERSION,
    updatedAt: Date.now(),
    log: save.log.slice(-MAX_LOG_ENTRIES),
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
    return { ok: true }
  } catch (error) {
    const quota = error instanceof Error && /quota/i.test(error.message)
    return {
      ok: false,
      error: quota
        ? 'Local storage is full. Export your town and reset to free space.'
        : 'Could not save progress in this browser.',
    }
  }
}

export function exportSave(save: Save): string {
  return JSON.stringify({ ...save, updatedAt: Date.now() }, null, 2)
}

/** Throws a readable error when the file is not a CodeUp save. */
export function importSave(json: string, now = Date.now()): Save {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('That file does not look like a CodeUp save.')
  }
  const save = migrateSave(parsed, now)
  if (!save.items || !save.levels) {
    throw new Error('That save is missing its progress data.')
  }
  return save
}
