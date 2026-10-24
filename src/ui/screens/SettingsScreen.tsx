import { useRef, useState } from 'react'
import { DAY_MS } from '../../engine/mastery/scheduler'
import { useStore } from '../../state/store'
import { Button, Card, Switch } from '../components'

export function SettingsScreen() {
  const {
    save,
    updateSettings,
    advanceClock,
    resetClock,
    exportJson,
    importJson,
    resetAll,
    storageError,
    clearStorageError,
  } = useStore()
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)

  const settings = save.settings
  const offsetDays = Math.round(save.clockOffsetMs / DAY_MS)

  const download = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${save.townName.replace(/\s+/g, '-').toLowerCase()}-codeup-save.json`
    anchor.click()
    URL.revokeObjectURL(url)
    setMessage('Save file downloaded.')
  }

  const upload = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const error = importJson(String(reader.result ?? ''))
      setMessage(error ?? 'Save imported.')
    }
    reader.onerror = () => setMessage('Could not read that file.')
    reader.readAsText(file)
  }

  return (
    <div className="shell" style={{ maxWidth: 760 }}>
      <div className="stack">
        <div>
          <h1 style={{ marginBottom: 2 }}>Settings</h1>
          <p className="muted" style={{ margin: 0 }}>
            Everything here is stored on this device. No account, no connection.
          </p>
        </div>

        {storageError ? (
          <Card>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span>{storageError}</span>
              <Button size="sm" variant="quiet" onClick={clearStorageError}>
                Dismiss
              </Button>
            </div>
          </Card>
        ) : null}

        <Card>
          <h2>Appearance and access</h2>
          <div className="switch">
            <span>
              <strong>Theme</strong>
              <div className="small muted">System follows your device setting.</div>
            </span>
            <select
              value={settings.theme}
              onChange={(event) =>
                updateSettings({ theme: event.target.value as 'system' | 'light' | 'dark' })
              }
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>

          <div className="switch">
            <span>
              <strong>Text size</strong>
              <div className="small muted">Scales the whole interface.</div>
            </span>
            <div className="row">
              {[100, 115, 130].map((size) => (
                <button
                  key={size}
                  className="chip"
                  aria-pressed={settings.textSize === size}
                  style={settings.textSize === size ? { background: 'var(--grass)' } : undefined}
                  onClick={() => updateSettings({ textSize: size as 100 | 115 | 130 })}
                >
                  {size}%
                </button>
              ))}
            </div>
          </div>

          <Switch
            label="High contrast"
            hint="Stronger outlines and pure black or white surfaces."
            checked={settings.highContrast}
            onChange={(value) => updateSettings({ highContrast: value })}
          />
          <Switch
            label="Dyslexia friendly spacing"
            hint="Wider letters and more line spacing."
            checked={settings.dyslexia}
            onChange={(value) => updateSettings({ dyslexia: value })}
          />
          <Switch
            label="Reduce motion"
            hint="Stops the windmill and removes transitions."
            checked={settings.reducedMotion}
            onChange={(value) => updateSettings({ reducedMotion: value })}
          />
          <Switch
            label="Sound"
            hint="Short tones for right and wrong answers."
            checked={settings.sound}
            onChange={(value) => updateSettings({ sound: value })}
          />
        </Card>

        <Card>
          <h2>Demo clock</h2>
          <p className="muted">
            Spaced review takes days. This moves the clock forward so you can watch a district fall
            due and then relight it, without waiting a week.
          </p>
          <div className="row">
            <Button onClick={() => advanceClock(1)}>+1 day</Button>
            <Button onClick={() => advanceClock(3)}>+3 days</Button>
            <Button variant="quiet" onClick={resetClock} disabled={save.clockOffsetMs === 0}>
              Back to today
            </Button>
            <span className="small muted">
              {offsetDays === 0
                ? 'Clock is real'
                : `${offsetDays} day${offsetDays === 1 ? '' : 's'} ahead`}
            </span>
          </div>
        </Card>

        <Card>
          <h2>Your data</h2>
          <div className="row">
            <Button onClick={download}>Export save</Button>
            <Button onClick={() => fileInput.current?.click()}>Import save</Button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) upload(file)
              }}
            />
            <Button
              variant="danger"
              onClick={() => {
                if (window.confirm('Reset the town and all progress? This cannot be undone.')) {
                  resetAll()
                  setMessage('Progress reset.')
                }
              }}
            >
              Reset everything
            </Button>
          </div>
          {message ? <p className="small muted">{message}</p> : null}
          <p className="small muted">
            Progress is saved automatically in this browser. Export a file to move it to another
            laptop for the demo.
          </p>
        </Card>
      </div>
    </div>
  )
}
