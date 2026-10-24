import { ALL_ITEM_IDS, CONCEPTS, CONCEPT_ORDER } from '../../content'
import { dueForecast, tierFor } from '../../engine/mastery/aggregate'
import { DAY_MS } from '../../engine/mastery/scheduler'
import { useStore } from '../../state/store'
import { Bar, Card, Pill } from '../components'

const TIER_NAMES = ['empty plot', 'foundations', 'built', 'growing', 'landmark']

export function ProgressScreen() {
  const { save, now, progress } = useStore()

  const forecast = dueForecast(ALL_ITEM_IDS, save.items, now, 14)
  const peak = Math.max(1, ...forecast)
  const weekAgo = now - 7 * DAY_MS
  const weekly = save.log.filter((entry) => entry.at >= weekAgo)
  const weeklyCorrect = weekly.filter((entry) => entry.correct).length

  const badges = [
    { id: 'lesson', label: 'First lesson', earned: Object.keys(save.lessons).length >= 1 },
    { id: 'level5', label: 'Five levels solved', earned: Object.keys(save.levels).length >= 5 },
    {
      id: 'seq',
      label: 'Sequence Street built',
      earned: progress.sequence.mastery >= 50,
    },
    {
      id: 'review10',
      label: 'Ten reviews answered',
      earned: save.log.length >= 10,
    },
    {
      id: 'code',
      label: 'Wrote real code',
      earned: Object.keys(save.exercises).length >= 1,
    },
    {
      id: 'stars',
      label: 'Three stars on a level',
      earned: Object.values(save.levels).some((level) => level.stars === 3),
    },
  ]

  return (
    <div className="shell">
      <div className="stack">
        <div>
          <h1 style={{ marginBottom: 2 }}>Progress</h1>
          <p className="muted" style={{ margin: 0 }}>
            Mastery is measured per item, then rolled up per district. Time spent earns nothing.
          </p>
        </div>

        <div className="panel-grid">
          <Card>
            <div className="stack">
              <h2 style={{ marginBottom: 0 }}>Mastery map</h2>
              {CONCEPT_ORDER.map((conceptId) => {
                const concept = CONCEPTS.find((entry) => entry.id === conceptId)!
                const stats = progress[conceptId]
                const dueItems = Object.values(save.items).filter(
                  (memory) => memory.conceptId === conceptId && memory.lastSeenAt !== null,
                )
                const nextDue = dueItems.length
                  ? Math.min(...dueItems.map((memory) => memory.dueAt))
                  : null
                const daysUntil = nextDue === null ? null : Math.max(0, Math.ceil((nextDue - now) / DAY_MS))
                return (
                  <div key={conceptId} className="stack" style={{ gap: 6 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <strong>{concept.district}</strong>
                      <span className="small muted">
                        {stats.mastery}% · tier {tierFor(stats.mastery)} ({TIER_NAMES[tierFor(stats.mastery)]})
                      </span>
                    </div>
                    <Bar value={stats.mastery} />
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <span className="small muted">
                        {stats.seen} of {stats.total} items tried
                      </span>
                      {stats.due > 0 ? (
                        <Pill tone="due">{stats.due} due now</Pill>
                      ) : daysUntil === null ? (
                        <Pill tone="locked">no reviews yet</Pill>
                      ) : (
                        <Pill tone="good">next in {daysUntil}d</Pill>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>

          <div className="stack">
            <Card>
              <h2 style={{ marginBottom: 8 }}>When things fall due</h2>
              <div className="forecast" role="img" aria-label="Review load for the next fourteen days">
                {forecast.map((count, index) => (
                  <div
                    key={index}
                    className="forecast-bar"
                    style={{ height: `${Math.max(4, (count / peak) * 100)}%` }}
                    title={`Day ${index}: ${count} item${count === 1 ? '' : 's'}`}
                  />
                ))}
              </div>
              <p className="small muted" style={{ marginTop: 8 }}>
                This is the forgetting curve as a work queue. Tall bars are days where reviews pile up.
              </p>
            </Card>

            <Card>
              <h2 style={{ marginBottom: 8 }}>Last seven days</h2>
              <p style={{ margin: 0 }}>
                <strong>{weekly.length}</strong> answers,{' '}
                <strong>{weekly.length ? Math.round((weeklyCorrect / weekly.length) * 100) : 0}%</strong>{' '}
                right.
              </p>
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                {save.log.length} answers recorded in total.
              </p>
            </Card>
          </div>
        </div>

        <Card>
          <h2 style={{ marginBottom: 10 }}>Badges</h2>
          <div className="badge-grid">
            {badges.map((badge) => (
              <div key={badge.id} className={`badge${badge.earned ? ' badge-earned' : ''}`}>
                {badge.earned ? '★ ' : '☆ '}
                {badge.label}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
