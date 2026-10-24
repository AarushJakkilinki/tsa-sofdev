/**
 * Puzzle model: a robot program is a tree of steps, not text.
 * The step tree is what the learner builds with chips, and it is also what the
 * simulator executes. Keeping it structured means a puzzle level can never hang
 * the UI the way arbitrary JavaScript could.
 */

export type Dir = 'N' | 'E' | 'S' | 'W'

/** Things the robot can feel about the square it is on or facing. */
export type Sense =
  | 'wallAhead'
  | 'batteryHere'
  | 'keyHere'
  | 'doorAhead'
  | 'atGoal'
  | 'batteryLeft'
  | 'pathClear'

export type Step =
  | { k: 'forward' }
  | { k: 'turnLeft' }
  | { k: 'turnRight' }
  | { k: 'collect' }
  | { k: 'repeat'; times: number | { var: string }; body: Step[] }
  | { k: 'if'; sense: Sense; body: Step[]; otherwise?: Step[] }
  | { k: 'while'; sense: Sense; body: Step[] }
  | { k: 'setVar'; value: number }
  | { k: 'changeVar'; delta: number }
  | { k: 'define'; name: string; body: Step[] }
  | { k: 'call'; name: string; times: number }

export interface Point {
  x: number
  y: number
}

export interface Board {
  width: number
  height: number
  walls: Point[]
  batteries: Point[]
  hazards?: Point[]
  key?: Point
  door?: Point
  goal: Point
  start: { x: number; y: number; dir: Dir }
}

export type RunStatus = 'complete' | 'blocked' | 'zapped' | 'locked' | 'incomplete' | 'limit'

export interface Frame {
  x: number
  y: number
  dir: Dir
  batteriesLeft: number
  hasKey: boolean
  doorOpen: boolean
  note?: string
}

export interface RunResult {
  status: RunStatus
  frames: Frame[]
  batteriesLeft: number
  message: string
  stepsExecuted: number
}
