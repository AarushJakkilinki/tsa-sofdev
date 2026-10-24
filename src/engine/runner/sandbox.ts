/**
 * The sandbox is two pieces: pure execution (this file, unit tested) and a
 * Worker wrapper (runner.worker.ts) that owns the hard timeout. Keeping the
 * execution pure means the test suite can prove the checking logic works without
 * a browser, and the Worker means a runaway loop can never freeze the game.
 */

export interface TestCase {
  label: string
  code: string
}

export interface TestResult {
  label: string
  passed: boolean
  error?: string
}

export interface SandboxOutcome {
  results: TestResult[]
}

export const MAX_LOG_LINES = 40

function makeConsole(sink: (line: string) => void) {
  const write = (prefix: string) => (...args: unknown[]) => {
    sink(prefix + args.map((value) => format(value)).join(' '))
  }
  return { log: write(''), info: write(''), warn: write('warn: '), error: write('error: ') }
}

function format(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return String(value)
  if (value === undefined) return 'undefined'
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}

/**
 * Each test gets a fresh scope containing the learner's code, so a failure in
 * one test cannot leak into the next.
 */
export function executeTests(
  userCode: string,
  tests: TestCase[],
  sink: (line: string) => void = () => {},
): SandboxOutcome {
  if (!userCode.trim()) {
    return {
      results: tests.map((test) => ({
        label: test.label,
        passed: false,
        error: 'There is no code to run yet.',
      })),
    }
  }

  const results = tests.map((test) => {
    try {
      const runner = new Function(
        'console',
        `"use strict";\n${userCode}\n;\n${test.code}\n`,
      ) as (console: ReturnType<typeof makeConsole>) => void
      runner(makeConsole(sink))
      return { label: test.label, passed: true }
    } catch (error) {
      return {
        label: test.label,
        passed: false,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  })

  return { results }
}
