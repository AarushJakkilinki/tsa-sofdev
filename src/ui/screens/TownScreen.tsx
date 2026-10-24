import { useMemo, useRef, useState } from 'react'
import {
  CONCEPTS,
  CONCEPT_BY_ID,
  CONCEPT_ORDER,
  DECORATIONS,
  EXERCISE_BY_ID,
  levelsFor,
} from '../../content'
import type { ConceptId } from '../../content'
import { unlockedConcepts } from '../../engine/mastery/aggregate'
import { useStore } from '../../state/store'
import { Town } from '../../town/Town'
import { Byte, Button, Card, Pill, Stars } from '../components'

export type TownRoute =
  | { name: 'lesson'; concept: ConceptId }
  | { name: 'level'; id: string }
  | { name: 'exercise'; id: string }
  | { name: 'review'; mode: 'review' | 'bash' }
  | { name: 'progress' }
  | { name: 'settings' }

function nextUp(save: ReturnType<typeof useStore>['save'], unlocked: ConceptId[]) {
  for (const conceptId of CONCEPT_ORDER) {
    if (!unlocked.includes(conceptId)) continue
    if (!save.lessons[conceptId]) return { kind: 'lesson' as const, conceptId }
    const level = levelsFor(conceptId).find((entry) => !save.levels[entry.id])
    if (level) return { kind: 'level' as const, id: level.id, conceptId }
    const exercise = Object.values(EXERCISE_BY_ID).find(
      (entry) => entry.conceptId === conceptId && !save.exercises[entry.id],
    )
    if (exercise) return { kind: 'exercise' as const, id: exercise.id, conceptId }
  }
  return { kind: 'review' as const, conceptId: null }
}

export function TownScreen({ go }: { go: (route: TownRoute) => void }) {
  const { save, now, progress } = useStore()
  const [selected, setSelected] = useState<ConceptId | null>('sequence')
  const [photoOpen, setPhotoOpen] = useState(false)
  const photoRef = useRef<HTMLDivElement>(null)

  const masteryByConcept = Object.fromEntries(
    CONCEPT_ORDER.map((id) => [id, progress[id].mastery]),
  ) as Record<ConceptId, number>
  const unlocked = unlockedConcepts(CONCEPTS, masteryByConcept)
  const due = useMemo(
    () =>
      Object.fromEntries(
        CONCEPT_ORDER.map((id) => [id, progress[id].due > 0]),
      ) as Record<ConceptId, boolean>,
    [progress],
  )
  const locked = Object.fromEntries(
    CONCEPT_ORDER.map((id) => [id, !unlocked.includes(id)]),
  ) as Record<ConceptId, boolean>

  const dueTotal = CONCEPT_ORDER.reduce((sum, id) => sum + progress[id].due, 0)
  const next = nextUp(save, unlocked)
  const nextLabel =
    next.kind === 'lesson'
      ? `Start the ${CONCEPT_BY_ID[next.conceptId].name} lesson`
      : next.kind === 'level'
        ? `Play ${levelsFor(next.conceptId).find((level) => level.id === next.id)?.title ?? 'the next level'}`
        : next.kind === 'exercise'
          ? 'Write some real code'
          : 'Review what is due'

  const openNext = () => {
    if (next.kind === 'lesson') go({ name: 'lesson', concept: next.conceptId })
    else if (next.kind === 'level') go({ name: 'level', id: next.id })
    else if (next.kind === 'exercise') go({ name: 'exercise', id: next.id })
    else go({ name: 'review', mode: 'review' })
  }

  const selectedConcept = selected ? CONCEPT_BY_ID[selected] : null
  const selectedProgress = selected ? progress[selected] : null

  return (
    <div className="shell">
      <div className="stack">
        <div className="spread">
          <div>
            <h1 style={{ marginBottom: 2 }}>{save.townName}</h1>
            <p className="muted" style={{ margin: 0 }}>
              {Object.keys(save.levels).length} levels solved · {Object.keys(save.items).length} review
              items practised
            </p>
          </div>
          <Byte mood={dueTotal > 0 ? 'think' : 'happy'} size={64} />
        </div>

        <Card>
          <div className="spread">
            <div>
              <p className="small muted" style={{ margin: 0 }}>
                {next.kind === 'review' ? 'Nothing new left on the path' : 'Next up'}
              </p>
              <h2 style={{ margin: '2px 0 0' }}>{nextLabel}</h2>
            </div>
            <div className="row">
              {dueTotal > 0 ? (
                <Button variant="quiet" onClick={() => go({ name: 'review', mode: 'review' })}>
                  Review {dueTotal} due
                </Button>
              ) : null}
              <Button variant="primary" size="xl" onClick={openNext}>
                Continue
              </Button>
            </div>
          </div>
        </Card>

        {dueTotal > 0 ? (
          <Card>
            <div className="spread">
              <div>
                <strong>
                  {dueTotal} item{dueTotal === 1 ? '' : 's'} need{ dueTotal === 1 ? 's' : ''} review
                </strong>
                <p className="small muted" style={{ margin: 0 }}>
                  Concepts you are about to forget have dimmed windows. A short session relights them.
                </p>
              </div>
              <Button variant="primary" onClick={() => go({ name: 'review', mode: 'bash' })}>
                Play Bug Bash
              </Button>
            </div>
          </Card>
        ) : null}

        <div className="town-wrap">
          <Town
            progress={progress}
            due={due}
            locked={locked}
            decorations={save.decorations}
            dark={document.documentElement.dataset.theme === 'dark'}
            selected={selected}
            onSelect={setSelected}
          />
        </div>

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="small muted">
            Tap a building to see what you have mastered, or use Tab and Enter.
          </span>
          <Button size="sm" variant="quiet" onClick={() => setPhotoOpen(true)}>
            Photo mode
          </Button>
        </div>

        <div className="panel-grid">
          <Card>
            {selectedConcept && selectedProgress ? (
              <div className="stack">
                <div className="spread">
                  <div>
                    <p className="small muted" style={{ margin: 0 }}>
                      {selectedConcept.district}
                    </p>
                    <h2 style={{ margin: 0 }}>{selectedConcept.building}</h2>
                  </div>
                  {locked[selectedConcept.id] ? (
                    <Pill tone="locked">locked</Pill>
                  ) : selectedProgress.due > 0 ? (
                    <Pill tone="due">{selectedProgress.due} due</Pill>
                  ) : (
                    <Pill tone="good">{selectedProgress.mastery}% mastered</Pill>
                  )}
                </div>
                <p className="muted" style={{ margin: 0 }}>
                  {selectedConcept.blurb}
                </p>

                {locked[selectedConcept.id] ? (
                  <p className="small muted">
                    Finish {selectedConcept.prereqs.map((id) => CONCEPT_BY_ID[id].name).join(' and ')}{' '}
                    first: a district opens once its prerequisite reaches 25% mastery.
                  </p>
                ) : (
                  <div className="stack">
                    <div className="row">
                      <Button
                        size="sm"
                        onClick={() => go({ name: 'lesson', concept: selectedConcept.id })}
                      >
                        {save.lessons[selectedConcept.id] ? 'Re-read the lesson' : 'Lesson'}
                      </Button>
                      {Object.values(EXERCISE_BY_ID)
                        .filter((exercise) => exercise.conceptId === selectedConcept.id)
                        .map((exercise) => (
                          <Button
                            key={exercise.id}
                            size="sm"
                            onClick={() => go({ name: 'exercise', id: exercise.id })}
                          >
                            {save.exercises[exercise.id] ? '✓ ' : ''}
                            Code: {exercise.title}
                          </Button>
                        ))}
                    </div>

                    <ul className="list-clean">
                      {levelsFor(selectedConcept.id).map((level) => {
                        const record = save.levels[level.id]
                        return (
                          <li key={level.id} className="spread">
                            <button
                              className="chip"
                              onClick={() => go({ name: 'level', id: level.id })}
                            >
                              {level.title}
                            </button>
                            <span className="row">
                              <Stars count={record?.stars ?? 0} />
                              <span className="small muted">
                                {record ? `${record.bestSteps} steps` : 'not solved'}
                              </span>
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="muted">Pick a building.</p>
            )}
          </Card>

          <Card>
            <h2 style={{ marginBottom: 6 }}>Decoration shop</h2>
            <p className="small muted">
              Coins buy looks only. Nothing that teaches is ever for sale.
            </p>
            <ul className="list-clean">
              {DECORATIONS.map((decoration) => {
                const owned = save.decorations.includes(decoration.id)
                return (
                  <li key={decoration.id} className="spread">
                    <span>
                      <strong>{decoration.name}</strong>
                      <div className="small muted">{decoration.blurb}</div>
                    </span>
                    {owned ? (
                      <Pill tone="good">owned</Pill>
                    ) : (
                      <span className="small muted">{decoration.price} coins</span>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className="small muted" style={{ marginTop: 10 }}>
              You have {save.coins} coins. Earn more by mastering material, not by logging in.
            </p>
          </Card>
        </div>
      </div>

      {photoOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo mode"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(10, 18, 23, 0.72)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 80,
          }}
        >
          <div className="card" style={{ maxWidth: 860, width: '100%' }} ref={photoRef}>
            <div className="spread" style={{ marginBottom: 10 }}>
              <h2 style={{ margin: 0 }}>{save.townName}</h2>
              <span className="small muted">CodeUp · {new Date(now).toLocaleDateString()}</span>
            </div>
            <div className="town-wrap">
              <Town
                progress={progress}
                due={due}
                locked={locked}
                decorations={save.decorations}
                dark={document.documentElement.dataset.theme === 'dark'}
              />
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <Button
                variant="primary"
                onClick={() => downloadTownPng(photoRef.current, save.townName)}
              >
                Download PNG
              </Button>
              <Button variant="quiet" onClick={() => setPhotoOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** Serialises the live SVG to a PNG so a learner can share their town offline. */
function downloadTownPng(container: HTMLElement | null, townName: string) {
  const svg = container?.querySelector('svg')
  if (!svg) return
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', '1800')
  clone.setAttribute('height', '1000')
  const xml = new XMLSerializer().serializeToString(clone)
  const image = new Image()
  image.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1800
    canvas.height = 1000
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(image, 0, 0, 1800, 1000)
    const anchor = document.createElement('a')
    anchor.href = canvas.toDataURL('image/png')
    anchor.download = `${townName.toLowerCase().replace(/\s+/g, '-') || 'codeup'}-town.png`
    anchor.click()
  }
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`
}
