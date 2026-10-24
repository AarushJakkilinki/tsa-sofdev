import type { RunResult, Step } from './types'
import { countSteps } from './simulate'

export interface LevelScore {
  solved: boolean
  allBatteries: boolean
  underPar: boolean
  stars: 0 | 1 | 2 | 3
  writtenSteps: number
}

/**
 * Stars come from the run, never from time spent.
 * 1: solved. 2: solved with every battery. 3: solved inside the par step count.
 */
export function scoreLevel(program: Step[], result: RunResult, parSteps: number): LevelScore {
  const solved = result.status === 'complete'
  const allBatteries = solved && result.batteriesLeft === 0
  const writtenSteps = countSteps(program)
  const underPar = solved && writtenSteps <= parSteps
  const stars = Math.min(3, (solved ? 1 : 0) + (allBatteries ? 1 : 0) + (underPar ? 1 : 0))
  return { solved, allBatteries, underPar, writtenSteps, stars: stars as 0 | 1 | 2 | 3 }
}
