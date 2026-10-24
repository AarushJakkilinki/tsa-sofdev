import { describe, expect, it } from 'vitest'
import { countSteps, simulate } from '../engine/puzzle/simulate'
import { executeTests } from '../engine/runner/sandbox'
import {
  CONCEPTS,
  CONCEPT_ORDER,
  EXERCISES,
  ITEMS,
  LESSONS,
  LEVELS,
  itemsFor,
  levelsFor,
} from './index'
import type { Step, StepKind } from './types'

const kindsIn = (steps: Step[]): StepKind[] =>
  steps.flatMap((step) => {
    const children =
      step.k === 'repeat' || step.k === 'while' || step.k === 'define'
        ? step.body
        : step.k === 'if'
          ? [...step.body, ...(step.otherwise ?? [])]
          : []
    return [step.k, ...kindsIn(children)] as StepKind[]
  })

const pointKeys = (points: { x: number; y: number }[]) => points.map((p) => `${p.x},${p.y}`)

describe('content shape', () => {
  it('uses unique ids everywhere', () => {
    const ids = [
      ...ITEMS.map((item) => item.id),
      ...LEVELS.map((level) => level.id),
      ...EXERCISES.map((exercise) => exercise.id),
      ...LESSONS.map((lesson) => lesson.check.id),
    ]
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives every concept a lesson, three levels, six review items and one exercise', () => {
    for (const conceptId of CONCEPT_ORDER) {
      expect(LESSONS.filter((lesson) => lesson.conceptId === conceptId)).toHaveLength(1)
      expect(levelsFor(conceptId)).toHaveLength(3)
      expect(itemsFor(conceptId)).toHaveLength(6)
      expect(EXERCISES.filter((exercise) => exercise.conceptId === conceptId)).toHaveLength(1)
    }
  })

  it('keeps the review pool at thirty items', () => {
    expect(ITEMS).toHaveLength(30)
  })

  it('writes an explanation and a hint for every item', () => {
    for (const item of ITEMS) {
      expect(item.explain.length).toBeGreaterThan(20)
      expect(item.hint.length).toBeGreaterThan(10)
      expect(item.prompt.length).toBeGreaterThan(10)
      if (item.kind === 'choice') {
        expect(item.choices.length).toBeGreaterThan(1)
        expect(item.answer).toBeGreaterThanOrEqual(0)
        expect(item.answer).toBeLessThan(item.choices.length)
        expect(new Set(item.choices).size).toBe(item.choices.length)
      } else {
        expect(item.lines.length).toBeGreaterThan(1)
        expect(new Set(item.lines).size).toBe(item.lines.length)
      }
    }
  })

  it('points every concept at prerequisites that exist', () => {
    const ids = new Set(CONCEPTS.map((concept) => concept.id))
    for (const concept of CONCEPTS) {
      for (const prereq of concept.prereqs) expect(ids.has(prereq)).toBe(true)
    }
  })
})

describe('levels are solvable', () => {
  it.each(LEVELS.map((level) => [level.id, level] as const))(
    '%s can be solved by its reference solution',
    (_id, level) => {
      const result = simulate(level.board, level.solution)
      expect(result.status, result.message).toBe('complete')
      expect(result.batteriesLeft).toBe(0)
    },
  )

  it.each(LEVELS.map((level) => [level.id, level] as const))(
    '%s sets par the reference solution can reach',
    (_id, level) => {
      expect(countSteps(level.solution)).toBeLessThanOrEqual(level.parSteps)
    },
  )

  it.each(LEVELS.map((level) => [level.id, level] as const))(
    '%s only asks for commands it puts on the chip palette',
    (_id, level) => {
      for (const kind of kindsIn(level.solution)) expect(level.palette).toContain(kind)
    },
  )

  it.each(LEVELS.map((level) => [level.id, level] as const))(
    '%s has a board that makes sense',
    (_id, level) => {
      const { board } = level
      const walls = new Set(pointKeys(board.walls))
      const everything = [
        ...board.batteries,
        ...(board.hazards ?? []),
        ...(board.key ? [board.key] : []),
        ...(board.door ? [board.door] : []),
        board.goal,
      ]
      for (const point of everything) {
        expect(point.x).toBeGreaterThanOrEqual(0)
        expect(point.y).toBeGreaterThanOrEqual(0)
        expect(point.x).toBeLessThan(board.width)
        expect(point.y).toBeLessThan(board.height)
        expect(walls.has(`${point.x},${point.y}`)).toBe(false)
      }
      expect(board.start.x).toBeGreaterThanOrEqual(0)
      expect(board.start.x).toBeLessThan(board.width)
      expect(walls.has(`${board.start.x},${board.start.y}`)).toBe(false)
      expect(level.villager.length).toBeGreaterThan(2)
      expect(level.request.length).toBeGreaterThan(10)
    },
  )

  it('orders each concept from one to three', () => {
    for (const conceptId of CONCEPT_ORDER) {
      expect(levelsFor(conceptId).map((level) => level.order)).toEqual([1, 2, 3])
    }
  })
})

describe('code exercises', () => {
  it.each(EXERCISES.map((exercise) => [exercise.id, exercise] as const))(
    '%s passes its own hidden tests with the reference solution',
    (_id, exercise) => {
      const outcome = executeTests(exercise.solution, exercise.tests)
      const failures = outcome.results.filter((result) => !result.passed)
      expect(failures).toEqual([])
    },
  )

  it.each(EXERCISES.map((exercise) => [exercise.id, exercise] as const))(
    '%s fails its tests with the starter code, so it is a real task',
    (_id, exercise) => {
      const outcome = executeTests(exercise.starter, exercise.tests)
      expect(outcome.results.some((result) => !result.passed)).toBe(true)
    },
  )
})

describe('lesson checks', () => {
  it.each(LESSONS.map((lesson) => [lesson.conceptId, lesson] as const))(
    '%s has three cards and a valid check',
    (_id, lesson) => {
      expect(lesson.cards).toHaveLength(3)
      for (const card of lesson.cards) {
        expect(card.title.length).toBeGreaterThan(3)
        expect(card.body.length).toBeGreaterThan(30)
      }
      if (lesson.check.kind === 'choice') {
        expect(lesson.check.answer).toBeLessThan(lesson.check.choices.length)
      }
    },
  )
})
