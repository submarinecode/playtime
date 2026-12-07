import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { runtime } from './store'

function Leg({ side }: { side: -1 | 1 }) {
  const hip = useRef<Group>(null)
  const knee = useRef<Group>(null)
  useFrame(() => {
    const amount = Math.min(1, runtime.speed / 2.2)
    const swing = Math.sin(runtime.phase) * side
    if (hip.current) hip.current.rotation.x = -swing * 0.65 * amount
    if (knee.current) knee.current.rotation.x = Math.max(0, swing) * 0.9 * amount
  })
  return (
    <group ref={hip} position={[side * 0.1, 0.9, 0]}>
      <mesh position={[0, -0.18, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.2, 3, 7]} />
        <meshStandardMaterial color="#4a5160" roughness={0.82} />
      </mesh>
      <group ref={knee} position={[0, -0.38, 0]}>
        <mesh position={[0, -0.16, 0]} castShadow>
          <capsuleGeometry args={[0.046, 0.16, 3, 7]} />
          <meshStandardMaterial color="#4a5160" roughness={0.82} />
        </mesh>
        <mesh position={[0, -0.3, 0]}>
          <boxGeometry args={[0.09, 0.07, 0.1]} />
          <meshStandardMaterial color="#c9c3b6" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.36, -0.03]} castShadow>
          <boxGeometry args={[0.1, 0.065, 0.2]} />
          <meshStandardMaterial color="#241f1c" roughness={0.5} metalness={0.08} />
        </mesh>
      </group>
    </group>
  )
}

export function Visitor() {
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)

  useFrame(({ clock }) => {
    const group = root.current
    if (!group) return
    group.position.set(runtime.x, runtime.y, runtime.z)
    group.rotation.y = runtime.heading
    const amount = Math.min(1, runtime.speed / 2.2)
    const swing = Math.sin(runtime.phase)
    const bob = Math.abs(Math.sin(runtime.phase)) * 0.028 * amount
    const breathe = Math.sin(clock.elapsedTime * 1.4) * 0.008 * (1 - amount)
    if (body.current) body.current.position.y = bob + breathe
    if (armL.current) armL.current.rotation.x = swing * 0.45 * amount
    if (armR.current) armR.current.rotation.x = -swing * 0.45 * amount
  })

  return (
    <group ref={root}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.025, 0]}>
        <circleGeometry args={[0.36, 18]} />
        <meshBasicMaterial color="#1a2226" transparent opacity={0.2} depthWrite={false} />
      </mesh>
      <Leg side={-1} />
      <Leg side={1} />
      <group ref={body}>
        <mesh position={[0, 1.16, 0.01]} rotation={[-0.05, 0, 0]} castShadow>
          <boxGeometry args={[0.44, 0.58, 0.26]} />
          <meshStandardMaterial color="#c6b59a" roughness={0.58} metalness={0.04} />
        </mesh>
        <mesh position={[0, 0.72, 0.02]} castShadow>
          <boxGeometry args={[0.52, 0.38, 0.32]} />
          <meshStandardMaterial color="#c2b094" roughness={0.62} />
        </mesh>
        <mesh position={[0, 1.02, 0.02]}>
          <boxGeometry args={[0.46, 0.045, 0.28]} />
          <meshStandardMaterial color="#6a6156" roughness={0.48} />
        </mesh>
        <mesh position={[0, 1.46, -0.02]}>
          <boxGeometry args={[0.2, 0.07, 0.16]} />
          <meshStandardMaterial color="#b5a48c" roughness={0.6} />
        </mesh>
        <group ref={armL} position={[-0.28, 1.36, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.26, 3, 6]} />
            <meshStandardMaterial color="#c6b59a" roughness={0.58} />
          </mesh>
          <group position={[-0.02, -0.36, 0.02]} rotation={[0.18, 0, 0.08]}>
            <mesh position={[0.03, 0.02, 0]} rotation={[0, 0, -0.4]}>
              <torusGeometry args={[0.05, 0.011, 8, 14, Math.PI * 1.15]} />
              <meshStandardMaterial color="#3a342c" roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.4, 0]} castShadow>
              <cylinderGeometry args={[0.013, 0.013, 0.74, 8]} />
              <meshStandardMaterial color="#1c1e20" roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.8, 0]} rotation={[Math.PI, 0, 0]} castShadow>
              <coneGeometry args={[0.02, 0.07, 8]} />
              <meshStandardMaterial color="#1c1e20" roughness={0.4} />
            </mesh>
          </group>
        </group>
        <group ref={armR} position={[0.28, 1.36, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.26, 3, 6]} />
            <meshStandardMaterial color="#c6b59a" roughness={0.58} />
          </mesh>
        </group>
        <mesh position={[0, 1.64, 0]} castShadow>
          <sphereGeometry args={[0.112, 20, 16]} />
          <meshStandardMaterial color="#e0c4a8" roughness={0.62} />
        </mesh>
        <mesh position={[0.035, 1.62, -0.09]}>
          <boxGeometry args={[0.035, 0.055, 0.05]} />
          <meshStandardMaterial color="#d7b394" roughness={0.6} />
        </mesh>
        <mesh position={[-0.038, 1.66, -0.09]} scale={[1, 0.55, 1]}>
          <sphereGeometry args={[0.014, 8, 8]} />
          <meshStandardMaterial color="#1c2428" roughness={0.4} />
        </mesh>
        <mesh position={[0.038, 1.66, -0.09]} scale={[1, 0.55, 1]}>
          <sphereGeometry args={[0.014, 8, 8]} />
          <meshStandardMaterial color="#1c2428" roughness={0.4} />
        </mesh>
        <group position={[0.07, 1.58, -0.1]} rotation={[1.15, 0.2, -0.5]}>
          <mesh>
            <cylinderGeometry args={[0.008, 0.008, 0.08, 6]} />
            <meshStandardMaterial color="#2a241e" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial color="#6b3a28" roughness={0.55} />
          </mesh>
        </group>
        <mesh position={[0, 1.76, 0]} rotation={[0, 0, 0.06]} castShadow>
          <cylinderGeometry args={[0.155, 0.155, 0.02, 18]} />
          <meshStandardMaterial color="#3f3933" roughness={0.82} />
        </mesh>
        <mesh position={[0, 1.83, 0]} rotation={[0, 0, 0.06]} castShadow>
          <cylinderGeometry args={[0.088, 0.1, 0.11, 14]} />
          <meshStandardMaterial color="#3f3933" roughness={0.84} />
        </mesh>
      </group>
    </group>
  )
}
