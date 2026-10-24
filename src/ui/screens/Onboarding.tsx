import { useState } from 'react'
import { useStore } from '../../state/store'
import { Byte, Button, Card } from '../components'

const GOALS = [
  { id: 'new', label: 'I am new to code' },
  { id: 'some', label: 'I know a little' },
  { id: 'practice', label: 'I want to practise recall' },
]

export function Onboarding({ onDone }: { onDone: () => void }) {
  const { finishIntro, save } = useStore()
  const [name, setName] = useState(save.townName)
  const [goal, setGoal] = useState('new')

  return (
    <div className="shell" style={{ maxWidth: 620 }}>
      <div className="stack">
        <div className="row" style={{ gap: 14 }}>
          <Byte mood="happy" size={72} />
          <div>
            <h1 style={{ marginBottom: 2 }}>Welcome to CodeUp</h1>
            <p className="muted" style={{ margin: 0 }}>
              Learn to code by giving Byte small jobs. Every building in your town is something you
              have actually mastered.
            </p>
          </div>
        </div>

        <Card>
          <div className="stack">
            <label htmlFor="town-name">
              <strong>What is your town called?</strong>
            </label>
            <input
              id="town-name"
              value={name}
              maxLength={24}
              onChange={(event) => setName(event.target.value)}
              placeholder="Byteburg"
              style={{ padding: '10px 12px' }}
            />
            <div>
              <strong>Where are you starting?</strong>
              <p className="small muted">
                This only sets what Byte says to you. The mastery map decides the rest.
              </p>
              <div className="row">
                {GOALS.map((item) => (
                  <button
                    key={item.id}
                    className="chip"
                    aria-pressed={goal === item.id}
                    style={goal === item.id ? { background: 'var(--grass)' } : undefined}
                    onClick={() => setGoal(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="row">
              <Button
                variant="primary"
                size="xl"
                onClick={() => {
                  finishIntro(name, goal)
                  onDone()
                }}
              >
                Build my town
              </Button>
              <span className="small muted">No account, no internet needed.</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
