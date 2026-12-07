import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'

const LOOK = {
  suit: { cloth: '#5d6872', pants: '#3c4450', shirt: '#d7dde2', hat: '#2c3338' },
  dark: { cloth: '#2a3036', pants: '#22262a', shirt: '#cfc8bc', hat: '#1a1e22' },
  sage: { cloth: '#6e7f74', pants: '#465148', shirt: '#e7e2d6', hat: '#3e4842' },
  worker: { cloth: '#4c5c68', pants: '#3a4650', shirt: '#ddd6cb', hat: '#2c3640' },
  waiter: { cloth: '#f4f1ea', pants: '#2b2428', shirt: '#f7f4ee', hat: '#6e2433' },
  guest: { cloth: '#8d4c55', pants: '#6a3840', shirt: '#f4e7de', hat: '#5a3036' },
  rust: { cloth: '#8a5340', pants: '#3e342f', shirt: '#f0e6d6', hat: '#694033' },
  cream: { cloth: '#d7cec0', pants: '#8d8478', shirt: '#f6f1e8', hat: '#b7aa96' },
} as const

export type PersonVariant = keyof typeof LOOK

function Body({
  variant,
  seated,
  wave,
}: {
  variant: PersonVariant
  seated?: boolean
  wave?: boolean
}) {
  const look = LOOK[variant]
  const arm = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!arm.current || !wave) return
    arm.current.rotation.x = -1.15 + Math.sin(clock.elapsedTime * 5) * 0.35
    arm.current.rotation.z = 0.35
  })
  return (
    <group>
      {!seated && (
        <>
          <mesh position={[-0.09, 0.42, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.42, 3, 6]} />
            <meshStandardMaterial color={look.pants} roughness={0.8} />
          </mesh>
          <mesh position={[0.09, 0.42, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.42, 3, 6]} />
            <meshStandardMaterial color={look.pants} roughness={0.8} />
          </mesh>
        </>
      )}
      <mesh position={[0, seated ? 0.98 : 1.05, 0]} castShadow>
        <capsuleGeometry args={[0.16, seated ? 0.28 : 0.36, 4, 8]} />
        <meshStandardMaterial color={look.cloth} roughness={0.72} />
      </mesh>
      <mesh position={[0, seated ? 1.18 : 1.28, 0.02]}>
        <boxGeometry args={[0.18, 0.12, 0.04]} />
        <meshStandardMaterial color={look.shirt} roughness={0.7} />
      </mesh>
      <mesh position={[0, seated ? 1.38 : 1.52, 0]} castShadow>
        <sphereGeometry args={[0.11, 16, 12]} />
        <meshStandardMaterial color="#e0c4a8" roughness={0.62} />
      </mesh>
      <mesh position={[0, seated ? 1.5 : 1.66, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.025, 14]} />
        <meshStandardMaterial color={look.hat} roughness={0.8} />
      </mesh>
      <mesh position={[0, seated ? 1.56 : 1.73, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.09, 0.1, 12]} />
        <meshStandardMaterial color={look.hat} roughness={0.8} />
      </mesh>
      <group ref={arm} position={[0.2, seated ? 1.12 : 1.22, 0]}>
        <mesh position={[0, -0.16, 0]}>
          <capsuleGeometry args={[0.04, 0.22, 3, 6]} />
          <meshStandardMaterial color={look.cloth} roughness={0.72} />
        </mesh>
      </group>
    </group>
  )
}

export function Citizen({
  position,
  heading = 0,
  variant = 'suit',
  seated = false,
  dance = false,
  wave = false,
  phase = 0,
  scale = 1,
}: {
  position: [number, number, number]
  heading?: number
  variant?: PersonVariant
  seated?: boolean
  dance?: boolean
  wave?: boolean
  phase?: number
  scale?: number
}) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    const group = ref.current
    if (!group || !dance) return
    const t = clock.elapsedTime * 2.2 + phase
    group.position.y = position[1] + Math.abs(Math.sin(t)) * 0.08
    group.rotation.y = heading + Math.sin(t) * 0.45
  })
  return (
    <group
      ref={ref}
      position={position}
      rotation={[0, heading, 0]}
      scale={scale}
    >
      <Body variant={variant} seated={seated} wave={wave} />
    </group>
  )
}

export function Walker({
  from,
  to,
  variant = 'suit',
  speed = 0.85,
  offset = 0,
}: {
  from: [number, number]
  to: [number, number]
  variant?: PersonVariant
  speed?: number
  offset?: number
}) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    const group = ref.current
    if (!group) return
    const span = (clock.elapsedTime * speed + offset) % 2
    const t = span < 1 ? span : 2 - span
    const x = from[0] + (to[0] - from[0]) * t
    const z = from[1] + (to[1] - from[1]) * t
    const dir = span < 1 ? 1 : -1
    const dx = (to[0] - from[0]) * dir
    const dz = (to[1] - from[1]) * dir
    group.position.set(x, Math.abs(Math.sin(clock.elapsedTime * 7 + offset)) * 0.02, z)
    group.rotation.y = Math.atan2(-dx, -dz)
  })
  return (
    <group ref={ref}>
      <Body variant={variant} />
    </group>
  )
}
