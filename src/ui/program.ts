import type { Step } from '../engine/puzzle/types'

/** Immutable edits for the step program. A path is a chain of child indices. */

export function bodyOf(step: Step): Step[] {
  switch (step.k) {
    case 'repeat':
    case 'while':
    case 'define':
    case 'if':
      return step.body
    default:
      return []
  }
}

export function withBody(step: Step, body: Step[]): Step {
  switch (step.k) {
    case 'repeat':
      return { ...step, body }
    case 'while':
      return { ...step, body }
    case 'define':
      return { ...step, body }
    case 'if':
      return { ...step, body }
    default:
      return step
  }
}

export function appendAt(list: Step[], path: number[], step: Step): Step[] {
  if (path.length === 0) return [...list, step]
  const [head, ...rest] = path
  return list.map((item, index) => {
    if (index !== head) return item
    if (rest.length === 0) return withBody(item, [...bodyOf(item), step])
    return withBody(item, appendAt(bodyOf(item), rest, step))
  })
}

export function deleteAt(list: Step[], path: number[]): Step[] {
  const [head, ...rest] = path
  if (head === undefined) return list
  if (rest.length === 0) return list.filter((_, index) => index !== head)
  return list.map((item, index) =>
    index === head ? withBody(item, deleteAt(bodyOf(item), rest)) : item,
  )
}

export function updateAt(list: Step[], path: number[], next: Step): Step[] {
  const [head, ...rest] = path
  if (head === undefined) return list
  if (rest.length === 0) return list.map((item, index) => (index === head ? next : item))
  return list.map((item, index) =>
    index === head ? withBody(item, updateAt(bodyOf(item), rest, next)) : item,
  )
}

export function samePath(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}
