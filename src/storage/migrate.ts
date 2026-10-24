import type { ItemMemory } from '../engine/mastery/scheduler'
import type { ConceptId } from '../content/types'

export const SAVE_VERSION = 1

export interface Settings {
  theme: 'system' | 'light' | 'dark'
  textSize: 100 | 115 | 130
  highContrast: boolean
  /** Extra letter and line spacing, easier for dyslexic readers. */
  dyslexia: boolean
  reducedMotion: boolean
  sound: boolean
}

export interface AttemptLog {
  itemId: string
  conceptId: ConceptId
  correct: boolean
  hints: number
  at: number
}

export interface LevelRecord {
  stars: number
  bestSteps: number
  completedAt: number
}

export interface Save {
  version: number
  townName: string
  goal: string
  createdAt: number
  updatedAt: number
  /** Per-item memories. The scheduler works at item level, not concept level. */
  items: Record<string, ItemMemory>
  lessons: Record<string, number>
  levels: Record<string, LevelRecord>
  exercises: Record<string, number>
  coins: number
  decorations: string[]
  log: AttemptLog[]
  /** Demo clock offset, so a review can be shown falling due without waiting a week. */
  clockOffsetMs: number
  settings: Settings
  introDone: boolean
}

export const MAX_LOG_ENTRIES = 500

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  textSize: 100,
  highContrast: false,
  dyslexia: false,
  reducedMotion: false,
  sound: true,
}

export function defaultSave(now: number): Save {
  return {
    version: SAVE_VERSION,
    townName: 'Byteburg',
    goal: '',
    createdAt: now,
    updatedAt: now,
    items: {},
    lessons: {},
    levels: {},
    exercises: {},
    coins: 0,
    decorations: [],
    log: [],
    clockOffsetMs: 0,
    settings: { ...DEFAULT_SETTINGS },
    introDone: false,
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Every migration step upgrades exactly one version. Adding a field later means
 * adding one entry here, never hunting through the app for missing values.
 */
const MIGRATIONS: Record<number, (raw: Record<string, unknown>, now: number) => Save> = {
  // 0 -> 1: the original unversioned prototype save shape.
  1: (raw, now) => {
    const base = defaultSave(now)
    return {
      ...base,
      townName: typeof raw.townName === 'string' ? raw.townName : base.townName,
      coins: typeof raw.coins === 'number' ? raw.coins : 0,
      introDone: raw.introDone === true,
    }
  },
}

/** Coerces whatever is on disk into a valid save, never throwing on bad input. */
export function migrateSave(raw: unknown, now: number): Save {
  if (!isRecord(raw)) return defaultSave(now)

  let version = typeof raw.version === 'number' ? raw.version : 0
  let current: Record<string, unknown> = raw

  while (version < SAVE_VERSION) {
    const step = MIGRATIONS[version + 1]
    if (!step) {
      version += 1
      continue
    }
    const migrated = step(current, now)
    current = { ...current, ...migrated }
    version += 1
  }

  const base = defaultSave(now)
  const settings = isRecord(current.settings) ? current.settings : {}

  return {
    ...base,
    ...(current as Partial<Save>),
    version: SAVE_VERSION,
    items: isRecord(current.items) ? (current.items as Record<string, ItemMemory>) : {},
    lessons: isRecord(current.lessons) ? (current.lessons as Record<string, number>) : {},
    levels: isRecord(current.levels) ? (current.levels as Record<string, LevelRecord>) : {},
    exercises: isRecord(current.exercises) ? (current.exercises as Record<string, number>) : {},
    decorations: Array.isArray(current.decorations) ? (current.decorations as string[]) : [],
    log: Array.isArray(current.log) ? (current.log as AttemptLog[]).slice(-MAX_LOG_ENTRIES) : [],
    coins: typeof current.coins === 'number' && Number.isFinite(current.coins) ? current.coins : 0,
    clockOffsetMs:
      typeof current.clockOffsetMs === 'number' && Number.isFinite(current.clockOffsetMs)
        ? current.clockOffsetMs
        : 0,
    townName:
      typeof current.townName === 'string' && current.townName.trim()
        ? current.townName
        : base.townName,
    goal: typeof current.goal === 'string' ? current.goal : '',
    introDone: current.introDone === true,
    createdAt: typeof current.createdAt === 'number' ? current.createdAt : now,
    updatedAt: typeof current.updatedAt === 'number' ? current.updatedAt : now,
    settings: {
      theme:
        settings.theme === 'light' || settings.theme === 'dark' || settings.theme === 'system'
          ? settings.theme
          : DEFAULT_SETTINGS.theme,
      textSize: settings.textSize === 115 || settings.textSize === 130 ? settings.textSize : 100,
      highContrast: settings.highContrast === true,
      dyslexia: settings.dyslexia === true,
      reducedMotion: settings.reducedMotion === true,
      sound: settings.sound !== false,
    },
  }
}
