import { describe, expect, it } from 'vitest'
import { MAX_LOG_ENTRIES, SAVE_VERSION, defaultSave, migrateSave } from './migrate'
import {
  STORAGE_KEY,
  exportSave,
  importSave,
  loadSave,
  persistSave,
  type StorageLike,
} from './save'

const T0 = 1_700_000_000_000

class FakeStorage implements StorageLike {
  private data = new Map<string, string>()
  failNext = false

  getItem(key: string) {
    return this.data.get(key) ?? null
  }

  setItem(key: string, value: string) {
    if (this.failNext) {
      this.failNext = false
      throw new Error('QuotaExceededError: storage is full')
    }
    this.data.set(key, value)
  }

  removeItem(key: string) {
    this.data.delete(key)
  }
}

describe('migrateSave', () => {
  it('returns a valid save for garbage input instead of throwing', () => {
    const save = migrateSave('not a save', T0)
    expect(save.version).toBe(SAVE_VERSION)
    expect(save.townName).toBe('Byteburg')
  })

  it('upgrades an unversioned prototype save', () => {
    const save = migrateSave({ townName: 'Proto Town', coins: 12, introDone: true }, T0)
    expect(save.version).toBe(SAVE_VERSION)
    expect(save.townName).toBe('Proto Town')
    expect(save.coins).toBe(12)
    expect(save.introDone).toBe(true)
  })

  it('coerces broken settings back to defaults', () => {
    const save = migrateSave(
      { version: 1, settings: { theme: 'neon', textSize: 999, sound: false } },
      T0,
    )
    expect(save.settings.theme).toBe('system')
    expect(save.settings.textSize).toBe(100)
    expect(save.settings.sound).toBe(false)
  })

  it('drops entries beyond the log cap', () => {
    const log = Array.from({ length: MAX_LOG_ENTRIES + 50 }, (_, i) => ({
      itemId: `i${i}`,
      conceptId: 'sequence',
      correct: true,
      hints: 0,
      at: T0,
    }))
    expect(migrateSave({ version: 1, log }, T0).log).toHaveLength(MAX_LOG_ENTRIES)
  })
})

describe('save round trip', () => {
  it('starts fresh when nothing is stored', () => {
    const save = loadSave(new FakeStorage(), T0)
    expect(save.items).toEqual({})
    expect(save.coins).toBe(0)
  })

  it('persists and reloads progress', () => {
    const storage = new FakeStorage()
    const save = defaultSave(T0)
    save.coins = 42
    save.townName = 'Loop Town'
    save.levels['seq-1'] = { stars: 3, bestSteps: 4, completedAt: T0 }

    expect(persistSave(storage, save).ok).toBe(true)

    const loaded = loadSave(storage, T0)
    expect(loaded.coins).toBe(42)
    expect(loaded.townName).toBe('Loop Town')
    expect(loaded.levels['seq-1']?.stars).toBe(3)
  })

  it('reports a readable error when storage is full', () => {
    const storage = new FakeStorage()
    storage.failNext = true
    const result = persistSave(storage, defaultSave(T0))
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/full/i)
  })

  it('recovers from a corrupted save instead of crashing', () => {
    const storage = new FakeStorage()
    storage.setItem(STORAGE_KEY, '{ this is not json')
    expect(loadSave(storage, T0).townName).toBe('Byteburg')
  })

  it('exports and imports a save', () => {
    const save = defaultSave(T0)
    save.coins = 7
    const json = exportSave(save)
    expect(importSave(json, T0).coins).toBe(7)
  })

  it('rejects files that are not saves', () => {
    expect(() => importSave('nope', T0)).toThrow(/JSON/)
  })

  it('works without any storage at all', () => {
    expect(loadSave(null, T0).version).toBe(SAVE_VERSION)
    expect(persistSave(null, defaultSave(T0)).ok).toBe(false)
  })
})
