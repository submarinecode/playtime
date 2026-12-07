import { useLayoutEffect, type ReactNode } from 'react'
import { box } from '../collision'
import { audio } from '../audio'
import { StaticMesh } from '../instances'
import { Citizen } from '../people'
import { Doorway, GlassSheet, GlossFloor, SkyDome } from '../stage'
import { getSnap, runtime, setSnap, toast, useSnap } from '../store'
import { usePaintedTexture } from '../texture'
import type { World, Xform } from '../types'

const BAY = 7.15
const PARTY = 0.28

function bay(index: number) {
  const left = -14.9 + index * (BAY + PARTY)
  return { left, right: left + BAY, center: left + BAY / 2 }
}

function drawTv(tint: string) {
  return (g: CanvasRenderingContext2D, w: number, h: number) => {
    g.fillStyle = tint
    g.fillRect(0, 0, w, h)
    g.fillStyle = 'rgba(255,255,255,0.78)'
    g.fillRect(w * 0.34, h * 0.16, w * 0.28, h * 0.62)
    g.fillStyle = 'rgba(255,255,255,0.35)'
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 3; x++) g.fillRect(w * 0.38 + x * w * 0.07, h * 0.24 + y * h * 0.1, w * 0.04, h * 0.045)
    }
    g.fillStyle = 'rgba(20,28,34,0.35)'
    g.fillRect(0, h * 0.72, w, h * 0.28)
  }
}

function Television({ position, tint }: { position: [number, number, number]; tint: string }) {
  const tex = usePaintedTexture(160, 100, tint, drawTv(tint))
  return (
    <group position={position}>
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[1.05, 0.68, 0.06]} />
        <meshStandardMaterial color="#1c2428" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[0.9, 0.54]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Room({
  index,
  floor,
  lamp,
  children,
}: {
  index: number
  floor: string
  lamp: string
  children?: ReactNode
}) {
  const { left, right, center } = bay(index)
  return (
    <group>
      <mesh position={[center, 0.04, -3.4]} receiveShadow>
        <boxGeometry args={[BAY - 0.08, 0.08, 6.2]} />
        <meshStandardMaterial color={floor} roughness={0.72} />
      </mesh>
      <mesh position={[center, 1.6, -6.45]}>
        <boxGeometry args={[BAY, 3.2, 0.12]} />
        <meshStandardMaterial color="#d9d3c8" roughness={0.8} />
      </mesh>
      <mesh position={[center, 3.15, -3.3]}>
        <boxGeometry args={[BAY, 0.08, 6.3]} />
        <meshStandardMaterial color="#efeae2" roughness={0.7} />
      </mesh>
      {index < 3 && (
        <mesh position={[right + PARTY / 2, 1.6, -3.3]}>
          <boxGeometry args={[PARTY, 3.2, 6.3]} />
          <meshStandardMaterial color="#cfc8be" roughness={0.7} />
        </mesh>
      )}
      <mesh position={[left + 0.35, 1.7, -0.15]}>
        <boxGeometry args={[0.12, 2.7, 0.08]} />
        <meshStandardMaterial color="#c8beb0" roughness={0.7} />
      </mesh>
      <mesh position={[right - 0.35, 1.7, -0.15]}>
        <boxGeometry args={[0.12, 2.7, 0.08]} />
        <meshStandardMaterial color="#c8beb0" roughness={0.7} />
      </mesh>
      <GlassSheet transmission width={BAY - 0.7} height={2.55} position={[center, 1.58, 0.02]} />
      <mesh position={[center, 0.22, 0.08]}>
        <boxGeometry args={[BAY, 0.16, 0.12]} />
        <meshStandardMaterial color="#8d98a0" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[center, 2.95, 0.08]}>
        <boxGeometry args={[BAY, 0.08, 0.1]} />
        <meshStandardMaterial color="#8d98a0" metalness={0.7} roughness={0.3} />
      </mesh>
      <group position={[center - 1.6, 2.35, -1.6]}>
        <mesh>
          <cylinderGeometry args={[0.18, 0.22, 0.12, 12]} />
          <meshStandardMaterial color="#f3ecdf" roughness={0.6} />
        </mesh>
        <pointLight color={lamp} intensity={11} distance={7.5} decay={2} />
      </group>
      {children}
    </group>
  )
}

const WARM: Xform[] = []
const COOL: Xform[] = []
for (let col = 0; col < 10; col++) {
  for (let row = 0; row < 5; row++) {
    if ((col * 3 + row) % 5 === 0) continue
    const item = { x: -12 + col * 2.55, y: 1.5 + row * 1.3, z: 12.28, sx: 0.62, sy: 0.82, sz: 0.06 }
    if ((col + row) % 3 === 0) WARM.push(item)
    else COOL.push(item)
  }
}

export function Apartments() {
  const friend = useSnap((s) => s.friend)
  const a = bay(0)
  const b = bay(1)
  const c = bay(2)
  const d = bay(3)

  useLayoutEffect(() => {
    const blocks = [
      box(0, 0.22, 30, 0.18, 0, 3.2),
      box(0, 12.5, 36, 0.4, 0, 9),
      box(-18, 7.2, 0.25, 10, 0, 6),
      box(-18, 1.2, 0.25, 2.2, 0, 6),
      box(18, 7.2, 0.25, 10, 0, 6),
      box(18, 1.2, 0.25, 2.2, 0, 6),
      box(9.2, 6.6, 2.2, 1.05, 0, 1.2),
    ]
    const world: World = {
      blocks,
      bounds: { minX: -17.4, maxX: 17.4, minZ: 0.55, maxZ: 11.7 },
      groundY: () => 0,
      overlooks: [],
      camMaxY: 14,
      portals: [
        { x: -17.15, z: 3.15, radius: 1.2, to: 'expo' },
        { x: 17.15, z: 3.15, radius: 1.2, to: 'restaurant' },
      ],
      interacts: [
        {
          id: 'friend',
          x: c.center,
          z: 0.95,
          radius: 1.45,
          label: 'E   Ring Marchand',
          hidden: () => getSnap().friend,
          use: () => {
            if (getSnap().friend) return
            setSnap({ friend: true })
            audio.blip('switch')
            toast('He waves. The window keeps the handshake.')
          },
        },
      ],
    }
    runtime.world = world
    return () => {
      if (runtime.world === world) runtime.world = null
    }
  }, [c.center])

  return (
    <group>
      <SkyDome top="#070b12" horizon="#1b2c3c" ground="#0c1218" />
      <mesh position={[40, 18, -30]}>
        <sphereGeometry args={[1.1, 16, 16]} />
        <meshBasicMaterial color="#f2f4ef" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 2.3]} receiveShadow>
        <planeGeometry args={[36, 3.8]} />
        <meshStandardMaterial color="#2a3238" roughness={0.82} metalness={0.05} />
      </mesh>
      <GlossFloor width={36} depth={4.3} color="#141a20" position={[0, 0.01, 6.45]} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.04, 10.2]} receiveShadow>
        <planeGeometry args={[36, 3.4]} />
        <meshStandardMaterial color="#262e34" roughness={0.78} />
      </mesh>
      <mesh position={[0, 4.2, 14]}>
        <boxGeometry args={[34, 8.4, 3.2]} />
        <meshStandardMaterial color="#1a222a" roughness={0.7} metalness={0.15} />
      </mesh>
      <StaticMesh items={WARM}>
        <boxGeometry />
        <meshStandardMaterial color="#ffb27a" emissive="#ff9a55" emissiveIntensity={1.4} />
      </StaticMesh>
      <StaticMesh items={COOL}>
        <boxGeometry />
        <meshStandardMaterial color="#b7c9d4" emissive="#9eb6c6" emissiveIntensity={0.7} />
      </StaticMesh>

      <Room index={0} floor="#d7d0c4" lamp="#ffc49a">
        <mesh position={[a.center + 1.5, 0.45, -2.3]} castShadow>
          <boxGeometry args={[1.8, 0.45, 0.8]} />
          <meshStandardMaterial color="#8d8680" roughness={0.75} />
        </mesh>
        <Citizen position={[a.center + 2.15, 0.42, -2.35]} heading={-Math.PI / 2} variant="suit" seated />
        <Television position={[a.center - 1.8, 1.15, -5.3]} tint="#6f8ea8" />
      </Room>
      <Room index={1} floor="#e4d5cc" lamp="#ffb48a">
        <mesh position={[b.center, 0.42, -3.4]} castShadow>
          <boxGeometry args={[1.4, 0.08, 0.8]} />
          <meshStandardMaterial color="#c4b29a" roughness={0.6} />
        </mesh>
        <Citizen position={[b.center - 2.15, 0.42, -2.35]} heading={Math.PI / 2} variant="cream" seated />
        <Television position={[b.center + 1.7, 1.15, -5.2]} tint="#8e6d78" />
      </Room>
      <Room index={2} floor="#ddd4c6" lamp="#ffd0a4">
        <mesh position={[c.center - 1.2, 0.48, -4.2]} castShadow>
          <boxGeometry args={[0.7, 0.9, 0.7]} />
          <meshStandardMaterial color="#6d6258" roughness={0.7} />
        </mesh>
        <Citizen
          position={[c.center + 0.2, 0, friend ? -1.05 : -3.5]}
          heading={friend ? Math.PI : 0.6}
          variant="rust"
          wave={friend}
        />
        <Television position={[c.center - 2, 1.2, -5.35]} tint="#7e92a4" />
        <mesh position={[c.center + 2.4, 1.15, 0.28]}>
          <boxGeometry args={[0.16, 0.28, 0.06]} />
          <meshStandardMaterial color="#c6a15b" metalness={0.6} roughness={0.35} />
        </mesh>
      </Room>
      <Room index={3} floor="#d5d8de" lamp="#f0d8ff">
        <mesh position={[d.center, 0.38, -2.15]} castShadow>
          <boxGeometry args={[1.9, 0.42, 0.8]} />
          <meshStandardMaterial color="#6f7c86" roughness={0.7} />
        </mesh>
        <Citizen position={[d.center, 0.4, -2.55]} heading={0} variant="sage" seated />
        <Television position={[d.center, 1.15, -5.25]} tint="#6a8f96" />
      </Room>

      {[-10, -2, 6, 14].map((x) => (
        <group key={x} position={[x, 0, 4.15]}>
          <mesh position={[0, 1.7, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.07, 3.4, 8]} />
            <meshStandardMaterial color="#2a3136" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0.35, 3.35, 0]}>
            <boxGeometry args={[0.7, 0.08, 0.08]} />
            <meshStandardMaterial color="#2a3136" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0.62, 3.22, 0]}>
            <sphereGeometry args={[0.12, 12, 12]} />
            <meshStandardMaterial color="#d5e6f0" emissive="#d0e2ee" emissiveIntensity={1.5} />
          </mesh>
          <pointLight position={[0.62, 3.1, 0.2]} color="#d5e4ee" intensity={7} distance={8} decay={2} />
        </group>
      ))}

      <group position={[9.2, 0, 6.6]} rotation={[0, 0.4, 0]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[2.3, 0.55, 1.05]} />
          <meshStandardMaterial color="#d9d3c6" roughness={0.4} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[1.2, 0.4, 1.02]} />
          <meshStandardMaterial color="#8fd0de" roughness={0.08} metalness={0.1} transparent opacity={0.55} />
        </mesh>
        <mesh position={[0, 0.22, 0.7]}>
          <boxGeometry args={[2.1, 0.28, 0.35]} />
          <meshStandardMaterial color="#2c3236" metalness={0.4} roughness={0.45} />
        </mesh>
      </group>

      <Doorway position={[-17.35, 0, 3.15]} rotation={Math.PI / 2} label="SALON" sub="Back to the day" />
      <Doorway position={[17.35, 0, 3.15]} rotation={-Math.PI / 2} label="ROYAL GARDEN" sub="Opening night" />
    </group>
  )
}
