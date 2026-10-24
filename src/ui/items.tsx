import { useMemo, useState } from 'react'
import type { ItemDef } from '../content'
import { Button, Code, Feedback } from './components'

interface ItemViewProps {
  item: ItemDef
  onGraded: (correct: boolean, hints: number) => void
  onNext: () => void
  nextLabel?: string
  /** Shown under the prompt so the learner knows why this item came up. */
  reason?: string
}

function shuffle<T>(input: T[], seed: string): T[] {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 100000
  const output = [...input]
  for (let i = output.length - 1; i > 0; i -= 1) {
    hash = (hash * 1103515245 + 12345) % 2147483647
    const j = hash % (i + 1)
    const a = output[i]!
    output[i] = output[j]!
    output[j] = a
  }
  return output
}

export function ItemView({ item, onGraded, onNext, nextLabel = 'Continue', reason }: ItemViewProps) {
  const [hints, setHints] = useState(0)
  const [graded, setGraded] = useState<boolean | null>(null)

  const grade = (correct: boolean) => {
    if (graded !== null) return
    setGraded(correct)
    onGraded(correct, hints)
  }

  const hintButton = (
    <Button
      variant="quiet"
      size="sm"
      onClick={() => setHints((value) => Math.min(2, value + 1))}
      disabled={graded !== null}
    >
      {hints === 0 ? 'Hint' : hints === 1 ? 'Another hint' : 'No more hints'}
    </Button>
  )

  const hintText =
    hints === 0 ? null : (
      <p className="small muted" style={{ marginTop: 10 }}>
        <strong>Hint:</strong> {item.hint}
      </p>
    )

  return (
    <div className="stack">
      {reason ? <p className="small muted">{reason}</p> : null}
      {item.code ? <Code code={item.code} /> : null}
      <h3 style={{ marginBottom: 4 }}>{item.prompt}</h3>

      {item.kind === 'choice' ? (
        <ChoiceBody item={item} graded={graded} onAnswer={grade} />
      ) : (
        <OrderBody item={item} graded={graded} onAnswer={grade} />
      )}

      {graded === null ? (
        <div className="row">
          {hintButton}
          <span className="small muted">Hints lower the mastery you gain, they do not cost coins.</span>
        </div>
      ) : (
        <Feedback correct={graded} title={graded ? 'Nice, that is right.' : 'Not quite.'}>
          {item.explain}
        </Feedback>
      )}

      {hintText}

      {graded !== null ? (
        <div className="row">
          <Button variant="primary" onClick={onNext}>
            {nextLabel}
          </Button>
        </div>
      ) : null}
    </div>
  )
}

function ChoiceBody({
  item,
  graded,
  onAnswer,
}: {
  item: Extract<ItemDef, { kind: 'choice' }>
  graded: boolean | null
  onAnswer: (correct: boolean) => void
}) {
  const [selected, setSelected] = useState<number | null>(null)

  return (
    <div className="choices" role="group" aria-label="Answers">
      {item.choices.map((choice, index) => {
        const state =
          graded === null
            ? undefined
            : index === item.answer
              ? 'correct'
              : index === selected
                ? 'wrong'
                : undefined
        return (
          <button
            key={choice}
            className="choice"
            data-state={state}
            disabled={graded !== null}
            aria-pressed={selected === index}
            onClick={() => {
              setSelected(index)
              onAnswer(index === item.answer)
            }}
          >
            <span className="choice-key">{String.fromCharCode(65 + index)}</span>
            <span className={item.variant === 'findbug' || item.variant === 'predict' ? 'mono' : ''}>
              {choice}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function OrderBody({
  item,
  graded,
  onAnswer,
}: {
  item: Extract<ItemDef, { kind: 'order' }>
  graded: boolean | null
  onAnswer: (correct: boolean) => void
}) {
  const initial = useMemo(() => shuffle(item.lines, item.id), [item.lines, item.id])
  const [order, setOrder] = useState<string[]>(initial)

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= order.length) return
    const next = [...order]
    const temp = next[index]!
    next[index] = next[target]!
    next[target] = temp
    setOrder(next)
  }

  const check = () => {
    const correct = order.every((line, index) => line === item.lines[index])
    onAnswer(correct)
  }

  return (
    <div className="stack">
      <ol className="list-clean" style={{ margin: 0, paddingLeft: 0 }}>
        {order.map((line, index) => (
          <li key={`${line}-${index}`} className="order-line">
            <span className="small muted" aria-hidden="true">
              {index + 1}
            </span>
            <span className="mono">{line}</span>
            <button
              className="icon-btn"
              aria-label={`Move line ${index + 1} up`}
              onClick={() => move(index, -1)}
              disabled={graded !== null || index === 0}
            >
              ↑
            </button>
            <button
              className="icon-btn"
              aria-label={`Move line ${index + 1} down`}
              onClick={() => move(index, 1)}
              disabled={graded !== null || index === order.length - 1}
            >
              ↓
            </button>
          </li>
        ))}
      </ol>
      {graded === null ? (
        <div className="row">
          <Button onClick={check}>Check order</Button>
        </div>
      ) : null}
    </div>
  )
}
