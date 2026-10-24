import { executeTests, MAX_LOG_LINES, type TestCase } from './sandbox'

/** Minimal worker surface, so this file needs no extra DOM type library. */
const workerScope = self as unknown as {
  postMessage: (value: unknown) => void
  addEventListener: (type: 'message', listener: (event: MessageEvent) => void) => void
  close?: () => void
}

export const WORKER_TIMEOUT_MS = 2000

workerScope.addEventListener('message', (event: MessageEvent) => {
  const payload = event.data as { code: string; tests: TestCase[] }
  const logs: string[] = []

  const guard = setTimeout(() => {
    workerScope.postMessage({
      timedOut: true,
      results: [],
      logs: [...logs, 'Stopped after 2 seconds. Is there a loop that never ends?'],
    })
    workerScope.close?.()
  }, WORKER_TIMEOUT_MS)

  const outcome = executeTests(payload.code, payload.tests, (line) => {
    if (logs.length < MAX_LOG_LINES) logs.push(line)
  })

  clearTimeout(guard)
  workerScope.postMessage({ timedOut: false, results: outcome.results, logs })
})
