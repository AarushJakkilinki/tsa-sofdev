import { useState } from 'react'
import { CONCEPT_BY_ID, LESSON_BY_ID } from '../../content'
import type { ConceptId } from '../../content'
import { useStore } from '../../state/store'
import { Byte, Button, Card, Code } from '../components'
import { ItemView } from '../items'

export function LessonScreen({ conceptId, onExit }: { conceptId: ConceptId; onExit: () => void }) {
  const { completeLesson, recordAttempt } = useStore()
  const lesson = LESSON_BY_ID[conceptId]
  const concept = CONCEPT_BY_ID[conceptId]
  const [index, setIndex] = useState(0)
  const [checking, setChecking] = useState(false)

  const card = lesson.cards[index]
  const isLastCard = index === lesson.cards.length - 1

  const finish = () => {
    completeLesson(conceptId)
    onExit()
  }

  if (checking) {
    return (
      <div className="shell" style={{ maxWidth: 720 }}>
        <div className="stack">
          <Button
            variant="quiet"
            size="sm"
            onClick={() => setChecking(false)}
            style={{ alignSelf: 'flex-start' }}
          >
            ← Back to the cards
          </Button>
          <h1 style={{ marginBottom: 0 }}>Quick check</h1>
          <p className="muted" style={{ marginTop: 0 }}>
            One question, then the district unlocks.
          </p>
          <Card>
            <ItemView
              item={lesson.check}
              onGraded={(correct, hints) =>
                recordAttempt(lesson.check.id, conceptId, correct, hints)
              }
              onNext={finish}
              nextLabel="Finish lesson"
            />
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="shell" style={{ maxWidth: 720 }}>
      <div className="stack">
        <div className="spread">
          <div>
            <p className="small muted" style={{ margin: 0 }}>
              {concept.district} · lesson
            </p>
            <h1 style={{ margin: 0 }}>{lesson.title}</h1>
          </div>
          <Byte mood="think" size={54} />
        </div>

        <div className="row" aria-hidden="true">
          {lesson.cards.map((_, dot) => (
            <span
              key={dot}
              style={{
                width: 34,
                height: 6,
                borderRadius: 99,
                background: dot <= index ? 'var(--primary)' : 'var(--line-soft)',
              }}
            />
          ))}
        </div>

        <Card>
          <div className="stack">
            <h2 style={{ marginBottom: 0 }}>{card?.title}</h2>
            <p>{card?.body}</p>
            {card?.code ? <Code code={card.code} /> : null}
          </div>
        </Card>

        <div className="row">
          <Button variant="quiet" onClick={() => (index === 0 ? onExit() : setIndex(index - 1))}>
            {index === 0 ? 'Leave' : 'Back'}
          </Button>
          {isLastCard ? (
            <Button variant="primary" onClick={() => setChecking(true)}>
              Take the check
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setIndex(index + 1)}>
              Next card
            </Button>
          )}
          <span className="small muted">
            Card {index + 1} of {lesson.cards.length}
          </span>
        </div>
      </div>
    </div>
  )
}
