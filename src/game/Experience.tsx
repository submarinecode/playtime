import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { Visitor } from './character'
import { PlayerRig } from './player'
import { StudioEnv } from './stage'
import { Apartments } from './sets/apartments'
import { Airport } from './sets/airport'
import { Expo } from './sets/expo'
import { Office } from './sets/office'
import { Restaurant } from './sets/restaurant'
import { runtime, useSnap } from './store'
import type { LocationId } from './types'

const THEME: Record<LocationId, { bg: string; near: number; far: number; night: boolean; exposure: number }> = {
  airport: { bg: '#b7c6cc', near: 32, far: 90, night: false, exposure: 1.05 },
  office: { bg: '#c5d0d2', near: 26, far: 74, night: false, exposure: 1 },
  expo: { bg: '#d7e0e2', near: 22, far: 62, night: false, exposure: 1.06 },
  apartments: { bg: '#15202a', near: 22, far: 68, night: true, exposure: 1.05 },
  restaurant: { bg: '#cbbfb8', near: 16, far: 46, night: false, exposure: 1.02 },
}

function Sun({ night }: { night: boolean }) {
  const light = useRef<THREE.DirectionalLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  useFrame(() => {
    const sun = light.current
    if (!sun) return
    sun.target = target
    sun.position.set(runtime.x + (night ? -8 : 12), night ? 14 : 20, runtime.z + (night ? -6 : 8))
    target.position.set(runtime.x, runtime.y, runtime.z)
    target.updateMatrixWorld()
  })
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        castShadow
        intensity={night ? 0.42 : 2.45}
        color={night ? '#9eb6c8' : '#f6f8f8'}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.4}
        shadow-camera-far={46}
        shadow-camera-left={-13}
        shadow-camera-right={13}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-bias={-0.00022}
        shadow-normalBias={0.04}
      />
    </>
  )
}

export function Experience() {
  const location = useSnap((s) => s.location)
  const party = useSnap((s) => s.party)
  const theme = THEME[location]
  const gl = useThree((state) => state.gl)
  const exposure = location === 'restaurant' && party ? 1.08 : theme.exposure

  useLayoutEffect(() => {
    RectAreaLightUniformsLib.init()
  }, [])

  useLayoutEffect(() => {
    gl.toneMappingExposure = exposure
  }, [gl, exposure])

  return (
    <>
      <color attach="background" args={[party && location === 'restaurant' ? '#d8c2b4' : theme.bg]} />
      <fog attach="fog" args={[party && location === 'restaurant' ? '#d8c2b4' : theme.bg, theme.near, theme.far]} />
      <StudioEnv night={theme.night} />
      <hemisphereLight args={[theme.night ? '#243246' : '#d7e6ee', theme.night ? '#1a140f' : '#8c9692', theme.night ? 0.34 : 0.48]} />
      <ambientLight intensity={theme.night ? 0.06 : 0.16} />
      <Sun night={theme.night} />
      {location === 'airport' && <Airport />}
      {location === 'office' && <Office />}
      {location === 'expo' && <Expo />}
      {location === 'apartments' && <Apartments />}
      {location === 'restaurant' && <Restaurant />}
      <Visitor />
      <PlayerRig />
    </>
  )
}
