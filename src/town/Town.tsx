import type { ConceptId } from '../content'
import { CONCEPTS } from '../content'
import type { ConceptProgress } from '../engine/mastery/aggregate'

/**
 * The town is the course map. Every district is a building on one street, so
 * there is no separate "journey path" screen. All colours and sizes are passed
 * as SVG attributes rather than CSS classes, which keeps Photo mode working when
 * the SVG is serialised to an image.
 */

export interface TownProps {
  progress: Record<ConceptId, ConceptProgress>
  due: Record<ConceptId, boolean>
  locked: Record<ConceptId, boolean>
  decorations: string[]
  dark?: boolean
  selected?: ConceptId | null
  onSelect?: (id: ConceptId) => void
}

const PALETTE = {
  light: {
    sky: '#dff2f8',
    ground: '#eee6d2',
    grass: '#d5e7c4',
    road: '#f6efdc',
    roadLine: '#cbbf9f',
    ink: '#16232b',
    wallLeft: '#f2ece0',
    wallRight: '#e2d9c7',
    roof: '#c2547e',
    roofAlt: '#3a86c8',
    window: '#ffe08a',
    windowOff: '#8c9aa2',
    lock: '#5c6b73',
    water: '#9fd3e0',
  },
  dark: {
    sky: '#16232b',
    ground: '#1d2a33',
    grass: '#22352b',
    road: '#243440',
    roadLine: '#3c5160',
    ink: '#eef4f7',
    wallLeft: '#2b3f4a',
    wallRight: '#20303a',
    roof: '#7d3a55',
    roofAlt: '#2b5f8a',
    window: '#ffcf6b',
    windowOff: '#3d4d56',
    lock: '#93a6b0',
    water: '#2c5a67',
  },
}

type Palette = (typeof PALETTE)['light']

const BASE_X = 126
const BASE_Y = 158
const STEP_X = 158
const STEP_Y = 60

const SPOTS = CONCEPTS.reduce(
  (acc, concept, index) => {
    acc[concept.id] = { x: BASE_X + index * STEP_X, y: BASE_Y + index * STEP_Y }
    return acc
  },
  {} as Record<ConceptId, { x: number; y: number }>,
)

function shade(hex: string, factor: number): string {
  const value = hex.replace('#', '')
  const r = Math.round(parseInt(value.slice(0, 2), 16) * factor)
  const g = Math.round(parseInt(value.slice(2, 4), 16) * factor)
  const b = Math.round(parseInt(value.slice(4, 6), 16) * factor)
  return `#${[r, g, b].map((n) => Math.min(255, Math.max(0, n)).toString(16).padStart(2, '0')).join('')}`
}

/** An isometric block: left face, sunlit right face, and a flat top. */
function IsoBox({
  x,
  y,
  w,
  d,
  h,
  fill,
  palette,
}: {
  x: number
  y: number
  w: number
  d: number
  h: number
  fill: string
  palette: Palette
}) {
  const left = `${x - w},${y - d}`
  const front = `${x},${y}`
  const right = `${x + w},${y - d}`
  const top = `${x},${y - 2 * d}`
  return (
    <g>
      <polygon
        points={`${left} ${front} ${x},${y - h} ${x - w},${y - d - h}`}
        fill={shade(fill, 0.9)}
        stroke={palette.ink}
        strokeWidth={2}
      />
      <polygon
        points={`${front} ${right} ${x + w},${y - d - h} ${x},${y - h}`}
        fill={shade(fill, 0.76)}
        stroke={palette.ink}
        strokeWidth={2}
      />
      <polygon
        points={`${x},${y - h} ${x + w},${y - d - h} ${x},${y - 2 * d - h} ${x - w},${y - d - h}`}
        fill={fill}
        stroke={palette.ink}
        strokeWidth={2}
      />
      <polygon points={`${left} ${front} ${top} ${x - w},${y - d}`} fill="none" opacity={0} />
    </g>
  )
}

function Windows({
  x,
  y,
  lit,
  palette,
}: {
  x: number
  y: number
  lit: boolean
  palette: Palette
}) {
  return (
    <g>
      {[0, 1].map((column) => (
        <polygon
          key={column}
          points={`${x + 14 + column * 22},${y - 16} ${x + 26 + column * 22},${y - 22} ${x + 26 + column * 22},${y - 40} ${x + 14 + column * 22},${y - 34}`}
          fill={lit ? palette.window : palette.windowOff}
          stroke={palette.ink}
          strokeWidth={1.6}
        />
      ))}
    </g>
  )
}

function Roof({
  x,
  y,
  w,
  d,
  h,
  colour,
  palette,
}: {
  x: number
  y: number
  w: number
  d: number
  h: number
  colour: string
  palette: Palette
}) {
  const peak = `${x},${y - 2 * d - h - 26}`
  return (
    <g>
      <polygon
        points={`${x - w},${y - d - h} ${x},${y - 2 * d - h} ${peak}`}
        fill={shade(colour, 0.82)}
        stroke={palette.ink}
        strokeWidth={2}
      />
      <polygon
        points={`${x},${y - 2 * d - h} ${x + w},${y - d - h} ${peak}`}
        fill={colour}
        stroke={palette.ink}
        strokeWidth={2}
      />
    </g>
  )
}

function BuildingArt({
  kind,
  x,
  y,
  tier,
  lit,
  palette,
}: {
  kind: string
  x: number
  y: number
  tier: number
  lit: boolean
  palette: Palette
}) {
  const height = 30 + tier * 17

  if (tier === 0) {
    return (
      <g>
        <IsoBox x={x} y={y} w={46} d={23} h={7} fill={palette.ground} palette={palette} />
        <line x1={x} y1={y} x2={x} y2={y - 34} stroke={palette.ink} strokeWidth={2.4} />
        <rect
          x={x + 2}
          y={y - 34}
          width={34}
          height={16}
          rx={3}
          fill={palette.wallLeft}
          stroke={palette.ink}
          strokeWidth={2}
        />
      </g>
    )
  }

  switch (kind) {
    case 'cottages':
      return (
        <g>
          <IsoBox x={x} y={y} w={42} d={21} h={height} fill={palette.wallLeft} palette={palette} />
          <Roof x={x} y={y} w={42} d={21} h={height} colour={palette.roof} palette={palette} />
          <Windows x={x} y={y} lit={lit} palette={palette} />
          {tier >= 2 ? (
            <>
              <IsoBox x={x - 50} y={y - 12} w={24} d={12} h={height - 10} fill={palette.wallRight} palette={palette} />
              <Roof x={x - 50} y={y - 12} w={24} d={12} h={height - 10} colour={palette.roofAlt} palette={palette} />
              <IsoBox x={x + 50} y={y - 12} w={24} d={12} h={height - 10} fill={palette.wallRight} palette={palette} />
              <Roof x={x + 50} y={y - 12} w={24} d={12} h={height - 10} colour={palette.roofAlt} palette={palette} />
            </>
          ) : null}
        </g>
      )
    case 'windmill':
      return (
        <g>
          <IsoBox x={x} y={y} w={34} d={17} h={height} fill={palette.wallLeft} palette={palette} />
          <Roof x={x} y={y} w={34} d={17} h={height} colour={palette.roofAlt} palette={palette} />
          <Windows x={x} y={y} lit={lit} palette={palette} />
          <g className="blades" style={{ transformOrigin: `${x}px ${y - height - 26}px` }}>
            {[0, 90, 180, 270].map((angle) => (
              <rect
                key={angle}
                x={x - 2}
                y={y - height - 66}
                width={4}
                height={40}
                fill={palette.paper}
                stroke={palette.ink}
                strokeWidth={2}
                transform={`rotate(${angle} ${x} ${y - height - 26})`}
              />
            ))}
          </g>
        </g>
      )
    case 'market':
      return (
        <g>
          <IsoBox x={x} y={y} w={52} d={26} h={22} fill={palette.wallRight} palette={palette} />
          {[0, 1, 2, 3].map((stripe) => (
            <polygon
              key={stripe}
              points={`${x - 52 + stripe * 26},${y - 22} ${x - 26 + stripe * 26},${y - 35} ${x - 26 + stripe * 26},${y - 41} ${x - 52 + stripe * 26},${y - 28}`}
              fill={stripe % 2 === 0 ? palette.roof : palette.paper}
              stroke={palette.ink}
              strokeWidth={1.8}
            />
          ))}
          {[-40, 0, 40].map((offset) => (
            <line
              key={offset}
              x1={x + offset}
              y1={y - 10}
              x2={x + offset}
              y2={y - 46}
              stroke={palette.ink}
              strokeWidth={2.4}
            />
          ))}
          <Windows x={x} y={y + 6} lit={lit} palette={palette} />
        </g>
      )
    case 'clocktower':
      return (
        <g>
          <IsoBox x={x} y={y} w={26} d={13} h={height + 54} fill={palette.wallLeft} palette={palette} />
          <Roof x={x} y={y} w={26} d={13} h={height + 54} colour={palette.roof} palette={palette} />
          <circle
            cx={x + 12}
            cy={y - height - 42}
            r={13}
            fill={lit ? palette.window : palette.windowOff}
            stroke={palette.ink}
            strokeWidth={2.2}
          />
          <line
            x1={x + 12}
            y1={y - height - 42}
            x2={x + 12}
            y2={y - height - 51}
            stroke={palette.ink}
            strokeWidth={2.2}
          />
          <line
            x1={x + 12}
            y1={y - height - 42}
            x2={x + 19}
            y2={y - height - 42}
            stroke={palette.ink}
            strokeWidth={2.2}
          />
          <Windows x={x} y={y} lit={lit} palette={palette} />
        </g>
      )
    case 'workshop':
      return (
        <g>
          <IsoBox x={x} y={y} w={48} d={24} h={height - 4} fill={palette.wallRight} palette={palette} />
          <Roof x={x} y={y} w={48} d={24} h={height - 4} colour={palette.roofAlt} palette={palette} />
          <IsoBox x={x + 30} y={y - 26} w={10} d={5} h={height + 26} fill={palette.wallLeft} palette={palette} />
          <circle
            cx={x - 14}
            cy={y - height - 8}
            r={9}
            fill="none"
            stroke={palette.ink}
            strokeWidth={2.4}
          />
          <circle cx={x - 14} cy={y - height - 8} r={3} fill={palette.ink} />
          <Windows x={x} y={y} lit={lit} palette={palette} />
        </g>
      )
    default:
      return <IsoBox x={x} y={y} w={40} d={20} h={height} fill={palette.wallLeft} palette={palette} />
  }
}

export function Town({ progress, due, locked, decorations, dark = false, selected, onSelect }: TownProps) {
  const palette = dark ? PALETTE.dark : PALETTE.light
  const first = SPOTS.sequence
  const last = SPOTS.functions

  return (
    <svg
      className="town-svg"
      viewBox="0 0 900 500"
      role="img"
      aria-label="The town. Each building is a district of the course."
    >
      <rect x="0" y="0" width="900" height="500" fill={palette.sky} />
      <circle cx="760" cy="70" r="34" fill={palette.window} opacity="0.75" />
      <ellipse cx="450" cy="470" rx="470" ry="130" fill={palette.ground} />
      <ellipse cx="450" cy="455" rx="380" ry="92" fill={palette.grass} />

      <polygon
        points={`${first.x - 38},${first.y + 20} ${last.x - 38},${last.y + 20} ${last.x + 38},${last.y - 18} ${first.x + 38},${first.y - 18}`}
        fill={palette.road}
        stroke={palette.ink}
        strokeWidth={2}
      />
      {CONCEPTS.map((_, index) => {
        const x = first.x + index * STEP_X + 34
        const y = first.y + index * STEP_Y + 4
        return (
          <line
            key={index}
            x1={x}
            y1={y}
            x2={x + 18}
            y2={y - 9}
            stroke={palette.roadLine}
            strokeWidth={3}
            strokeLinecap="round"
          />
        )
      })}

      {decorations.includes('lamps')
        ? CONCEPTS.map((concept) => (
            <g key={`lamp-${concept.id}`}>
              <line
                x1={SPOTS[concept.id].x - 74}
                y1={SPOTS[concept.id].y + 26}
                x2={SPOTS[concept.id].x - 74}
                y2={SPOTS[concept.id].y - 26}
                stroke={palette.ink}
                strokeWidth={2.6}
              />
              <circle
                cx={SPOTS[concept.id].x - 74}
                cy={SPOTS[concept.id].y - 30}
                r={6}
                fill={palette.window}
                stroke={palette.ink}
                strokeWidth={2}
              />
            </g>
          ))
        : null}

      {decorations.includes('orchard')
        ? [0, 1, 2].map((tree) => (
            <g key={`tree-${tree}`}>
              <polygon
                points={`${SPOTS.sequence.x - 30 + tree * 34},${SPOTS.sequence.y + 40} ${SPOTS.sequence.x - 16 + tree * 34},${SPOTS.sequence.y + 14} ${SPOTS.sequence.x - 2 + tree * 34},${SPOTS.sequence.y + 40}`}
                fill={palette.grass}
                stroke={palette.ink}
                strokeWidth={2}
              />
              <line
                x1={SPOTS.sequence.x - 16 + tree * 34}
                y1={SPOTS.sequence.y + 40}
                x2={SPOTS.sequence.x - 16 + tree * 34}
                y2={SPOTS.sequence.y + 50}
                stroke={palette.ink}
                strokeWidth={2.4}
              />
            </g>
          ))
        : null}

      {decorations.includes('fountain') ? (
        <g>
          <ellipse
            cx={SPOTS.conditions.x + 8}
            cy={SPOTS.conditions.y + 46}
            rx={38}
            ry={16}
            fill={palette.water}
            stroke={palette.ink}
            strokeWidth={2}
          />
          <ellipse
            cx={SPOTS.conditions.x + 8}
            cy={SPOTS.conditions.y + 42}
            rx={12}
            ry={5}
            fill={palette.paper}
            stroke={palette.ink}
            strokeWidth={2}
          />
        </g>
      ) : null}

      {CONCEPTS.map((concept) => {
        const spot = SPOTS[concept.id]
        const conceptProgress = progress[concept.id]
        const tier = tierFromMastery(conceptProgress?.mastery ?? 0)
        const isDue = due[concept.id]
        const isLocked = locked[concept.id]
        const isSelected = selected === concept.id
        return (
          <g
            key={concept.id}
            className="building"
            role={onSelect ? 'button' : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={`${concept.district}, ${concept.name}, ${conceptProgress?.mastery ?? 0} percent mastered${
              isDue ? ', review due' : ''
            }${isLocked ? ', locked' : ''}`}
            aria-pressed={isSelected}
            onClick={() => onSelect?.(concept.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onSelect?.(concept.id)
              }
            }}
          >
            {isSelected ? (
              <ellipse
                className="iso-select"
                cx={spot.x}
                cy={spot.y + 4}
                rx={70}
                ry={28}
                fill="none"
                stroke={palette.ink}
                strokeWidth={3}
                strokeDasharray="8 6"
              />
            ) : null}
            <ellipse cx={spot.x} cy={spot.y + 4} rx={56} ry={22} fill={palette.ink} opacity={0.08} />
            <g opacity={isLocked ? 0.55 : 1}>
              <BuildingArt
                kind={concept.kind}
                x={spot.x}
                y={spot.y}
                tier={isLocked ? 0 : tier}
                lit={!isDue}
                palette={palette}
              />
            </g>
            <text
              x={spot.x}
              y={spot.y + 34}
              textAnchor="middle"
              fontFamily="Nunito, Trebuchet MS, sans-serif"
              fontSize={13}
              fontWeight={800}
              fill={palette.ink}
            >
              {concept.district}
            </text>
            <text
              x={spot.x}
              y={spot.y + 50}
              textAnchor="middle"
              fontFamily="Nunito, Trebuchet MS, sans-serif"
              fontSize={11}
              fill={palette.ink}
              opacity={0.75}
            >
              {isLocked ? 'locked' : `${conceptProgress?.mastery ?? 0}% · tier ${tier}`}
            </text>
            {isDue ? (
              <g>
                <rect
                  x={spot.x + 44}
                  y={spot.y - 86}
                  width={62}
                  height={20}
                  rx={10}
                  fill={palette.roof}
                  stroke={palette.ink}
                  strokeWidth={2}
                />
                <text
                  x={spot.x + 75}
                  y={spot.y - 71}
                  textAnchor="middle"
                  fontFamily="Nunito, Trebuchet MS, sans-serif"
                  fontSize={11}
                  fontWeight={800}
                  fill={palette.paper}
                >
                  review
                </text>
              </g>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

function tierFromMastery(mastery: number): number {
  if (mastery >= 90) return 4
  if (mastery >= 75) return 3
  if (mastery >= 50) return 2
  if (mastery >= 25) return 1
  return 0
}

export function spotsFor(conceptId: ConceptId) {
  return SPOTS[conceptId]
}
