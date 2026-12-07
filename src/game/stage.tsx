import { useLayoutEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Sign } from './texture'

function nightRoom() {
  const scene = new THREE.Scene()
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(16, 9, 16),
    new THREE.MeshBasicMaterial({ color: '#14202c', side: THREE.BackSide }),
  )
  scene.add(shell)
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.2),
    new THREE.MeshBasicMaterial({ color: '#ffb07a' }),
  )
  glow.position.set(-2.2, 0.6, -7.8)
  scene.add(glow)
  const cool = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 3.2),
    new THREE.MeshBasicMaterial({ color: '#8eb4c8' }),
  )
  cool.position.set(4.4, 1.1, -7.8)
  scene.add(cool)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ color: '#0e141a' }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -4.4
  scene.add(floor)
  return scene
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    obj.geometry.dispose()
    const material = obj.material
    if (Array.isArray(material)) material.forEach((entry) => entry.dispose())
    else material.dispose()
  })
}

export function StudioEnv({ night }: { night: boolean }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const envScene = night ? nightRoom() : new RoomEnvironment()
    const texture = pmrem.fromScene(envScene, 0.04).texture
    const previous = scene.environment
    scene.environment = texture
    scene.environmentIntensity = night ? 0.46 : 1
    return () => {
      scene.environment = previous
      texture.dispose()
      pmrem.dispose()
      disposeScene(envScene)
    }
  }, [gl, scene, night])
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
        mirror={0.26}
        mixStrength={1.15}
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
          color="#e9f4f7"
          transmission={1}
          thickness={0.45}
          roughness={0.04}
          metalness={0}
          ior={1.45}
          transparent
          envMapIntensity={1.55}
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
