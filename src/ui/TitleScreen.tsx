import { PLACES } from '../game/places'
import { audio } from '../game/audio'
import { applySpawn, getSnap, setSnap, startGame, useSnap } from '../game/store'
import type { LocationId } from '../game/types'

function preview(id: LocationId) {
  if (getSnap().started || getSnap().location === id) return
  setSnap({ veil: true })
  window.setTimeout(() => {
    applySpawn(id)
    setSnap({ location: id, veil: false })
  }, 280)
}

export function TitleScreen() {
  const started = useSnap((s) => s.started)
  const location = useSnap((s) => s.location)

  return (
    <div className={`title ${started ? 'title-hide' : ''}`}>
      <div className="panel">
        <div className="kicker">
          <span>Paris</span>
          <span>1967</span>
        </div>
        <h1>Playtime</h1>
        <p className="lede">A third-person stroll through a city of glass.</p>
        <button
          className="go"
          type="button"
          onClick={() => {
            void audio.start()
            startGame()
          }}
        >
          Enter the city
        </button>
        <p className="where-label">Or begin in</p>
        <div className="where">
          {PLACES.map((place) => (
            <button
              key={place.id}
              type="button"
              className={place.id === location ? 'on' : ''}
              onClick={() => preview(place.id)}
            >
              <strong>{place.label}</strong>
              <em>{place.line}</em>
            </button>
          ))}
        </div>
        <ul className="keys">
          <li>WASD move</li>
          <li>Mouse orbit</li>
          <li>E interact</li>
          <li>Shift hurry</li>
        </ul>
        <p className="fine">
          Original geometry and sound, inspired by Jacques Tati’s Playtime. No film stills, footage, or audio.
        </p>
      </div>
    </div>
  )
}
