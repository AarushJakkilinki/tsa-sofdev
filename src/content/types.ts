import type { Board, Step } from '../engine/puzzle/types'

/** The concept graph. Every piece of content hangs off exactly one of these. */
export type ConceptId = 'sequence' | 'loops' | 'conditions' | 'variables' | 'functions'

export type BuildingKind = 'cottages' | 'windmill' | 'market' | 'clocktower' | 'workshop'

export interface Concept {
  id: ConceptId
  name: string
  district: string
  building: string
  kind: BuildingKind
  blurb: string
  prereqs: ConceptId[]
  accent: string
}

export interface LessonCard {
  title: string
  body: string
  code?: string
}

export type ItemVariant = 'prose' | 'code' | 'blank' | 'findbug' | 'predict'

export interface BaseItem {
  id: string
  conceptId: ConceptId
  prompt: string
  explain: string
  hint: string
  /** Optional code block shown above the prompt. */
  code?: string
}

/** One tappable-candidates component covers multiple choice, fill-in-the-blank,
 *  find-the-bug and predict-the-output. The variant only changes presentation. */
export interface ChoiceItem extends BaseItem {
  kind: 'choice'
  variant: ItemVariant
  choices: string[]
  answer: number
}

/** Put the lines back in order. Reordered with buttons so it stays keyboard friendly. */
export interface OrderItem extends BaseItem {
  kind: 'order'
  lines: string[]
}

export type ItemDef = ChoiceItem | OrderItem

export interface Lesson {
  conceptId: ConceptId
  title: string
  intro: string
  cards: LessonCard[]
  check: ItemDef
}

export type StepKind =
  | 'forward'
  | 'turnLeft'
  | 'turnRight'
  | 'collect'
  | 'repeat'
  | 'if'
  | 'while'
  | 'setVar'
  | 'define'
  | 'call'

export interface PuzzleLevel {
  id: string
  conceptId: ConceptId
  order: number
  title: string
  /** Each level is a villager's request, which is why the villager moves in. */
  villager: string
  request: string
  board: Board
  palette: StepKind[]
  /** Step count that earns the third star. */
  parSteps: number
  /** Reference solution. The content test proves every level is solvable with it. */
  solution: Step[]
  hint: string
}

export interface CodeExercise {
  id: string
  conceptId: ConceptId
  title: string
  brief: string
  starter: string
  hints: string[]
  tests: { label: string; code: string }[]
  /** Reference solution, executed by the content test to prove the tests agree. */
  solution: string
}

export interface Decoration {
  id: string
  name: string
  price: number
  blurb: string
}
