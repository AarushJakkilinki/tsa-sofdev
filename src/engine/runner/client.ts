import type { TestCase, TestResult } from './sandbox'

export interface RunResponse {
  timedOut: boolean
  results: TestResult[]
  logs: string[]
  error?: string
}

const CLIENT_TIMEOUT_MS = 5000

/**
 * Runs learner code in a Worker. The Worker is thrown away after every run, so
 * nothing a program does can survive into the next one.
 */
export function runInSandbox(code: string, tests: TestCase[]): Promise<RunResponse> {
  return new Promise((resolve) => {
    let worker: Worker
    try {
      worker = new Worker(new URL('./runner.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      resolve({
        timedOut: false,
        results: [],
        logs: [],
        error: 'This browser blocked the code sandbox, so your program could not run.',
      })
      return
    }

    let settled = false
    const finish = (payload: RunResponse) => {
      if (settled) return
      settled = true
      clearTimeout(guard)
      worker.terminate()
      resolve(payload)
    }

    // Belt and braces: the Worker closes itself, and the page also gives up.
    const guard = setTimeout(() => {
      finish({
        timedOut: true,
        results: [],
        logs: [],
        error: 'Your program took too long and was stopped. Check for a loop that never ends.',
      })
    }, CLIENT_TIMEOUT_MS)

    worker.onmessage = (event: MessageEvent) => finish(event.data as RunResponse)
    worker.onerror = () =>
      finish({ timedOut: false, results: [], logs: [], error: 'Your program crashed.' })

    worker.postMessage({ code, tests })
  })
}
