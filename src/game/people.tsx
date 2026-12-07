import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { Human, type HumanVariant } from './humans'

export type PersonVariant = Exclude<HumanVariant, 'hulot'>

export function Citizen({
  position,
  heading = 0,
  variant = 'suit',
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
    const t = clock.elapsedTime * 2.1 + phase
    group.position.y = position[1] + Math.abs(Math.sin(t)) * 0.04
    group.rotation.y = heading + Math.sin(t * 0.5) * 0.35
  })
  return (
    <group ref={ref} position={position} rotation={[0, heading, 0]} scale={scale}>
      <Human variant={variant} clip={dance || wave ? 'wave' : 'idle'} phase={phase} />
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
    const span = (clock.elapsedTime * speed * 0.22 + offset) % 2
    const t = span < 1 ? span : 2 - span
    const x = from[0] + (to[0] - from[0]) * t
    const z = from[1] + (to[1] - from[1]) * t
    const dir = span < 1 ? 1 : -1
    const dx = (to[0] - from[0]) * dir
    const dz = (to[1] - from[1]) * dir
    group.position.set(x, 0, z)
    group.rotation.y = Math.atan2(-dx, -dz)
  })
  return (
    <group ref={ref}>
      <Human variant={variant} clip="walk" phase={offset} />
    </group>
  )
}
