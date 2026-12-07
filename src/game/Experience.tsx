import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, N8AO, Bloom, Noise, Vignette, HueSaturation, BrightnessContrast, ToneMapping } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { Visitor } from './character'
import { PlayerRig } from './player'
import { QualityWatch, useQuality } from './quality'
import { StudioEnv } from './stage'
import { Apartments } from './sets/apartments'
import { Airport } from './sets/airport'
import { Expo } from './sets/expo'
import { Office } from './sets/office'
import { Restaurant } from './sets/restaurant'
import { runtime, useSnap } from './store'
import type { LocationId } from './types'

const DAY = '/hdri/kloofendal_misty_morning_1k.hdr'
const INTERIOR = '/hdri/photo_studio_broadway_hall_1k.hdr'
const NIGHT = '/hdri/dikhololo_night_1k.hdr'

const THEME: Record<LocationId, { bg: string; near: number; far: number; exposure: number; hdri: string; env: number }> = {
  airport: { bg: '#a9bcc4', near: 28, far: 84, exposure: 1.05, hdri: DAY, env: 0.72 },
  office: { bg: '#c5d0d2', near: 22, far: 70, exposure: 0.98, hdri: INTERIOR, env: 0.48 },
  expo: { bg: '#d5e0e4', near: 20, far: 58, exposure: 1.02, hdri: DAY, env: 0.62 },
  apartments: { bg: '#15202a', near: 20, far: 64, exposure: 0.96, hdri: NIGHT, env: 0.42 },
  restaurant: { bg: '#cbb8ae', near: 14, far: 42, exposure: 1, hdri: INTERIOR, env: 0.36 },
}

const DAY_STREET = { bg: '#9aafb8', near: 24, far: 70, exposure: 1.02, hdri: DAY, env: 0.7 }

function Sun({ night, mapSize }: { night: boolean; mapSize: number }) {
  const light = useRef<THREE.DirectionalLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  useFrame(() => {
    const sun = light.current
    if (!sun) return
    sun.target = target
    sun.position.set(runtime.x + (night ? -9 : 14), night ? 16 : 22, runtime.z + (night ? -7 : 9))
    target.position.set(runtime.x, runtime.y, runtime.z)
    target.updateMatrixWorld()
  })
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        castShadow
        intensity={night ? 0.55 : 2.6}
        color={night ? '#9eb6c8' : '#f4f7f8'}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-camera-near={0.5}
        shadow-camera-far={48}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.00025}
        shadow-normalBias={0.035}
      />
    </>
  )
}

export function Experience() {
  const location = useSnap((s) => s.location)
  const party = useSnap((s) => s.party)
  const evening = useSnap((s) => s.door && s.broom && s.column)
  const quality = useQuality()
  const night = location === 'apartments' && evening
  const base = location === 'apartments' && !evening ? DAY_STREET : THEME[location]
  const warm = location === 'restaurant'
  const gl = useThree((state) => state.gl)
  const exposure = warm && party ? 1.08 : base.exposure

  useLayoutEffect(() => {
    RectAreaLightUniformsLib.init()
  }, [])

  useLayoutEffect(() => {
    gl.toneMapping = THREE.NoToneMapping
    gl.toneMappingExposure = exposure
  }, [gl, exposure])

  useFrame((state) => {
    const cap = quality === 'low' ? 1 : Math.min(window.devicePixelRatio, 1.5)
    if (state.gl.getPixelRatio() !== cap) state.gl.setPixelRatio(cap)
  })

  return (
    <>
      <color attach="background" args={[party && warm ? '#e4cbb8' : base.bg]} />
      <fog attach="fog" args={[party && warm ? '#e4cbb8' : base.bg, base.near, base.far]} />
      <StudioEnv file={base.hdri} intensity={base.env} />
      <hemisphereLight args={[night ? '#243246' : '#d5e4ea', night ? '#1a140f' : '#8a948f', night ? 0.28 : 0.38]} />
      <ambientLight intensity={night ? 0.05 : 0.08} />
      <Sun night={night} mapSize={quality === 'low' ? 1024 : 2048} />
      <QualityWatch />
      {location === 'airport' && <Airport />}
      {location === 'office' && <Office />}
      {location === 'expo' && <Expo />}
      {location === 'apartments' && <Apartments />}
      {location === 'restaurant' && <Restaurant />}
      <Visitor />
      <PlayerRig />
      <EffectComposer multisampling={0} enableNormalPass={quality === 'high'} stencilBuffer={false}>
        <N8AO enabled={quality === 'high'} halfRes aoRadius={0.45} intensity={1.05} distanceFalloff={0.6} quality="medium" />
        <Bloom intensity={warm ? 0.22 : 0.12} luminanceThreshold={0.86} mipmapBlur luminanceSmoothing={0.25} />
        <HueSaturation hue={warm ? -0.03 : 0.015} saturation={warm ? 0.06 : -0.14} />
        <BrightnessContrast brightness={0.0} contrast={warm ? 0.05 : 0.08} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.12} />
        <Vignette eskil={false} offset={0.18} darkness={0.62} />
      </EffectComposer>
    </>
  )
}
