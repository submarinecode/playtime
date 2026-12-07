import { useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { Experience } from './game/Experience'
import { audio } from './game/audio'
import { useSnap } from './game/store'
import { HUD } from './ui/HUD'
import { TitleScreen } from './ui/TitleScreen'

function AudioBridge() {
  const music = useSnap((s) => s.music)
  const location = useSnap((s) => s.location)
  const party = useSnap((s) => s.party)
  const started = useSnap((s) => s.started)
  const paused = useSnap((s) => s.paused)
  useEffect(() => {
    audio.sync()
  }, [music, location, party, started, paused])
  return null
}

function Veil() {
  const veil = useSnap((s) => s.veil)
  return <div className={`veil ${veil ? 'on' : ''}`} />
}

export function App() {
  return (
    <div className="stage">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 46, near: 0.08, far: 220, position: [8, 4.5, 12] }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          outputColorSpace: THREE.SRGBColorSpace,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.shadowMap.type = THREE.PCFSoftShadowMap
        }}
      >
        <Experience />
      </Canvas>
      <div className="vignette" />
      <AudioBridge />
      <TitleScreen />
      <HUD />
      <Veil />
    </div>
  )
}
