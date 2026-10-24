/**
 * Item-level spaced repetition.
 *
 * Scheduling lives on the *item*, not on the concept. That matters: if one
 * correct answer moved a whole concept, repeating a single easy question would
 * max out a district, which is exactly the "rewards without understanding"
 * problem CodeUp exists to avoid.
 *
 * The rule set is deliberately small and explainable to a learner:
 *  - right: mastery closes 30% of the remaining gap, less if hints were used
 *  - right: the interval grows, and grows more when the review was already overdue
 *  - wrong: mastery drops 20%, the interval resets to one day
 */

export const DAY_MS = 86_400_000
export const MIN_EASE = 1.3
export const MAX_EASE = 2.4
export const MAX_INTERVAL_DAYS = 60

export interface ItemMemory {
  itemId: string
  conceptId: string
  /** 0..100, how well this specific item is known. */
  mastery: number
  intervalDays: number
  ease: number
  reps: number
  lapses: number
  dueAt: number
  lastSeenAt: number | null
}

export interface Grade {
  correct: boolean
  /** Number of hints opened before answering. */
  hints?: number
  now: number
}

const HINT_PENALTY = [1, 0.6, 0.35]

export function newMemory(itemId: string, conceptId: string, now: number): ItemMemory {
  return {
    itemId,
    conceptId,
    mastery: 0,
    intervalDays: 0,
    ease: 1.7,
    reps: 0,
    lapses: 0,
    dueAt: now,
    lastSeenAt: null,
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

/** How far past its due date a review is, as a multiple of its interval. */
export function overdueRatio(memory: ItemMemory, now: number): number {
  if (memory.intervalDays <= 0) return 1
  const overdueDays = (now - memory.dueAt) / DAY_MS
  return clamp(overdueDays / memory.intervalDays, 0, 2)
}

export function review(memory: ItemMemory, grade: Grade): ItemMemory {
  const hints = clamp(grade.hints ?? 0, 0, HINT_PENALTY.length - 1)
  const penalty = HINT_PENALTY[hints] ?? 1
  const now = grade.now

  if (!grade.correct) {
    return {
      ...memory,
      mastery: round1(memory.mastery * 0.8),
      intervalDays: 1,
      ease: round2(clamp(memory.ease - 0.15, MIN_EASE, MAX_EASE)),
      reps: memory.reps + 1,
      lapses: memory.lapses + 1,
      dueAt: now + DAY_MS,
      lastSeenAt: now,
    }
  }

  const gain = 0.3 * (100 - memory.mastery) * penalty
  const mastery = round1(clamp(memory.mastery + gain, 0, 100))

  // First success earns a one day interval; after that the interval grows by the
  // ease factor, with a bonus when the item was reviewed at the edge of forgetting.
  const base = memory.intervalDays <= 0 ? 1 : memory.intervalDays
  const multiplier = clamp(memory.ease + 0.15 * overdueRatio(memory, now), 1, MAX_EASE)
  const softened = 1 + (multiplier - 1) * penalty
  const intervalDays =
    memory.intervalDays <= 0 ? 1 : clamp(Math.round(base * softened), 1, MAX_INTERVAL_DAYS)

  return {
    ...memory,
    mastery,
    intervalDays,
    ease: round2(clamp(memory.ease + 0.05, MIN_EASE, MAX_EASE)),
    reps: memory.reps + 1,
    dueAt: now + intervalDays * DAY_MS,
    lastSeenAt: now,
  }
}

export function isDue(memory: ItemMemory, now: number): boolean {
  return memory.lastSeenAt !== null && now >= memory.dueAt
}

function round1(n: number) {
  return Math.round(n * 10) / 10
}

function round2(n: number) {
  return Math.round(n * 100) / 100
}
