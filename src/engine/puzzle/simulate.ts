import type { Board, Dir, Frame, Point, RunResult, RunStatus, Sense, Step } from './types'

/** Hard ceiling on executed commands. A wrong `while` stops instead of freezing. */
export const MAX_STEPS = 400

const DELTA: Record<Dir, Point> = {
  N: { x: 0, y: -1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  W: { x: -1, y: 0 },
}

const TURN_LEFT: Record<Dir, Dir> = { N: 'W', W: 'S', S: 'E', E: 'N' }
const TURN_RIGHT: Record<Dir, Dir> = { N: 'E', E: 'S', S: 'W', W: 'N' }

const cellKey = (x: number, y: number) => `${x},${y}`

/**
 * Executes a program against a board and records every frame so the UI can
 * animate the run. Pure and deterministic: no timers, no randomness.
 */
export function simulate(
  board: Board,
  program: Step[],
  options: { maxSteps?: number } = {},
): RunResult {
  const maxSteps = options.maxSteps ?? MAX_STEPS
  const batteries = new Set(board.batteries.map((p) => cellKey(p.x, p.y)))
  const walls = new Set(board.walls.map((p) => cellKey(p.x, p.y)))
  const hazards = new Set((board.hazards ?? []).map((p) => cellKey(p.x, p.y)))
  const doorKey = board.door ? cellKey(board.door.x, board.door.y) : null
  const keyKey = board.key ? cellKey(board.key.x, board.key.y) : null
  const goalKey = cellKey(board.goal.x, board.goal.y)

  const vars: Record<string, number> = {}
  const functions: Record<string, Step[]> = {}
  const frames: Frame[] = []

  let x = board.start.x
  let y = board.start.y
  let dir = board.start.dir
  let hasKey = false
  let doorOpen = false
  let steps = 0
  let status: RunStatus = 'incomplete'
  let message = 'The program ended before Byte reached the goal.'
  let stopped = false

  const here = () => cellKey(x, y)

  const snapshot = (note?: string) => {
    const frame: Frame = { x, y, dir, batteriesLeft: batteries.size, hasKey, doorOpen }
    if (note) frame.note = note
    frames.push(frame)
  }

  const inBounds = (px: number, py: number) =>
    px >= 0 && py >= 0 && px < board.width && py < board.height

  const isDoor = (px: number, py: number) => doorKey !== null && doorKey === cellKey(px, py)

  const isBlocked = (px: number, py: number) =>
    !inBounds(px, py) || walls.has(cellKey(px, py)) || (isDoor(px, py) && !doorOpen)

  const stop = (nextStatus: RunStatus, nextMessage: string) => {
    status = nextStatus
    message = nextMessage
    stopped = true
  }

  const tick = () => {
    steps += 1
    if (steps > maxSteps) {
      stop('limit', 'That program ran too long, so Byte stopped. Look for a loop that never ends.')
    }
  }

  const feel = (sense: Sense): boolean => {
    const d = DELTA[dir]
    const aheadX = x + d.x
    const aheadY = y + d.y
    switch (sense) {
      case 'wallAhead':
        return isBlocked(aheadX, aheadY)
      case 'batteryHere':
        return batteries.has(here())
      case 'keyHere':
        return keyKey !== null && keyKey === here() && !hasKey
      case 'doorAhead':
        return isDoor(aheadX, aheadY) && !doorOpen
      case 'atGoal':
        return here() === goalKey
      case 'batteryLeft':
        return batteries.size > 0
      case 'pathClear':
        return !isBlocked(aheadX, aheadY)
    }
  }

  const moveForward = () => {
    const d = DELTA[dir]
    const nx = x + d.x
    const ny = y + d.y

    if (isDoor(nx, ny) && !doorOpen) {
      if (hasKey) {
        doorOpen = true
        x = nx
        y = ny
        snapshot('The gate opens with the key.')
        return
      }
      stop('locked', 'That gate is locked. Collect the key first.')
      return
    }

    if (isBlocked(nx, ny)) {
      stop('blocked', 'Byte bumped into a wall. Check the route.')
      return
    }

    if (hazards.has(cellKey(nx, ny))) {
      x = nx
      y = ny
      snapshot('Zap!')
      stop('zapped', 'Byte stepped on a hazard. Route around it.')
      return
    }

    x = nx
    y = ny
    snapshot()
  }

  const collect = () => {
    const key = here()
    let picked = false
    if (batteries.delete(key)) picked = true
    if (keyKey !== null && keyKey === key && !hasKey) {
      hasKey = true
      picked = true
    }
    if (picked) snapshot('Picked up.')
  }

  const run = (stepsToRun: Step[]) => {
    for (const step of stepsToRun) {
      if (stopped) return
      tick()
      if (stopped) return
      execute(step)
    }
  }

  function execute(step: Step) {
    switch (step.k) {
      case 'forward':
        moveForward()
        return
      case 'turnLeft':
        dir = TURN_LEFT[dir]
        snapshot()
        return
      case 'turnRight':
        dir = TURN_RIGHT[dir]
        snapshot()
        return
      case 'collect':
        collect()
        return
      case 'setVar':
        vars.v = step.value
        return
      case 'changeVar':
        vars.v = (vars.v ?? 0) + step.delta
        return
      case 'define':
        functions[step.name] = step.body
        return
      case 'call': {
        const body = functions[step.name]
        if (!body) {
          stop('incomplete', `There is no routine called ${step.name} yet. Define it first.`)
          return
        }
        for (let i = 0; i < step.times && !stopped; i += 1) run(body)
        return
      }
      case 'repeat': {
        const times = typeof step.times === 'number' ? step.times : (vars[step.times.var] ?? 0)
        for (let i = 0; i < times && !stopped; i += 1) run(step.body)
        return
      }
      case 'if':
        run(feel(step.sense) ? step.body : (step.otherwise ?? []))
        return
      case 'while':
        while (feel(step.sense) && !stopped) {
          if (step.body.length === 0) {
            tick()
            continue
          }
          run(step.body)
        }
        return
    }
  }

  run(program)

  if (!stopped) {
    if (here() === goalKey && batteries.size === 0) {
      status = 'complete'
      message = 'Delivery made. The villager moves in.'
    } else if (batteries.size > 0) {
      status = 'incomplete'
      message = `${batteries.size} battery${batteries.size === 1 ? '' : 's'} left to collect.`
    } else {
      status = 'incomplete'
      message = 'Byte stopped short of the goal. Keep going.'
    }
  }

  if (frames.length === 0) snapshot()

  return { status, frames, batteriesLeft: batteries.size, message, stepsExecuted: steps }
}

/** Counts the steps the learner actually wrote, which is what the par star measures. */
export function countSteps(program: Step[]): number {
  let total = 0
  for (const step of program) {
    total += 1
    switch (step.k) {
      case 'repeat':
      case 'while':
      case 'define':
        total += countSteps(step.body)
        break
      case 'if':
        total += countSteps(step.body) + countSteps(step.otherwise ?? [])
        break
      default:
        break
    }
  }
  return total
}
