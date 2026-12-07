import { useEffect, useState } from 'react'
import { PLACE } from '../game/places'
import { audio } from '../game/audio'
import { hintFor, prepCount, resetGame, salonCount, setSnap, useSnapshot } from '../game/store'

export function HUD() {
  const snap = useSnapshot()
  const [arrived, setArrived] = useState(false)

  useEffect(() => {
    if (!snap.started) return
    setArrived(true)
    const timer = window.setTimeout(() => setArrived(false), 2200)
    return () => window.clearTimeout(timer)
  }, [snap.location, snap.started])

  if (!snap.started) return null
  const place = PLACE[snap.location]
  const salon = salonCount(snap)
  const prep = prepCount(snap)

  return (
    <>
      <div className={`arrival ${arrived ? 'show' : ''}`}>
        <span>{place.label}</span>
        <small>{place.line}</small>
      </div>
      <header className="hud-top">
        <p className="loc">{place.label}</p>
        <button type="button" className="texty" onClick={() => setSnap({ music: !snap.music })}>
          {snap.music ? 'Sound on' : 'Sound off'}
        </button>
      </header>
      <aside className="quest">
        <p className="quest-kicker">The evening</p>
        <ol>
          <li className={snap.giffard ? 'done' : ''}>
            <span>Mr. Giffard</span>
            <em>{snap.giffard ? 'Noted' : 'Find him'}</em>
          </li>
          <li className={salon === 3 ? 'done' : ''}>
            <span>The salon</span>
            <em>{salon}/3</em>
          </li>
          <li className={prep === 5 ? 'done' : ''}>
            <span>Royal Garden</span>
            <em>{prep}/5</em>
          </li>
          <li className={snap.party ? 'done' : ''}>
            <span>Opening night</span>
            <em>{snap.party ? 'Stay' : 'Soon'}</em>
          </li>
        </ol>
        <p className="hint">{hintFor(snap)}</p>
      </aside>
      {snap.prompt && <div className="prompt">{snap.prompt}</div>}
      {snap.toast && <div className="toast">{snap.toast}</div>}
      <p className="foot">WASD move · mouse orbit · E interact · Shift hurry · M sound · Esc pause</p>
      {snap.paused && (
        <div className="pause">
          <div>
            <p className="quest-kicker">Paused</p>
            <h2>The city waits.</h2>
            <button type="button" onClick={() => setSnap({ paused: false })}>
              Continue
            </button>
            <button
              type="button"
              onClick={() => {
                setSnap({ music: !snap.music })
                audio.sync()
              }}
            >
              {snap.music ? 'Silence the room' : 'Restore the room'}
            </button>
            <button type="button" onClick={() => setSnap({ started: false, paused: false })}>
              Title
            </button>
            <button type="button" onClick={resetGame}>
              Begin again
            </button>
          </div>
        </div>
      )}
    </>
  )
}
