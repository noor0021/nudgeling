import { useState, type ReactNode } from 'react'
import { chooseEnergy, energyToday, go, setSettings } from '../actions'
import { Header, Page } from '../components/Page'
import { radioKeys, radioProps } from '../components/radio'
import { RestoreButton } from '../components/RestoreButton'
import { Hill, Puppy, Stage } from '../components/Scene'
import { LEVELS } from '../day'
import { saveBackup, saveNudge } from '../files'
import { isApplePhone, isInstalled, useInstall } from '../install'
import { DEMO, FOCUS_LENGTHS, isSaving, startOver, useStore } from '../store'
import { hideToast, say } from '../toast'

function Switch({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="card setting switch" onClick={() => onChange(!on)}>
      <span>
        <span className="row-name">{label}</span>
        <span className="small">{hint}</span>
      </span>
      <span className="switch-track" aria-hidden="true" />
    </button>
  )
}

function Choices<T extends string | number>({
  label, options, value, onChange,
}: { label: string; options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <section className="card setting">
      <h2 className="row-name">{label}</h2>
      <div className="choices" role="radiogroup" aria-label={label} onKeyDown={radioKeys}>
        {options.map((o) => (
          <button key={o.value} type="button" {...radioProps(o.value === value)} className="choice" onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </section>
  )
}

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="card setting">
    <h2 className="row-name">{title}</h2>
    {children}
  </section>
)

export function Settings() {
  const s = useStore()
  const { sound, notify, focusLength, nudgeAt } = s.settings
  const install = useInstall()
  const [sure, setSure] = useState(false)

  async function toggleNotify(on: boolean) {
    if (on && (await Notification.requestPermission()) !== 'granted') {
      say('Your browser said no. You can allow it in the browser’s site settings.')
      return
    }
    setSettings({ notify: on })
  }

  return (
    <Page name="settings" bg="linen">
      <Header base={80} title="Settings" sub="Only a few. They are fine as they are." action={{ label: 'Back', onClick: () => go({ name: 'tools' }) }} />
      <div className="settings">
        {!isSaving() && (
          <Card title="This browser is not saving">
            <p className="small">Private windows and full storage do that. Save a backup before you close it.</p>
          </Card>
        )}
        <Choices
          label="Energy today"
          options={LEVELS.map((l) => ({ value: l.level, label: l.name }))}
          value={energyToday(s)}
          onChange={chooseEnergy}
        />
        <Choices
          label="Focus minutes"
          options={FOCUS_LENGTHS.map((n) => ({ value: n, label: String(n) }))}
          value={focusLength}
          onChange={(n) => setSettings({ focusLength: n })}
        />
        <Switch label="Little sounds" hint="Barks, and a chime when time is up" on={sound} onChange={(on) => setSettings({ sound: on })} />
        {'Notification' in window && (
          <Switch
            label="Tell me when time is up"
            hint="While Nudgeling is open in the background"
            on={notify && Notification.permission === 'granted'}
            onChange={(on) => void toggleNotify(on)}
          />
        )}
        <Card title="A daily nudge">
          <p className="small">Your own calendar reminds you, even when this is closed.</p>
          <div className="edit-row">
            <input
              type="time"
              className="input"
              aria-label="Time of the nudge"
              value={nudgeAt}
              onChange={(e) => e.target.value && setSettings({ nudgeAt: e.target.value })}
            />
            <button type="button" className="chip" onClick={() => saveNudge(nudgeAt)}>
              Add to calendar
            </button>
          </div>
        </Card>
        {!isInstalled() && (install || isApplePhone()) && (
          <Card title="Keep Biscuit close">
            {install ? (
              <button type="button" className="chip" onClick={install}>
                Install Nudgeling
              </button>
            ) : (
              <p className="small">Tap Share, then Add to Home Screen. It opens without internet too.</p>
            )}
          </Card>
        )}
        <Card title="Your data">
          <p className="small">It all stays in this browser. No account, no tracking, nobody reads it.</p>
          <div className="setting-row">
            <button type="button" className="chip" onClick={saveBackup}>
              Save a backup
            </button>
            <RestoreButton className="chip">Open a backup</RestoreButton>
            {!sure && (
              <button type="button" className="chip" onClick={() => setSure(true)}>
                Delete everything
              </button>
            )}
          </div>
          {sure && (
            <div className="sure" role="group" aria-label="Delete everything">
              <p>Tasks, notes and bones will be gone for good.</p>
              <div className="pair">
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    hideToast() // an Undo from before must not bring anything back
                    startOver()
                  }}
                >
                  Delete it all
                </button>
                <button type="button" className="chip" autoFocus onClick={() => setSure(false)}>
                  Keep it
                </button>
              </div>
            </div>
          )}
        </Card>
        <a className="btn btn-48" href={`${import.meta.env.BASE_URL}?tour`}>
          How Nudgeling works
        </a>
        <a className="btn btn-48" href={DEMO ? './' : '?demo'}>
          {DEMO ? 'Leave the sample day' : 'See a sample day'}
        </a>
      </div>
      <Stage from={571} to={844} min={210} ground={695.2} boost={1.4} hills={<><Hill y={582} /><Hill y={648} color="var(--hill-dark)" /></>}>
        <Puppy y={695.2} scale={0.7} />
      </Stage>
    </Page>
  )
}
