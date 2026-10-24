import { useEffect, useMemo, useState } from 'react'
import { LEVEL_BY_ID } from '../../content'
import type { PuzzleLevel } from '../../content'
import { simulate } from '../../engine/puzzle/simulate'
import { scoreLevel } from '../../engine/puzzle/scoring'
import type { Frame, Sense, Step } from '../../engine/puzzle/types'
import { useStore } from '../../state/store'
import { Byte, Button, Card, Feedback, Stars } from '../components'
import { StepEditor } from '../StepEditor'
import { appendAt, deleteAt, updateAt } from '../program'

const TILE = 62

function BoardView({ level, frame }: { level: PuzzleLevel; frame: Frame }) {
  const { board } = level
  const width = board.width * TILE
  const height = board.height * TILE
  const wallSet = new Set(board.walls.map((p) => `${p.x},${p.y}`))
  const hazardSet = new Set((board.hazards ?? []).map((p) => `${p.x},${p.y}`))
  const collected = new Set(board.batteries.map((p) => `${p.x},${p.y}`))

  return (
    <svg
      className="board-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${level.title} board with Byte at ${frame.x}, ${frame.y} facing ${frame.dir}`}
    >
      <rect x={0} y={0} width={width} height={height} fill="var(--sky)" />
      {Array.from({ length: board.height }).map((_, y) =>
        Array.from({ length: board.width }).map((_, x) => {
          const key = `${x},${y}`
          const isWall = wallSet.has(key)
          const isHazard = hazardSet.has(key)
          return (
            <g key={key}>
              <rect
                x={x * TILE + 2}
                y={y * TILE + 2}
                width={TILE - 4}
                height={TILE - 4}
                rx={8}
                fill={isWall ? '#3c4c56' : '#fdf8ed'}
                stroke={isWall ? '#16232b' : '#ded5c4'}
                strokeWidth={isWall ? 2.5 : 1.5}
              />
              {isHazard ? (
                <polygon
                  points={`${x * TILE + 31},${y * TILE + 14} ${x * TILE + 48},${y * TILE + 44} ${x * TILE + 14},${y * TILE + 44}`}
                  fill="#f3c07b"
                  stroke="#16232b"
                  strokeWidth={2}
                />
              ) : null}
            </g>
          )
        }),
      )}

      <rect
        x={board.goal.x * TILE + 12}
        y={board.goal.y * TILE + 12}
        width={TILE - 24}
        height={TILE - 24}
        rx={10}
        fill="none"
        stroke="#1f8a70"
        strokeWidth={4}
        strokeDasharray="6 5"
      />

      {board.batteries.map((battery) =>
        collected.has(`${battery.x},${battery.y}`) ? null : (
          <g key={`b-${battery.x}-${battery.y}`}>
            <rect
              x={battery.x * TILE + 22}
              y={battery.y * TILE + 18}
              width={18}
              height={26}
              rx={4}
              fill="#e8a33d"
              stroke="#16232b"
              strokeWidth={2.5}
            />
            <rect
              x={battery.x * TILE + 27}
              y={battery.y * TILE + 14}
              width={8}
              height={5}
              rx={2}
              fill="#16232b"
            />
          </g>
        ),
      )}

      {board.key ? (
        <g>
          <circle
            cx={board.key.x * TILE + 31}
            cy={board.key.y * TILE + 26}
            r={9}
            fill="none"
            stroke="#e8a33d"
            strokeWidth={4}
          />
          <line
            x1={board.key.x * TILE + 31}
            y1={board.key.y * TILE + 34}
            x2={board.key.x * TILE + 31}
            y2={board.key.y * TILE + 46}
            stroke="#e8a33d"
            strokeWidth={4}
          />
        </g>
      ) : null}

      {board.door ? (
        <rect
          x={board.door.x * TILE + 8}
          y={board.door.y * TILE + 8}
          width={TILE - 16}
          height={TILE - 16}
          rx={6}
          fill={frame.doorOpen ? '#d9e8cf' : '#c2547e'}
          stroke="#16232b"
          strokeWidth={2.5}
          opacity={frame.doorOpen ? 0.5 : 1}
        />
      ) : null}

      <g transform={`translate(${frame.x * TILE + 10} ${frame.y * TILE + 12})`}>
        <rect width={TILE - 20} height={TILE - 24} rx={10} fill="#d7ebf2" stroke="#16232b" strokeWidth={3} />
        <circle cx={16} cy={18} r={4.5} fill="#16232b" />
        <circle cx={30} cy={18} r={4.5} fill="#16232b" />
        <path d="M17 30q7 6 13 0" stroke="#16232b" strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <polygon
          points="42,12 42,30 30,21"
          fill="#1f8a70"
          stroke="#16232b"
          strokeWidth={2}
          transform={`rotate(${frame.dir === 'E' ? 0 : frame.dir === 'S' ? 90 : frame.dir === 'W' ? 180 : 270} 26 21)`}
        />
      </g>
    </svg>
  )
}

export function LevelScreen({ levelId, onExit }: { levelId: string; onExit: () => void }) {
  const level = LEVEL_BY_ID[levelId]
  const { completeLevel } = useStore()
  const [program, setProgram] = useState<Step[]>([])
  const [frames, setFrames] = useState<Frame[] | null>(null)
  const [frameIndex, setFrameIndex] = useState(0)
  const [result, setResult] = useState<ReturnType<typeof simulate> | null>(null)
  const [showHint, setShowHint] = useState(false)
  const [recorded, setRecorded] = useState(false)

  const startFrame = useMemo<Frame>(
    () => ({
      x: level.board.start.x,
      y: level.board.start.y,
      dir: level.board.start.dir,
      batteriesLeft: level.board.batteries.length,
      hasKey: false,
      doorOpen: false,
    }),
    [level],
  )

  const frame = frames ? (frames[frameIndex] ?? frames[frames.length - 1] ?? startFrame) : startFrame
  const finished = frames !== null && frameIndex >= frames.length - 1
  const score = result ? scoreLevel(program, result, level.parSteps) : null

  // Animate the recorded frames, then settle on the outcome.
  useEffect(() => {
    if (!frames || frameIndex >= frames.length - 1) return
    const timer = setTimeout(() => setFrameIndex((index) => index + 1), 220)
    return () => clearTimeout(timer)
  }, [frames, frameIndex])

  useEffect(() => {
    if (!finished || !score || recorded) return
    if (score.solved) {
      completeLevel(level.id, score.stars, score.writtenSteps)
      setRecorded(true)
    }
  }, [finished, score, recorded, completeLevel, level.id])

  const run = () => {
    const simulated = simulate(level.board, program)
    setResult(simulated)
    setFrames(simulated.frames)
    setFrameIndex(0)
    setRecorded(false)
  }

  const reset = () => {
    setFrames(null)
    setResult(null)
    setFrameIndex(0)
    setRecorded(false)
  }

  return (
    <div className="shell">
      <div className="stack">
        <div className="spread">
          <Button variant="quiet" size="sm" onClick={onExit}>
            ← Back to town
          </Button>
          <span className="small muted">{level.title}</span>
        </div>

        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <Byte mood="happy" size={52} />
          <div>
            <h1 style={{ margin: 0 }}>{level.villager}</h1>
            <p className="muted" style={{ margin: 0 }}>
              {level.request}
            </p>
          </div>
        </div>

        <div className="level-grid">
          <Card>
            <div className="stack">
              <BoardView level={level} frame={frame} />
              <div className="row">
                <Button variant="primary" onClick={run} disabled={program.length === 0}>
                  Run program
                </Button>
                <Button variant="quiet" onClick={reset} disabled={frames === null}>
                  Reset run
                </Button>
                <Button variant="quiet" size="sm" onClick={() => setShowHint((value) => !value)}>
                  {showHint ? 'Hide hint' : 'Hint'}
                </Button>
              </div>
              {showHint ? <p className="small muted">Byte says: {level.hint}</p> : null}
            </div>
          </Card>

          <Card>
            <StepEditor level={level} program={program} onChange={setProgram} />
          </Card>
        </div>

        {finished && result && score ? (
          <Feedback
            correct={score.solved}
            title={score.solved ? 'Delivery made.' : 'Not there yet.'}
          >
            <p style={{ margin: '0 0 8px' }}>{result.message}</p>
            <div className="row">
              <Stars count={score.stars} />
              <span className="small">
                {score.solved ? 'solved' : 'unsolved'} ·{' '}
                {score.allBatteries ? 'all batteries' : 'batteries missing'} ·{' '}
                {score.writtenSteps} steps (par {level.parSteps})
              </span>
            </div>
            {score.solved ? (
              <div className="row" style={{ marginTop: 10 }}>
                <Button variant="primary" onClick={onExit}>
                  Back to town
                </Button>
              </div>
            ) : null}
          </Feedback>
        ) : null}
      </div>
    </div>
  )
}
