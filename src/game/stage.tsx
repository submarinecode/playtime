import { useLayoutEffect, useMemo } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { Sign } from './texture'

export function StudioEnv({ file, intensity }: { file: string; intensity: number }) {
  const texture = useLoader(RGBELoader, file)
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  useLayoutEffect(() => {
    texture.mapping = THREE.EquirectangularReflectionMapping
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromEquirectangular(texture).texture
    const previous = scene.environment
    scene.environment = env
    scene.environmentIntensity = intensity
    return () => {
      scene.environment = previous
      env.dispose()
      pmrem.dispose()
    }
  }, [texture, gl, scene, intensity])
  return null
}

export function GlossFloor({
  width,
  depth,
  color,
  position = [0, 0, 0] as [number, number, number],
}: {
  width: number
  depth: number
  color: string
  position?: [number, number, number]
}) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={position} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <MeshReflectorMaterial
        color={color}
        roughness={0.26}
        metalness={0.48}
        mirror={0.38}
        mixStrength={1.35}
        mixBlur={0.85}
        resolution={512}
        blur={[180, 56]}
        depthScale={0.55}
        minDepthThreshold={0.18}
        maxDepthThreshold={1.4}
        envMapIntensity={0.85}
      />
    </mesh>
  )
}

export function SkyDome({ top, horizon, ground }: { top: string; horizon: string; ground: string }) {
  const geometry = useMemo(() => {
    const geo = new THREE.SphereGeometry(150, 28, 16)
    const colors: number[] = []
    const pos = geo.attributes.position
    if (!pos) return geo
    const cTop = new THREE.Color(top)
    const cHor = new THREE.Color(horizon)
    const cGround = new THREE.Color(ground)
    const color = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 150
      if (y > 0) color.copy(cHor).lerp(cTop, y ** 0.55)
      else color.copy(cHor).lerp(cGround, (-y) ** 0.75)
      colors.push(color.r, color.g, color.b)
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    return geo
  }, [top, horizon, ground])

  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <meshBasicMaterial vertexColors side={THREE.BackSide} depthWrite={false} />
    </mesh>
  )
}

export function Metal({ color = '#8e9ca3' }: { color?: string }) {
  return <meshStandardMaterial color={color} metalness={0.82} roughness={0.28} />
}

export function Doorway({
  position,
  rotation = 0,
  label,
  sub,
  width = 1.75,
  height = 2.5,
}: {
  position: [number, number, number]
  rotation?: number
  label: string
  sub?: string
  width?: number
  height?: number
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[-width / 2, height / 2, 0]} castShadow>
        <boxGeometry args={[0.08, height, 0.14]} />
        <Metal />
      </mesh>
      <mesh position={[width / 2, height / 2, 0]} castShadow>
        <boxGeometry args={[0.08, height, 0.14]} />
        <Metal />
      </mesh>
      <mesh position={[0, height, 0]} castShadow>
        <boxGeometry args={[width + 0.08, 0.08, 0.14]} />
        <Metal />
      </mesh>
      <Sign
        lines={[label]}
        sub={sub}
        width={Math.max(1.5, width)}
        height={sub ? 0.62 : 0.4}
        position={[0, height + (sub ? 0.48 : 0.36), 0.02]}
      />
    </group>
  )
}

export function GlassSheet({
  width,
  height,
  position,
  rotation,
  transmission = false,
}: {
  width: number
  height: number
  position: [number, number, number]
  rotation?: [number, number, number]
  transmission?: boolean
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      {transmission ? (
        <meshPhysicalMaterial
          color="#e7f2f6"
          transmission={1}
          thickness={0.65}
          roughness={0.015}
          metalness={0}
          ior={1.5}
          attenuationColor="#b7ced8"
          attenuationDistance={2.2}
          transparent
          envMapIntensity={1.7}
          side={THREE.DoubleSide}
        />
      ) : (
        <meshPhysicalMaterial
          color="#d7e6eb"
          roughness={0.05}
          metalness={0}
          transmission={0}
          transparent
          opacity={0.16}
          envMapIntensity={2.1}
          depthWrite={false}
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      )}
    </mesh>
  )
}
