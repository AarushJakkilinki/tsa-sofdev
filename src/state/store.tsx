import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { CONCEPT_ORDER, DECORATIONS, ITEM_IDS_BY_CONCEPT, REWARDS } from '../content'
import type { ConceptId } from '../content'
import { conceptProgress, type ConceptProgress } from '../engine/mastery/aggregate'
import { DAY_MS, newMemory, review } from '../engine/mastery/scheduler'
import {
  browserStorage,
  exportSave,
  importSave,
  loadSave,
  persistSave,
  type Save,
  type Settings,
} from '../storage/save'

const storage = browserStorage()

export interface StoreValue {
  save: Save
  /** Demo clock: the wall clock plus whatever the settings screen has advanced. */
  now: number
  progress: Record<ConceptId, ConceptProgress>
  recordAttempt: (itemId: string, conceptId: ConceptId, correct: boolean, hints: number) => void
  completeLesson: (conceptId: ConceptId) => void
  completeLevel: (levelId: string, stars: number, steps: number) => void
  completeExercise: (exerciseId: string) => void
  buyDecoration: (id: string) => boolean
  updateSettings: (patch: Partial<Settings>) => void
  advanceClock: (days: number) => void
  resetClock: () => void
  finishIntro: (townName: string, goal: string) => void
  replaceSave: (save: Save) => void
  resetAll: () => void
  exportJson: () => string
  importJson: (json: string) => string | null
  storageError: string | null
  clearStorageError: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<Save>(() => loadSave(storage))
  const [tick, setTick] = useState(0)
  const [storageError, setStorageError] = useState<string | null>(null)

  // Keep relative times ("due in 2 days") honest while the app is open.
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 20_000)
    return () => clearInterval(timer)
  }, [])

  const now = Date.now() + save.clockOffsetMs
  void tick

  const persist = useCallback((next: Save) => {
    const result = persistSave(storage, next)
    if (!result.ok) setStorageError(result.error ?? 'Could not save progress.')
  }, [])

  // Writing to storage is an effect, never a side effect inside a state updater:
  // React may call updaters twice in development and would double-count coins.
  useEffect(() => {
    persist(save)
  }, [save, persist])

  const apply = useCallback((updater: (previous: Save) => Save) => {
    setSave(updater)
  }, [])

  const progress = useMemo(() => {
    const result = {} as Record<ConceptId, ConceptProgress>
    for (const conceptId of CONCEPT_ORDER) {
      result[conceptId] = conceptProgress(ITEM_IDS_BY_CONCEPT[conceptId], save.items, now)
    }
    return result
  }, [save.items, now])

  const recordAttempt = useCallback(
    (itemId: string, conceptId: ConceptId, correct: boolean, hints: number) => {
      apply((previous) => {
        const memory = previous.items[itemId] ?? newMemory(itemId, conceptId, now)
        const updated = review(memory, { correct, hints, now })
        return {
          ...previous,
          items: { ...previous.items, [itemId]: updated },
          coins: previous.coins + (correct ? REWARDS.reviewCorrect : 0),
          log: [...previous.log, { itemId, conceptId, correct, hints, at: now }].slice(-500),
        }
      })
    },
    [apply, now],
  )

  const completeLesson = useCallback(
    (conceptId: ConceptId) => {
      apply((previous) =>
        previous.lessons[conceptId]
          ? previous
          : {
              ...previous,
              lessons: { ...previous.lessons, [conceptId]: now },
              coins: previous.coins + REWARDS.lessonComplete,
            },
      )
    },
    [apply, now],
  )

  const completeLevel = useCallback(
    (levelId: string, stars: number, steps: number) => {
      apply((previous) => {
        const record = previous.levels[levelId]
        const bestStars = Math.max(record?.stars ?? 0, stars)
        const bestSteps = record ? Math.min(record.bestSteps, steps) : steps
        const gained = stars > (record?.stars ?? 0) ? (record ? 0 : REWARDS.levelFirstClear) + stars * REWARDS.levelStar : 0
        return {
          ...previous,
          levels: {
            ...previous.levels,
            [levelId]: { stars: bestStars, bestSteps, completedAt: now },
          },
          coins: previous.coins + gained,
        }
      })
    },
    [apply, now],
  )

  const completeExercise = useCallback(
    (exerciseId: string) => {
      apply((previous) =>
        previous.exercises[exerciseId]
          ? previous
          : {
              ...previous,
              exercises: { ...previous.exercises, [exerciseId]: now },
              coins: previous.coins + REWARDS.exerciseComplete,
            },
      )
    },
    [apply, now],
  )

  const buyDecoration = useCallback(
    (id: string) => {
      const decoration = DECORATIONS.find((entry) => entry.id === id)
      if (!decoration) return false
      if (save.decorations.includes(id) || save.coins < decoration.price) return false
      apply((previous) => ({
        ...previous,
        coins: previous.coins - decoration.price,
        decorations: [...previous.decorations, id],
      }))
      return true
    },
    [apply, save.coins, save.decorations],
  )

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      apply((previous) => ({ ...previous, settings: { ...previous.settings, ...patch } }))
    },
    [apply],
  )

  const advanceClock = useCallback(
    (days: number) => {
      apply((previous) => ({ ...previous, clockOffsetMs: previous.clockOffsetMs + days * DAY_MS }))
      setTick((value) => value + 1)
    },
    [apply],
  )

  const resetClock = useCallback(() => {
    apply((previous) => ({ ...previous, clockOffsetMs: 0 }))
    setTick((value) => value + 1)
  }, [apply])

  const finishIntro = useCallback(
    (townName: string, goal: string) => {
      apply((previous) => ({ ...previous, townName: townName.trim() || previous.townName, goal, introDone: true }))
    },
    [apply],
  )

  const replaceSave = useCallback(
    (next: Save) => {
      setSave(next)
      persist(next)
    },
    [persist],
  )

  const resetAll = useCallback(() => {
    if (storage) storage.removeItem('codeup.save')
    const fresh = loadSave(null)
    setSave(fresh)
    persist(fresh)
  }, [persist])

  const exportJson = useCallback(() => exportSave(save), [save])

  const importJson = useCallback(
    (json: string) => {
      try {
        const next = importSave(json)
        replaceSave(next)
        return null
      } catch (error) {
        return error instanceof Error ? error.message : 'Could not read that file.'
      }
    },
    [replaceSave],
  )

  const value: StoreValue = {
    save,
    now,
    progress,
    recordAttempt,
    completeLesson,
    completeLevel,
    completeExercise,
    buyDecoration,
    updateSettings,
    advanceClock,
    resetClock,
    finishIntro,
    replaceSave,
    resetAll,
    exportJson,
    importJson,
    storageError,
    clearStorageError: () => setStorageError(null),
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore must be used inside StoreProvider')
  return value
}
