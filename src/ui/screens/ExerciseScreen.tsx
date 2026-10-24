import { useState } from 'react'
import { EXERCISE_BY_ID } from '../../content'
import { runInSandbox, type RunResponse } from '../../engine/runner/client'
import { useStore } from '../../state/store'
import { Button, Card, Feedback } from '../components'

export function ExerciseScreen({ exerciseId, onExit }: { exerciseId: string; onExit: () => void }) {
  const exercise = EXERCISE_BY_ID[exerciseId]
  const { completeExercise } = useStore()
  const [code, setCode] = useState(exercise.starter)
  const [hints, setHints] = useState(0)
  const [running, setRunning] = useState(false)
  const [response, setResponse] = useState<RunResponse | null>(null)

  const passed = response?.results.filter((result) => result.passed).length ?? 0
  const allPassed = Boolean(response && response.results.length > 0 && passed === response.results.length)

  const run = async () => {
    setRunning(true)
    setResponse(null)
    const result = await runInSandbox(code, exercise.tests)
    setResponse(result)
    setRunning(false)
    if (result.results.length > 0 && result.results.every((test) => test.passed)) {
      completeExercise(exercise.id)
    }
  }

  return (
    <div className="shell">
      <div className="stack">
        <div className="spread">
          <Button variant="quiet" size="sm" onClick={onExit}>
            ← Back to town
          </Button>
          <span className="small muted">Code exercise · runs in a sandbox</span>
        </div>
        <h1 style={{ margin: 0 }}>{exercise.title}</h1>

        <div className="level-grid">
          <Card>
            <div className="stack">
              <p>{exercise.brief}</p>
              <div>
                <strong>Tests your code has to pass</strong>
                <ul className="list-clean" style={{ marginTop: 8 }}>
                  {exercise.tests.map((test) => {
                    const result = response?.results.find((entry) => entry.label === test.label)
                    return (
                      <li key={test.label} className="row">
                        <span aria-hidden="true">{result ? (result.passed ? '✅' : '❌') : '•'}</span>
                        <span className="small">{test.label}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
              <div className="row">
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => setHints((value) => Math.min(exercise.hints.length, value + 1))}
                  disabled={hints >= exercise.hints.length}
                >
                  {hints === 0 ? 'Show a hint' : 'Another hint'}
                </Button>
                <span className="small muted">
                  {hints} of {exercise.hints.length} hints used
                </span>
              </div>
              {exercise.hints.slice(0, hints).map((hint) => (
                <p key={hint} className="small muted" style={{ margin: 0 }}>
                  💡 {hint}
                </p>
              ))}
            </div>
          </Card>

          <Card>
            <div className="stack">
              <label htmlFor="code-editor" className="small muted">
                Your JavaScript
              </label>
              <textarea
                id="code-editor"
                className="editor"
                spellCheck={false}
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
              <div className="row">
                <Button variant="primary" onClick={run} disabled={running}>
                  {running ? 'Running…' : 'Run tests'}
                </Button>
                <Button variant="quiet" onClick={() => setCode(exercise.starter)}>
                  Reset code
                </Button>
              </div>

              {response?.error ? (
                <Feedback correct={false} title="The sandbox stopped.">
                  {response.error}
                </Feedback>
              ) : null}

              {response && !response.error ? (
                <Feedback
                  correct={allPassed}
                  title={allPassed ? `${passed} of ${passed} tests pass.` : `${passed} of ${response.results.length} tests pass.`}
                >
                  <ul className="list-clean">
                    {response.results
                      .filter((result) => !result.passed)
                      .map((result) => (
                        <li key={result.label} className="small">
                          <strong>{result.label}</strong> — {result.error}
                        </li>
                      ))}
                    {allPassed ? <li className="small">Exercise complete. Nicely done.</li> : null}
                  </ul>
                </Feedback>
              ) : null}

              {response && response.logs.length > 0 ? (
                <div>
                  <strong className="small">Console</strong>
                  <pre>{response.logs.join('\n')}</pre>
                </div>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
