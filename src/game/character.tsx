import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { Human, type ClipName } from './humans'
import { runtime } from './store'

export function Visitor() {
  const ref = useRef<Group>(null)
  const [clip, setClip] = useState<ClipName>('idle')
  useFrame(() => {
    const group = ref.current
    if (!group) return
    group.position.set(runtime.x, runtime.y, runtime.z)
    group.rotation.y = runtime.heading
    const next: ClipName = runtime.speed > 3.4 ? 'run' : runtime.speed > 0.22 ? 'walk' : 'idle'
    if (next !== clip) setClip(next)
  })
  return (
    <group ref={ref}>
      <Human variant="hulot" clip={clip} />
    </group>
  )
}
