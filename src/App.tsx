import { useEffect } from 'react'
import { useRoute } from './router'
import { useStore } from './state/store'
import { Byte, Button } from './ui/components'
import { Onboarding } from './ui/screens/Onboarding'
import { ExerciseScreen } from './ui/screens/ExerciseScreen'
import { LessonScreen } from './ui/screens/LessonScreen'
import { LevelScreen } from './ui/screens/LevelScreen'
import { ProgressScreen } from './ui/screens/ProgressScreen'
import { ReviewScreen } from './ui/screens/ReviewScreen'
import { SettingsScreen } from './ui/screens/SettingsScreen'
import { TownScreen } from './ui/screens/TownScreen'
import { setSoundEnabled } from './ui/sound'

const TABS = [
  { name: 'town' as const, label: 'Town' },
  { name: 'review' as const, label: 'Review' },
  { name: 'progress' as const, label: 'Progress' },
  { name: 'settings' as const, label: 'Settings' },
]

export function App() {
  const [route, go] = useRoute()
  const { save, now } = useStore()
  const settings = save.settings

  useEffect(() => {
    setSoundEnabled(settings.sound)
  }, [settings.sound])

  useEffect(() => {
    const root = document.documentElement
    const apply = () => {
      const theme =
        settings.theme === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : settings.theme
      root.dataset.theme = theme
    }
    apply()
    root.dataset.text = String(settings.textSize)
    root.dataset.contrast = settings.highContrast ? 'high' : 'normal'
    root.dataset.dyslexia = settings.dyslexia ? 'on' : 'off'
    root.dataset.motion = settings.reducedMotion ? 'off' : 'on'
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (settings.theme === 'system') apply()
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [settings])

  if (!save.introDone) {
    return <Onboarding onDone={() => go({ name: 'town' })} />
  }

  const activeTab = route.name === 'town' || route.name === 'review' ? route.name : route.name

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <Byte size={30} />
            CodeUp
          </div>
          <nav className="tabs" aria-label="Main">
            {TABS.map((tab) => (
              <button
                key={tab.name}
                className="tab"
                aria-current={activeTab === tab.name ? 'page' : undefined}
                onClick={() =>
                  go(tab.name === 'review' ? { name: 'review', mode: 'review' } : { name: tab.name })
                }
              >
                {tab.label}
              </button>
            ))}
          </nav>
          <span className="coins">
            <span className="coin-dot" aria-hidden="true" />
            {save.coins} coins
          </span>
        </div>
      </header>

      <main>
        {route.name === 'town' ? <TownScreen go={go} /> : null}
        {route.name === 'lesson' ? (
          <LessonScreen conceptId={route.concept} onExit={() => go({ name: 'town' })} />
        ) : null}
        {route.name === 'level' ? (
          <LevelScreen levelId={route.id} onExit={() => go({ name: 'town' })} />
        ) : null}
        {route.name === 'exercise' ? (
          <ExerciseScreen exerciseId={route.id} onExit={() => go({ name: 'town' })} />
        ) : null}
        {route.name === 'review' ? (
          <ReviewScreen mode={route.mode} onExit={() => go({ name: 'town' })} />
        ) : null}
        {route.name === 'progress' ? <ProgressScreen /> : null}
        {route.name === 'settings' ? <SettingsScreen /> : null}
      </main>

      <footer className="shell small muted" style={{ paddingTop: 0 }}>
        <span>
          {save.townName} · saved on this device · {new Date(now).toLocaleDateString()}
        </span>
        <span style={{ marginLeft: 12 }}>
          <Button size="sm" variant="quiet" onClick={() => go({ name: 'settings' })}>
            Settings
          </Button>
        </span>
      </footer>
    </>
  )
}
