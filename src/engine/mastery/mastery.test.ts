import { describe, expect, it } from 'vitest'
import type { ItemDef } from '../../content/types'
import { conceptProgress, dueForecast, tierFor } from './aggregate'
import { DAY_MS, MAX_INTERVAL_DAYS, isDue, newMemory, review, type ItemMemory } from './scheduler'
import { buildSession, reasonFor } from './session'

const T0 = 1_700_000_000_000

const mem = (overrides: Partial<ItemMemory> = {}): ItemMemory => ({
  ...newMemory('i', 'sequence', T0),
  lastSeenAt: T0,
  mastery: 50,
  ...overrides,
})

describe('scheduler', () => {
  it('closes 30% of the remaining gap on a correct answer', () => {
    const next = review(newMemory('a', 'sequence', T0), { correct: true, now: T0 })
    expect(next.mastery).toBe(30)
  })

  it('gives less credit when hints were used', () => {
    const one = review(newMemory('a', 'sequence', T0), { correct: true, hints: 1, now: T0 })
    const two = review(newMemory('a', 'sequence', T0), { correct: true, hints: 2, now: T0 })
    expect(one.mastery).toBe(18)
    expect(two.mastery).toBe(10.5)
  })

  it('drops 20% of current mastery on a wrong answer and resets the interval', () => {
    const next = review(mem({ mastery: 50, intervalDays: 12 }), { correct: false, now: T0 })
    expect(next.mastery).toBe(40)
    expect(next.intervalDays).toBe(1)
    expect(next.lapses).toBe(1)
    expect(next.dueAt).toBe(T0 + DAY_MS)
  })

  it('schedules the first success one day out', () => {
    const next = review(newMemory('a', 'sequence', T0), { correct: true, now: T0 })
    expect(next.intervalDays).toBe(1)
  })

  it('grows the interval on later successes', () => {
    const first = review(newMemory('a', 'sequence', T0), { correct: true, now: T0 })
    const second = review(first, { correct: true, now: T0 + DAY_MS })
    expect(second.intervalDays).toBeGreaterThan(first.intervalDays)
  })

  it('rewards a review that arrives at the edge of forgetting more than an early one', () => {
    const base = mem({ intervalDays: 4, mastery: 60 })
    const onTime = review(base, { correct: true, now: base.dueAt })
    const overdue = review(base, { correct: true, now: base.dueAt + 8 * DAY_MS })
    expect(overdue.intervalDays).toBeGreaterThan(onTime.intervalDays)
  })

  it('never schedules beyond the maximum interval', () => {
    const base = mem({ intervalDays: MAX_INTERVAL_DAYS, mastery: 90 })
    const next = review(base, { correct: true, now: base.dueAt + 30 * DAY_MS })
    expect(next.intervalDays).toBe(MAX_INTERVAL_DAYS)
  })

  it('never pushes mastery above 100 or below 0', () => {
    let memory = newMemory('a', 'sequence', T0)
    for (let i = 0; i < 20; i += 1) memory = review(memory, { correct: true, now: T0 })
    expect(memory.mastery).toBeLessThanOrEqual(100)

    let failing = mem({ mastery: 5 })
    for (let i = 0; i < 20; i += 1) failing = review(failing, { correct: false, now: T0 })
    expect(failing.mastery).toBeGreaterThanOrEqual(0)
    expect(failing.ease).toBeGreaterThanOrEqual(1.3)
  })

  it('only counts an item as due once it has been seen and the interval elapsed', () => {
    const unseen = newMemory('a', 'sequence', T0)
    expect(isDue(unseen, T0 + 10 * DAY_MS)).toBe(false)

    const seen = review(unseen, { correct: true, now: T0 })
    expect(isDue(seen, T0)).toBe(false)
    expect(isDue(seen, T0 + DAY_MS)).toBe(true)
  })
})

describe('aggregate', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f']

  it('shows nothing for a concept with no attempts', () => {
    expect(conceptProgress(ids, {}, T0).mastery).toBe(0)
  })

  it('caps mastery by coverage so one easy item cannot max a district', () => {
    const progress = conceptProgress(ids, { a: mem({ itemId: 'a', mastery: 100 }) }, T0)
    expect(progress.seen).toBe(1)
    expect(progress.mastery).toBe(50)
  })

  it('reaches 100 only with every item mastered', () => {
    const memory = Object.fromEntries(ids.map((id) => [id, mem({ itemId: id, mastery: 100 })]))
    expect(conceptProgress(ids, memory, T0).mastery).toBe(100)
  })

  it('lets the weakest item drag the concept down', () => {
    const memory: Record<string, ItemMemory> = {}
    ids.forEach((id, index) => {
      memory[id] = mem({ itemId: id, mastery: index === 0 ? 0 : 100 })
    })
    const progress = conceptProgress(ids, memory, T0)
    expect(progress.mastery).toBeLessThan(90)
    expect(progress.mastery).toBeGreaterThan(40)
  })

  it('maps mastery onto building tiers', () => {
    expect([0, 24, 25, 50, 75, 89, 90, 100].map(tierFor)).toEqual([0, 0, 1, 2, 3, 3, 4, 4])
  })

  it('forecasts which days items fall due', () => {
    const memory = {
      a: mem({ dueAt: T0 + 2 * DAY_MS }),
      b: mem({ dueAt: T0 + 2 * DAY_MS }),
      c: mem({ dueAt: T0 + 5 * DAY_MS }),
    }
    const forecast = dueForecast(['a', 'b', 'c'], memory, T0, 7)
    expect(forecast[2]).toBe(2)
    expect(forecast[5]).toBe(1)
    expect(forecast[0]).toBe(0)
  })
})

describe('session builder', () => {
  const item = (id: string, conceptId: ItemDef['conceptId']): ItemDef => ({
    id,
    conceptId,
    kind: 'choice',
    variant: 'prose',
    prompt: 'q',
    choices: ['a', 'b'],
    answer: 0,
    explain: 'because',
    hint: 'think',
  })

  const items = [
    item('s1', 'sequence'),
    item('s2', 'sequence'),
    item('l1', 'loops'),
    item('l2', 'loops'),
    item('c1', 'conditions'),
    item('v1', 'variables'),
  ]

  it('sorts due items before weak ones and weakest first', () => {
    const memory = {
      s1: mem({ itemId: 's1', mastery: 80, dueAt: T0 + 5 * DAY_MS }),
      s2: mem({ itemId: 's2', mastery: 20, dueAt: T0 - DAY_MS }),
      l1: mem({ itemId: 'l1', mastery: 40, dueAt: T0 + 2 * DAY_MS }),
    }
    const plan = buildSession({ items, memory, now: T0, limit: 2 })
    expect(plan.itemIds[0]).toBe('s2')
    expect(plan.itemIds[1]).toBe('l1')
  })

  it('interleaves concepts instead of stacking one after another', () => {
    const memory = {
      s1: mem({ itemId: 's1', mastery: 10, dueAt: T0 - DAY_MS }),
      s2: mem({ itemId: 's2', mastery: 12, dueAt: T0 - DAY_MS }),
      l1: mem({ itemId: 'l1', mastery: 14, dueAt: T0 - DAY_MS }),
      l2: mem({ itemId: 'l2', mastery: 16, dueAt: T0 - DAY_MS }),
    }
    const plan = buildSession({ items, memory, now: T0, limit: 4 })
    const concepts = plan.itemIds.map((id) => items.find((i) => i.id === id)!.conceptId)
    for (let i = 1; i < concepts.length; i += 1) {
      expect(concepts[i]).not.toBe(concepts[i - 1])
    }
  })

  it('respects the session limit and the unlocked concepts', () => {
    const plan = buildSession({
      items,
      memory: {},
      now: T0,
      limit: 2,
      allowedConcepts: ['sequence', 'loops'],
    })
    expect(plan.itemIds).toHaveLength(2)
    plan.itemIds.forEach((id) => {
      expect(['sequence', 'loops']).toContain(items.find((i) => i.id === id)!.conceptId)
    })
  })

  it('explains why each item was chosen', () => {
    const memory = { s1: mem({ itemId: 's1', mastery: 20, dueAt: T0 - DAY_MS }) }
    const plan = buildSession({ items, memory, now: T0, limit: 2 })
    expect(plan.reasons.s1).toMatch(/review/i)
    expect(reasonFor(items[0]!, {}, T0)).toMatch(/New material/)
  })
})
