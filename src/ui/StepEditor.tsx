import { useState } from 'react'
import type { PuzzleLevel, StepKind } from '../content'
import type { Sense, Step } from '../engine/puzzle/types'
import { countSteps } from '../engine/puzzle/simulate'
import { appendAt, bodyOf, deleteAt, samePath, updateAt } from './program'

const LABELS: Record<StepKind, string> = {
  forward: 'Forward',
  turnLeft: 'Turn left',
  turnRight: 'Turn right',
  collect: 'Collect',
  repeat: 'Repeat',
  if: 'If',
  while: 'While',
  setVar: 'Set var',
  define: 'Define',
  call: 'Call',
}

const SENSES: { id: Sense; label: string }[] = [
  { id: 'wallAhead', label: 'wall ahead' },
  { id: 'pathClear', label: 'path clear' },
  { id: 'batteryHere', label: 'battery here' },
  { id: 'keyHere', label: 'key here' },
  { id: 'doorAhead', label: 'gate ahead' },
  { id: 'atGoal', label: 'at goal' },
  { id: 'batteryLeft', label: 'batteries left' },
]

function definedNames(steps: Step[]): string[] {
  const names: string[] = []
  const walk = (list: Step[]) => {
    for (const step of list) {
      if (step.k === 'define') names.push(step.name)
      walk(bodyOf(step))
    }
  }
  walk(steps)
  return names
}

function makeStep(kind: StepKind, program: Step[]): Step {
  switch (kind) {
    case 'forward':
      return { k: 'forward' }
    case 'turnLeft':
      return { k: 'turnLeft' }
    case 'turnRight':
      return { k: 'turnRight' }
    case 'collect':
      return { k: 'collect' }
    case 'repeat':
      return { k: 'repeat', times: 2, body: [] }
    case 'if':
      return { k: 'if', sense: 'wallAhead', body: [] }
    case 'while':
      return { k: 'while', sense: 'pathClear', body: [] }
    case 'setVar':
      return { k: 'setVar', value: 4 }
    case 'define':
      return { k: 'define', name: `routine${definedNames(program).length + 1}`, body: [] }
    case 'call':
      return { k: 'call', name: definedNames(program)[0] ?? 'routine1', times: 2 }
  }
}

interface StepEditorProps {
  level: PuzzleLevel
  program: Step[]
  onChange: (next: Step[]) => void
}

export function StepEditor({ level, program, onChange }: StepEditorProps) {
  const [target, setTarget] = useState<number[] | null>(null)
  const place = target ?? []
  const names = definedNames(program)

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <strong>Program</strong>
        <span className="small muted">
          {countSteps(program)} steps · par {level.parSteps}
        </span>
      </div>

      <div className="palette">
        {level.palette.map((kind) => (
          <button key={kind} className="chip" onClick={() => onChange(appendAt(program, place, makeStep(kind, program)))}>
            + {LABELS[kind]}
          </button>
        ))}
      </div>

      <div className="row small muted">
        Adding to: <strong>{target === null ? 'top level' : 'the selected block'}</strong>
        {target !== null ? (
          <button className="chip" onClick={() => setTarget(null)}>
            back to top level
          </button>
        ) : null}
      </div>

      <div className="program">
        {program.length === 0 ? (
          <p className="small muted">Tap a command above to start. Byte runs them from the top.</p>
        ) : (
          program.map((step, index) => (
            <StepRow
              key={index}
              step={step}
              path={[index]}
              target={target}
              names={names}
              onTarget={setTarget}
              onChange={onChange}
              program={program}
            />
          ))
        )}
      </div>
    </div>
  )
}

function StepRow({
  step,
  path,
  target,
  names,
  onTarget,
  onChange,
  program,
}: {
  step: Step
  path: number[]
  target: number[] | null
  names: string[]
  onTarget: (next: number[] | null) => void
  onChange: (next: Step[]) => void
  program: Step[]
}) {
  const isBlock = bodyOf(step).length > 0 || ['repeat', 'if', 'while', 'define'].includes(step.k)
  const isTarget = target !== null && samePath(target, path)
  const update = (next: Step) => onChange(updateAt(program, path, next))

  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className={`step${isTarget ? ' step-target' : ''}`}>
        <span className="step-label">{LABELS[step.k as StepKind]}</span>

        {step.k === 'repeat' ? (
          <label className="row small">
            <input
              type="number"
              min={0}
              max={20}
              value={typeof step.times === 'number' ? step.times : 0}
              onChange={(event) => update({ ...step, times: Number(event.target.value) })}
              aria-label="Repeat count"
            />
            <button
              className="chip"
              onClick={() =>
                update({ ...step, times: typeof step.times === 'number' ? { var: 'v' } : 2 })
              }
            >
              {typeof step.times === 'number' ? 'fixed count' : 'uses variable'}
            </button>
          </label>
        ) : null}

        {step.k === 'if' || step.k === 'while' ? (
          <select
            value={step.sense}
            onChange={(event) => update({ ...step, sense: event.target.value as Sense })}
            aria-label="Condition"
          >
            {SENSES.map((sense) => (
              <option key={sense.id} value={sense.id}>
                {sense.label}
              </option>
            ))}
          </select>
        ) : null}

        {step.k === 'setVar' ? (
          <input
            type="number"
            value={step.value}
            onChange={(event) => update({ ...step, value: Number(event.target.value) })}
            aria-label="Variable value"
          />
        ) : null}

        {step.k === 'define' ? (
          <input
            value={step.name}
            size={8}
            onChange={(event) => update({ ...step, name: event.target.value.slice(0, 10) })}
            aria-label="Routine name"
          />
        ) : null}

        {step.k === 'call' ? (
          <label className="row small">
            <select
              value={step.name}
              onChange={(event) => update({ ...step, name: event.target.value })}
              aria-label="Routine to call"
            >
              {names.length === 0 ? <option value={step.name}>{step.name} (not defined)</option> : null}
              {names.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            x
            <input
              type="number"
              min={1}
              max={20}
              value={step.times}
              onChange={(event) => update({ ...step, times: Number(event.target.value) })}
              aria-label="Call count"
            />
          </label>
        ) : null}

        <span style={{ flex: 1 }} />
        {isBlock ? (
          <button
            className="icon-btn"
            aria-label="Add commands inside this block"
            aria-pressed={isTarget}
            onClick={() => onTarget(isTarget ? null : path)}
          >
            ▸
          </button>
        ) : null}
        <button
          className="icon-btn"
          aria-label="Delete this step"
          onClick={() => onChange(deleteAt(program, path))}
        >
          ✕
        </button>
      </div>

      {bodyOf(step).length > 0 ? (
        <div className="step-body">
          {bodyOf(step).map((child, index) => (
            <StepRow
              key={index}
              step={child}
              path={[...path, index]}
              target={target}
              names={names}
              onTarget={onTarget}
              onChange={onChange}
              program={program}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
