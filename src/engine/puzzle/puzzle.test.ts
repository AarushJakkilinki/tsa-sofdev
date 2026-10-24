import { describe, expect, it } from 'vitest'
import { MAX_STEPS, countSteps, simulate } from './simulate'
import { scoreLevel } from './scoring'
import type { Board, Step } from './types'

const corridor = (extra: Partial<Board> = {}): Board => ({
  width: 4,
  height: 3,
  walls: [],
  batteries: [],
  goal: { x: 3, y: 1 },
  start: { x: 0, y: 1, dir: 'E' },
  ...extra,
})

const fwd = (n: number): Step[] => Array.from({ length: n }, () => ({ k: 'forward' }) as Step)

describe('simulate', () => {
  it('reaches the goal on a clear corridor', () => {
    const result = simulate(corridor(), fwd(3))
    expect(result.status).toBe('complete')
    expect(result.frames.at(-1)?.x).toBe(3)
  })

  it('records a frame per movement so the UI can animate the run', () => {
    const result = simulate(corridor(), [...fwd(1), { k: 'turnLeft' }, { k: 'forward' }])
    expect(result.frames.length).toBe(3)
  })

  it('stops when Byte walks into a wall', () => {
    const result = simulate(corridor({ walls: [{ x: 2, y: 1 }] }), fwd(3))
    expect(result.status).toBe('blocked')
    expect(result.frames.at(-1)?.x).toBe(1)
  })

  it('treats the edge of the board as a wall', () => {
    const result = simulate(corridor(), fwd(9))
    expect(result.status).toBe('blocked')
  })

  it('collects a battery that sits under Byte', () => {
    const result = simulate(corridor({ batteries: [{ x: 1, y: 1 }] }), [
      ...fwd(1),
      { k: 'collect' },
      ...fwd(2),
    ])
    expect(result.status).toBe('complete')
    expect(result.batteriesLeft).toBe(0)
  })

  it('does not complete while a battery is still out there', () => {
    const result = simulate(corridor({ batteries: [{ x: 1, y: 0 }] }), fwd(3))
    expect(result.status).toBe('incomplete')
    expect(result.batteriesLeft).toBe(1)
  })

  it('refuses a locked door without the key', () => {
    const result = simulate(corridor({ door: { x: 2, y: 1 } }), fwd(3))
    expect(result.status).toBe('locked')
  })

  it('opens a door when the key has been collected', () => {
    const result = simulate(
      corridor({ key: { x: 1, y: 1 }, door: { x: 2, y: 1 } }),
      [...fwd(1), { k: 'collect' }, ...fwd(2)],
    )
    expect(result.status).toBe('complete')
    expect(result.frames.some((frame) => frame.doorOpen)).toBe(true)
  })

  it('zaps Byte on a hazard', () => {
    const result = simulate(corridor({ hazards: [{ x: 1, y: 1 }] }), fwd(3))
    expect(result.status).toBe('zapped')
  })

  it('runs a repeat body the requested number of times', () => {
    const result = simulate(corridor(), [{ k: 'repeat', times: 3, body: [{ k: 'forward' }] }])
    expect(result.status).toBe('complete')
  })

  it('reads a repeat count from a variable', () => {
    const result = simulate(corridor(), [
      { k: 'setVar', value: 2 },
      { k: 'repeat', times: { var: 'v' }, body: [{ k: 'forward' }] },
      { k: 'forward' },
    ])
    expect(result.status).toBe('complete')
  })

  it('branches on a sensor with if/else', () => {
    const withWall = simulate(corridor({ walls: [{ x: 1, y: 1 }] }), [
      { k: 'if', sense: 'wallAhead', body: [{ k: 'turnLeft' }], otherwise: [{ k: 'forward' }] },
    ])
    expect(withWall.frames.at(-1)?.dir).toBe('N')

    const noWall = simulate(corridor(), [
      { k: 'if', sense: 'wallAhead', body: [{ k: 'turnLeft' }], otherwise: [{ k: 'forward' }] },
    ])
    expect(noWall.frames.at(-1)?.x).toBe(1)
  })

  it('walks while the path is clear', () => {
    const result = simulate(corridor(), [{ k: 'while', sense: 'pathClear', body: [{ k: 'forward' }] }])
    expect(result.status).toBe('complete')
  })

  it('stops a loop that never ends instead of hanging', () => {
    const result = simulate(corridor(), [
      { k: 'while', sense: 'pathClear', body: [{ k: 'collect' }] },
    ], { maxSteps: 50 })
    expect(result.status).toBe('limit')
    expect(result.stepsExecuted).toBeLessThanOrEqual(51)
  })

  it('uses the default ceiling for runaway programs', () => {
    const result = simulate(corridor(), [{ k: 'while', sense: 'pathClear', body: [] }])
    expect(result.status).toBe('limit')
    expect(result.stepsExecuted).toBe(MAX_STEPS + 1)
  })

  it('calls a defined routine and reports a missing routine', () => {
    const ok = simulate(corridor(), [
      { k: 'define', name: 'go', body: [{ k: 'forward' }] },
      { k: 'call', name: 'go', times: 3 },
    ])
    expect(ok.status).toBe('complete')

    const missing = simulate(corridor(), [{ k: 'call', name: 'nope', times: 1 }])
    expect(missing.status).toBe('incomplete')
    expect(missing.message).toMatch(/no routine called nope/)
  })

  it('counts written steps, not executed steps', () => {
    const program: Step[] = [
      { k: 'repeat', times: 5, body: [{ k: 'forward' }, { k: 'collect' }] },
      { k: 'if', sense: 'batteryHere', body: [{ k: 'collect' }] },
    ]
    expect(countSteps(program)).toBe(5)
  })
})

describe('scoreLevel', () => {
  const levelPar = 3

  it('awards three stars for a solved, complete, short program', () => {
    const board = corridor({ batteries: [{ x: 1, y: 1 }] })
    const program: Step[] = [...fwd(1), { k: 'collect' }, ...fwd(2)]
    const score = scoreLevel(program, simulate(board, program), 4)
    expect(score.solved).toBe(true)
    expect(score.stars).toBe(3)
  })

  it('withholds stars for an unsolved run', () => {
    const program = fwd(1)
    const score = scoreLevel(program, simulate(corridor(), program), levelPar)
    expect(score.stars).toBe(0)
  })

  it('drops the par star when the program is longer than par', () => {
    const program = fwd(3)
    const score = scoreLevel(program, simulate(corridor(), program), 1)
    expect(score.solved).toBe(true)
    expect(score.underPar).toBe(false)
    expect(score.stars).toBe(2)
  })
})
