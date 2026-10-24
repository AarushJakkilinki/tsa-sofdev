import { CONCEPTS, CONCEPT_BY_ID, DECORATIONS, REWARDS } from './concepts'
import { EXERCISES } from './exercises'
import { ITEMS } from './items'
import { LESSONS } from './lessons'
import { LEVELS } from './levels'
import type { ConceptId, CodeExercise, ItemDef, Lesson, PuzzleLevel } from './types'

export { CONCEPTS, CONCEPT_BY_ID, DECORATIONS, EXERCISES, ITEMS, LESSONS, LEVELS, REWARDS }
export type { Concept, ConceptId, CodeExercise, ItemDef, Lesson, PuzzleLevel } from './types'

export const CONCEPT_ORDER: ConceptId[] = CONCEPTS.map((concept) => concept.id)

export const LEVEL_BY_ID: Record<string, PuzzleLevel> = Object.fromEntries(
  LEVELS.map((level) => [level.id, level]),
)
export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(
  ITEMS.map((item) => [item.id, item]),
)
export const LESSON_BY_ID: Record<ConceptId, Lesson> = Object.fromEntries(
  LESSONS.map((lesson) => [lesson.conceptId, lesson]),
) as Record<ConceptId, Lesson>
export const EXERCISE_BY_ID: Record<string, CodeExercise> = Object.fromEntries(
  EXERCISES.map((exercise) => [exercise.id, exercise]),
)

export const levelsFor = (conceptId: ConceptId) =>
  LEVELS.filter((level) => level.conceptId === conceptId).sort((a, b) => a.order - b.order)

export const itemsFor = (conceptId: ConceptId) =>
  ITEMS.filter((item) => item.conceptId === conceptId)

export const exerciseFor = (conceptId: ConceptId) =>
  EXERCISES.find((exercise) => exercise.conceptId === conceptId)

export const ITEM_IDS_BY_CONCEPT: Record<ConceptId, string[]> = CONCEPT_ORDER.reduce(
  (acc, conceptId) => {
    acc[conceptId] = itemsFor(conceptId).map((item) => item.id)
    return acc
  },
  {} as Record<ConceptId, string[]>,
)

export const ALL_ITEM_IDS = ITEMS.map((item) => item.id)
export const REVIEW_ITEM_IDS = ITEMS.map((item) => item.id)
