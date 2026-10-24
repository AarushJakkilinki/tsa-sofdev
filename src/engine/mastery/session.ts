import type { ConceptId, ItemDef } from '../../content/types'
import type { ItemMemory } from './scheduler'
import { DAY_MS, isDue } from './scheduler'

export interface SessionInput {
  items: ItemDef[]
  memory: Record<string, ItemMemory>
  now: number
  limit: number
  allowedConcepts?: ConceptId[]
}

export interface SessionPlan {
  itemIds: string[]
  reasons: Record<string, string>
}

/** Plain-English answer to "why am I being asked this?", shown under each item. */
export function reasonFor(item: ItemDef, memory: Record<string, ItemMemory>, now: number): string {
  const entry = memory[item.id]
  if (!entry || entry.lastSeenAt === null) return 'New material - you have not tried this one yet.'
  if (isDue(entry, now)) {
    const lateDays = Math.max(0, Math.floor((now - entry.dueAt) / DAY_MS))
    if (entry.lapses > entry.reps / 2) return 'Tricky for you so far - back for another pass.'
    return lateDays > 0
      ? `Due for review - ${lateDays} day${lateDays === 1 ? '' : 's'} past your ${entry.intervalDays} day interval.`
      : 'Due for review right now.'
  }
  return `Weak spot - ${Math.round(entry.mastery)}% mastery on this item.`
}

/**
 * Builds a review session: due items first, weakest first, then weak-but-not-due,
 * then unseen material, with consecutive items never sharing a concept when the
 * pool allows it (interleaving).
 */
export function buildSession(input: SessionInput): SessionPlan {
  const { items, memory, now, limit } = input
  const allowed = new Set(input.allowedConcepts ?? [])
  const pool = allowed.size === 0 ? items : items.filter((item) => allowed.has(item.conceptId))

  const dueItems: ItemDef[] = []
  const weakItems: ItemDef[] = []
  const freshItems: ItemDef[] = []

  for (const item of pool) {
    const entry = memory[item.id]
    if (!entry || entry.lastSeenAt === null) freshItems.push(item)
    else if (isDue(entry, now)) dueItems.push(item)
    else weakItems.push(item)
  }

  const byWeakness = (a: ItemDef, b: ItemDef) =>
    (memory[a.id]?.mastery ?? 0) - (memory[b.id]?.mastery ?? 0)
  const byOverdue = (a: ItemDef, b: ItemDef) =>
    (memory[a.id]?.dueAt ?? 0) - (memory[b.id]?.dueAt ?? 0)

  dueItems.sort((a, b) => {
    const late = byOverdue(a, b)
    return late !== 0 ? late : byWeakness(a, b)
  })
  weakItems.sort(byWeakness)

  const ordered = [...dueItems, ...weakItems, ...freshItems]
  const picked: ItemDef[] = []
  const remaining = [...ordered]

  while (picked.length < limit && remaining.length > 0) {
    const lastConcept = picked.length > 0 ? picked[picked.length - 1]!.conceptId : null
    const index = remaining.findIndex((item) => item.conceptId !== lastConcept)
    const take = remaining.splice(index === -1 ? 0 : index, 1)[0]
    if (take) picked.push(take)
  }

  const reasons: Record<string, string> = {}
  for (const item of picked) reasons[item.id] = reasonFor(item, memory, now)

  return { itemIds: picked.map((item) => item.id), reasons }
}
