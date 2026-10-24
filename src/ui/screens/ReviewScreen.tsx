import { useEffect, useMemo, useState } from 'react'
import { CONCEPTS, CONCEPT_BY_ID, CONCEPT_ORDER, ITEMS, ITEM_BY_ID } from '../../content'
import type { ConceptId } from '../../content'
import { unlockedConcepts } from '../../engine/mastery/aggregate'
import { buildSession } from '../../engine/mastery/session'
import { useStore } from '../../state/store'
import { Byte, Button, Card, Pill, Stars } from '../components'
import { ItemView } from '../items'

const BASH_SECONDS = 12

export function ReviewScreen({ mode, onExit }: { mode: 'review' | 'bash'; onExit: () => void }) {
  const { save, now, progress, recordAttempt } = useStore()
  const [index, setIndex] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [done, setDone] = useState(false)
  const [seconds, setSeconds] = useState(BASH_SECONDS)

  const masteryByConcept = Object.fromEntries(
    CONCEPT_ORDER.map((id) => [id, progress[id].mastery]),
  ) as Record<ConceptId, number>
  const allowed = unlockedConcepts(CONCEPTS, masteryByConcept)

  const plan = useMemo(
    () =>
      buildSession({
        items: ITEMS,
        memory: save.items,
        now,
        limit: mode === 'bash' ? 8 : 6,
        allowedConcepts: allowed,
      }),
    // Rebuilding mid-session would reshuffle the queue, so only build on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const currentId = plan.itemIds[index]
  const item = currentId ? ITEM_BY_ID[currentId] : undefined

  useEffect(() => {
    if (mode !== 'bash' || done || !item) return
    setSeconds(BASH_SECONDS)
    const timer = setInterval(() => {
      setSeconds((value) => {
        if (value <= 1) {
          setCombo(0)
          return BASH_SECONDS
        }
        return value - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [mode, done, item])

  const next = () => {
    if (index + 1 >= plan.itemIds.length) setDone(true)
    else setIndex(index + 1)
  }

  if (plan.itemIds.length === 0 || !item) {
    return (
      <div className="shell" style={{ maxWidth: 640 }}>
        <Card>
          <div className="stack">
            <h1 style={{ marginBottom: 0 }}>Nothing is due right now.</h1>
            <p className="muted">
              That means everything you have practised is still fresh. Finish a lesson or a level to
              give the engine something to schedule.
            </p>
            <div className="row">
              <Button variant="primary" onClick={onExit}>
                Back to town
              </Button>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  if (done) {
    const total = plan.itemIds.length
    const conceptsInPlay = Array.from(
      new Set(plan.itemIds.map((id) => ITEM_BY_ID[id]?.conceptId).filter(Boolean)),
    ) as ConceptId[]
    return (
      <div className="shell" style={{ maxWidth: 720 }}>
        <div className="stack">
          <div className="row">
            <Byte mood="cheer" size={64} />
            <div>
              <h1 style={{ marginBottom: 0 }}>
                {mode === 'bash' ? 'Bug Bash cleared' : 'Review done'}
              </h1>
              <p className="muted" style={{ margin: 0 }}>
                {correctCount} of {total} right{bestCombo > 1 ? `, best combo ${bestCombo}` : ''}.
              </p>
            </div>
          </div>

          <Card>
            <div className="stack">
              <h2 style={{ marginBottom: 0 }}>Where that leaves your town</h2>
              {conceptsInPlay.map((conceptId) => (
                <div key={conceptId} className="row" style={{ justifyContent: 'space-between' }}>
                  <span>{CONCEPT_BY_ID[conceptId].district}</span>
                  <Pill tone={progress[conceptId].due > 0 ? 'due' : 'good'}>
                    {progress[conceptId].mastery}% mastered
                  </Pill>
                </div>
              ))}
              <p className="small muted" style={{ margin: 0 }}>
                Each item now has its own next review date. Come back when the windows dim.
              </p>
            </div>
          </Card>

          <div className="row">
            <Button variant="primary" onClick={onExit}>
              Back to town
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="shell" style={{ maxWidth: 720 }}>
      <div className="stack">
        <div className="spread">
          <Button variant="quiet" size="sm" onClick={onExit}>
            ← Leave session
          </Button>
          <span className="small muted">
            {mode === 'bash' ? 'Bug Bash' : 'Review'} · {index + 1} of {plan.itemIds.length}
          </span>
        </div>

        {mode === 'bash' ? (
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Pill tone={combo > 0 ? 'good' : 'plain'}>combo {combo}</Pill>
            <span className="small muted">
              The clock only breaks your combo. It never takes away review credit.
            </span>
            <Pill tone={seconds <= 4 ? 'due' : 'plain'}>{seconds}s</Pill>
          </div>
        ) : null}

        <Card>
          <ItemView
            key={item.id}
            item={item}
            reason={plan.reasons[item.id]}
            onGraded={(correct, hints) => {
              recordAttempt(item.id, item.conceptId, correct, hints)
              if (correct) {
                setCorrectCount((value) => value + 1)
                setCombo((value) => {
                  const nextCombo = value + 1
                  setBestCombo((best) => Math.max(best, nextCombo))
                  return nextCombo
                })
              } else {
                setCombo(0)
              }
            }}
            onNext={next}
            nextLabel={index + 1 >= plan.itemIds.length ? 'Finish session' : 'Next item'}
          />
        </Card>

        <div className="row small muted">
          <Stars count={0} />
          <span>
            {plan.reasons[item.id] ?? 'Chosen by the scheduler.'}
          </span>
        </div>
      </div>
    </div>
  )
}
