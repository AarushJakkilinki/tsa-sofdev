import { describe, expect, it } from 'vitest'
import { executeTests } from './sandbox'

const tests = [
  { label: 'adds', code: 'if (add(1, 2) !== 3) throw new Error("expected 3")' },
  { label: 'handles zero', code: 'if (add(0, 0) !== 0) throw new Error("expected 0")' },
]

describe('executeTests', () => {
  it('passes every test for working code', () => {
    const outcome = executeTests('function add(a, b) { return a + b }', tests)
    expect(outcome.results.every((result) => result.passed)).toBe(true)
  })

  it('reports the failing test and keeps the rest running', () => {
    const outcome = executeTests('function add(a, b) { return a - b }', tests)
    expect(outcome.results[0]?.passed).toBe(false)
    expect(outcome.results[0]?.error).toMatch(/expected 3/)
    expect(outcome.results[1]?.passed).toBe(true)
  })

  it('turns a syntax error into a readable failure', () => {
    const outcome = executeTests('function add(a, b) { return a + ', tests)
    expect(outcome.results[0]?.passed).toBe(false)
    expect(outcome.results[0]?.error).toBeTruthy()
  })

  it('refuses to run when there is no code', () => {
    const outcome = executeTests('   ', tests)
    expect(outcome.results[0]?.error).toMatch(/no code/i)
  })

  it('captures console output for the console panel', () => {
    const logs: string[] = []
    executeTests('console.log("hello", 42)', [], (line) => logs.push(line))
    expect(logs).toEqual([])
    executeTests('console.log("hello", 42)', tests, (line) => logs.push(line))
    expect(logs[0]).toBe('hello 42')
  })

  it('does not leak state between tests', () => {
    const outcome = executeTests(
      'let calls = 0; function one() { calls += 1; return 1 }',
      [
        { label: 'first', code: 'one(); if (calls !== 1) throw new Error("leaked " + calls)' },
        { label: 'second', code: 'one(); if (calls !== 1) throw new Error("leaked " + calls)' },
      ],
    )
    expect(outcome.results.every((result) => result.passed)).toBe(true)
  })
})
