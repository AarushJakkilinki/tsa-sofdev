import type { Concept, Decoration } from './types'

/**
 * One path, five concepts, in the order a beginner should meet them.
 * Depth before breadth: there is no second language path in this version.
 */
export const CONCEPTS: Concept[] = [
  {
    id: 'sequence',
    name: 'Sequence',
    district: 'Sequence Street',
    building: 'The Cottages',
    kind: 'cottages',
    blurb: 'Commands run in order, one after another.',
    prereqs: [],
    accent: '#2f9e73',
  },
  {
    id: 'loops',
    name: 'Loops',
    district: 'Loop Lane',
    building: 'The Windmill',
    kind: 'windmill',
    blurb: 'Repeat work with a loop instead of copying commands.',
    prereqs: ['sequence'],
    accent: '#3a86c8',
  },
  {
    id: 'conditions',
    name: 'Conditions',
    district: 'Condition Corner',
    building: 'Crossroads Market',
    kind: 'market',
    blurb: 'Let the program choose: if this, then that.',
    prereqs: ['loops'],
    accent: '#d98324',
  },
  {
    id: 'variables',
    name: 'Variables',
    district: 'Variable Vale',
    building: 'The Clock Tower',
    kind: 'clocktower',
    blurb: 'Store a value once, then use it again.',
    prereqs: ['conditions'],
    accent: '#c2547e',
  },
  {
    id: 'functions',
    name: 'Functions',
    district: 'Function Fields',
    building: 'The Workshop',
    kind: 'workshop',
    blurb: 'Name a routine once and call it whenever you need it.',
    prereqs: ['variables'],
    accent: '#4f7f8c',
  },
]

export const CONCEPT_BY_ID = Object.fromEntries(CONCEPTS.map((c) => [c.id, c])) as Record<
  Concept['id'],
  Concept
>

/**
 * One adjustable reward table. Coins buy decorations only, so nothing that
 * teaches is ever locked behind currency.
 */
export const REWARDS = {
  lessonComplete: 8,
  levelFirstClear: 10,
  levelStar: 3,
  exerciseComplete: 12,
  reviewCorrect: 2,
}

export const DECORATIONS: Decoration[] = [
  { id: 'lamps', name: 'Street Lamps', price: 20, blurb: 'Warm light down the main street.' },
  { id: 'orchard', name: 'Orchard', price: 35, blurb: 'Three apple trees beside the Cottages.' },
  { id: 'fountain', name: 'Fountain', price: 50, blurb: 'A stone fountain in the square.' },
]
