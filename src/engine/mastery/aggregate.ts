import type { ConceptId } from '../../content/types'
import type { ItemMemory } from './scheduler'
import { DAY_MS, isDue } from './scheduler'

export const TIER_THRESHOLDS = [0, 25, 50, 75, 90]
export type Tier = 0 | 1 | 2 | 3 | 4

export interface ConceptProgress {
  mastery: number
  /** Share of the concept's items the learner has actually tried, 0..1. */
  coverage: number
  seen: number
  total: number
  due: number
}

export function tierFor(mastery: number): Tier {
  let tier: Tier = 0
  TIER_THRESHOLDS.forEach((threshold, index) => {
    if (mastery >= threshold) tier = index as Tier
  })
  return tier
}

/**
 * Concept mastery blends the average with the weakest item, so one broken item
 * still drags the district down, and it is scaled by how much of the concept the
 * learner has actually met. Six perfect answers out of six items is mastery;
 * one perfect answer is half of the way there at most.
 */
export function conceptProgress(
  itemIds: string[],
  memory: Record<string, ItemMemory>,
  now: number,
): ConceptProgress {
  const seenMemories = itemIds
    .map((id) => memory[id])
    .filter((entry): entry is ItemMemory => Boolean(entry) && entry!.lastSeenAt !== null)

  const total = itemIds.length
  const seen = seenMemories.length
  if (seen === 0 || total === 0) {
    return { mastery: 0, coverage: 0, seen: 0, total, due: 0 }
  }

  const mean = seenMemories.reduce((sum, m) => sum + m.mastery, 0) / seen
  const weakest = seenMemories.reduce((low, m) => Math.min(low, m.mastery), 100)
  const coverage = seen / total
  const raw = 0.6 * mean + 0.4 * weakest
  const mastery = Math.round(raw * (0.4 + 0.6 * coverage))

  return {
    mastery,
    coverage,
    seen,
    total,
    due: seenMemories.filter((m) => isDue(m, now)).length,
  }
}

export function conceptIsDue(
  itemIds: string[],
  memory: Record<string, ItemMemory>,
  now: number,
): boolean {
  return itemIds.some((id) => {
    const entry = memory[id]
    return Boolean(entry) && isDue(entry!, now)
  })
}

/** How many items fall due on each of the next `days` days. Powers the forecast chart. */
export function dueForecast(
  itemIds: string[],
  memory: Record<string, ItemMemory>,
  now: number,
  days: number,
): number[] {
  const buckets = new Array<number>(days).fill(0)
  for (const id of itemIds) {
    const entry = memory[id]
    if (!entry || entry.lastSeenAt === null) continue
    const dayIndex = Math.floor((entry.dueAt - now) / DAY_MS)
    if (dayIndex < 0) buckets[0] += 1
    else if (dayIndex < days) buckets[dayIndex] += 1
  }
  return buckets
}

export function unlockedConcepts(
  concepts: { id: ConceptId; prereqs: ConceptId[] }[],
  masteryByConcept: Record<string, number>,
): ConceptId[] {
  return concepts
    .filter((concept) =>
      concept.prereqs.every((prereq) => (masteryByConcept[prereq] ?? 0) >= 25),
    )
    .map((concept) => concept.id)
}
