import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { PointLight } from 'three'
import * as THREE from 'three'
import { box } from '../collision'
import { audio } from '../audio'
import { Citizen } from '../people'
import { Doorway, GlossFloor } from '../stage'
import { getSnap, markPrep, runtime, useSnap } from '../store'
import { usePaintedTexture } from '../texture'
import type { World } from '../types'

const TABLES: [number, number, boolean][] = [
  [-8, -2.6, true],
  [-4.2, -2.6, true],
  [-8, 1.4, false],
  [-4.2, 1.4, false],
]

function Chandelier({ position, on }: { position: [number, number, number]; on: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.9, 6]} />
        <meshStandardMaterial color="#b08948" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh>
        <torusGeometry args={[0.42, 0.02, 8, 20]} />
        <meshStandardMaterial color="#c6a15b" metalness={0.75} roughness={0.28} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.42, -0.12, Math.sin(a) * 0.42]}>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshStandardMaterial
              color={on ? '#fff1d4' : '#8a8078'}
              emissive={on ? '#ffd8a8' : '#000'}
              emissiveIntensity={on ? 2.2 : 0}
            />
          </mesh>
        )
      })}
      {!on && (
        <mesh>
          <coneGeometry args={[0.55, 0.7, 12]} />
          <meshStandardMaterial color="#c5ccd0" transparent opacity={0.28} roughness={0.2} />
        </mesh>
      )}
      {on && <pointLight color="#ffc49a" intensity={9} distance={7} decay={2} />}
    </group>
  )
}

function Neon({ lit, party }: { lit: boolean; party: boolean }) {
  const tex = usePaintedTexture(1024, 220, lit ? 'neon-on' : 'neon-off', (g, w, h) => {
    g.fillStyle = '#241e22'
    g.fillRect(0, 0, w, h)
    g.font = '700 92px Syne, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = lit ? '#ffe1d2' : '#3c3438'
    if (lit) {
      g.shadowColor = '#ffb089'
      g.shadowBlur = 32
    }
    g.fillText('ROYAL GARDEN', w / 2, h / 2 + 4)
  })
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    if (!mat.current) return
    const flicker = party ? 0.75 + Math.abs(Math.sin(clock.elapsedTime * 9)) * 0.45 : 1
    mat.current.emissiveIntensity = lit ? 1.15 * flicker : 0
  })
  return (
    <mesh position={[-1.2, 3.35, -8.42]}>
      <planeGeometry args={[6.4, 1.35]} />
      <meshStandardMaterial ref={mat} map={tex} emissive="#ffc8a8" emissiveMap={tex} roughness={0.4} />
    </mesh>
  )
}

function Confetti({ active }: { active: boolean }) {
  const ref = useRef<THREE.Points>(null)
  const speeds = useMemo(() => Array.from({ length: 140 }, () => 0.25 + Math.random() * 0.45), [])
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(140 * 3)
    const col = new Float32Array(140 * 3)
    const palette = [
      [0.95, 0.86, 0.72],
      [0.72, 0.22, 0.32],
      [0.75, 0.58, 0.32],
      [0.55, 0.66, 0.55],
    ]
    for (let i = 0; i < 140; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16
      pos[i * 3 + 1] = Math.random() * 4.5
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12
      const color = palette[i % palette.length] ?? [1, 1, 1]
      col[i * 3] = color[0] ?? 1
      col[i * 3 + 1] = color[1] ?? 1
      col[i * 3 + 2] = color[2] ?? 1
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return geo
  }, [])
  useFrame((_, dt) => {
    const points = ref.current
    if (!points || !active) return
    const pos = points.geometry.getAttribute('position')
    if (!(pos instanceof THREE.BufferAttribute)) return
    for (let i = 0; i < 140; i++) {
      let y = pos.getY(i) - (speeds[i] ?? 0.3) * dt
      if (y < 0.15) y = 4.4
      pos.setY(i, y)
    }
    pos.needsUpdate = true
  })
  if (!active) return null
  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial size={0.045} vertexColors transparent opacity={0.9} depthWrite={false} />
    </points>
  )
}

function Table({ x, z, dressed }: { x: number; z: number; dressed: boolean }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.06, 18]} />
        <meshStandardMaterial color={dressed ? '#f4f0e6' : '#b08968'} roughness={dressed ? 0.7 : 0.55} />
      </mesh>
      {dressed && (
        <mesh position={[0, 0.62, 0]}>
          <cylinderGeometry args={[0.56, 0.5, 0.18, 18]} />
          <meshStandardMaterial color="#f7f3ea" roughness={0.75} />
        </mesh>
      )}
      <mesh position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 0.7, 8]} />
        <meshStandardMaterial color="#8d9394" metalness={0.55} roughness={0.35} />
      </mesh>
      {dressed &&
        [-0.18, 0.16].map((gx) => (
          <mesh key={gx} position={[gx, 0.8, 0.05]}>
            <cylinderGeometry args={[0.035, 0.04, 0.1, 8]} />
            <meshStandardMaterial color="#e7eef2" roughness={0.12} metalness={0.05} transparent opacity={0.85} />
          </mesh>
        ))}
    </group>
  )
}

function Chair({ position, rotation = 0, tipped = false }: { position: [number, number, number]; rotation?: number; tipped?: boolean }) {
  return (
    <group position={position} rotation={tipped ? [0.9, rotation, 0.2] : [0, rotation, 0]}>
      <mesh position={[0, 0.46, 0]} castShadow>
        <boxGeometry args={[0.4, 0.05, 0.4]} />
        <meshStandardMaterial color="#6e2433" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.72, -0.17]} castShadow>
        <boxGeometry args={[0.4, 0.42, 0.05]} />
        <meshStandardMaterial color="#6e2433" roughness={0.55} />
      </mesh>
      {[-0.15, 0.15].flatMap((x) =>
        [-0.15, 0.15].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.22, z]}>
            <boxGeometry args={[0.04, 0.44, 0.04]} />
            <meshStandardMaterial color="#c6a15b" metalness={0.55} roughness={0.35} />
          </mesh>
        )),
      )}
    </group>
  )
}

const DANCERS: { position: [number, number, number]; variant: 'guest' | 'rust' | 'cream' | 'sage' | 'waiter' | 'suit'; phase: number }[] = [
  { position: [1.2, 0, -0.2], variant: 'guest', phase: 0.2 },
  { position: [2.4, 0, 0.6], variant: 'cream', phase: 1.1 },
  { position: [3.3, 0, -0.5], variant: 'rust', phase: 2 },
  { position: [0.6, 0, 0.8], variant: 'sage', phase: 0.6 },
  { position: [2.8, 0, 1.1], variant: 'suit', phase: 1.7 },
  { position: [1.8, 0, -1.1], variant: 'waiter', phase: 2.4 },
]

export function Restaurant() {
  const carpet = useSnap((s) => s.carpet)
  const chairs = useSnap((s) => s.chairs)
  const tables = useSnap((s) => s.tables)
  const lights = useSnap((s) => s.lights)
  const sign = useSnap((s) => s.sign)
  const party = useSnap((s) => s.party)
  const wash = useRef<PointLight>(null)
  useFrame((_, dt) => {
    const light = wash.current
    if (!light) return
    const target = party ? 18 : lights ? 6 : 0
    light.intensity += (target - light.intensity) * (1 - Math.exp(-1.4 * dt))
  })

  useLayoutEffect(() => {
    const task = (
      id: 'carpet' | 'chairs' | 'tables' | 'lights' | 'sign',
      x: number,
      z: number,
      label: string,
      message: string,
    ) => ({
      id,
      x,
      z,
      radius: 1.7,
      label,
      hidden: () => getSnap()[id],
      use: () => {
        if (getSnap()[id]) return
        audio.blip(id === 'lights' || id === 'sign' ? 'switch' : 'tick')
        markPrep(id, message)
      },
    })
    const world: World = {
      blocks: [
        box(0, -8.7, 26, 0.25, 0, 5),
        box(-12.9, 0.4, 0.25, 18, 0, 5),
        box(12.9, 0.4, 0.25, 18, 0, 5),
        box(-6, 9.7, 14, 0.25, 0, 5),
        box(6.4, 9.7, 12, 0.25, 0, 5),
        ...TABLES.map(([x, z]) => box(x, z, 1.05, 1.05, 0, 1.15)),
        box(-10, -6.2, 3.2, 2.2, 0, 0.4),
      ],
      bounds: { minX: -12.5, maxX: 12.5, minZ: -8.3, maxZ: 9.35 },
      groundY: () => 0,
      overlooks: [],
      camMaxY: 4.75,
      portals: [{ x: 0, z: 8.85, radius: 1.15, to: 'apartments' }],
      interacts: [
        task('carpet', 8.2, 2.1, 'E   Unroll the carpet', 'The floor agrees to be finished.'),
        task('chairs', -1.2, 4.7, 'E   Set out the chairs', 'Somewhere, at last, to sit.'),
        task('tables', -6.2, 3.5, 'E   Dress the tables', 'Cloth, glass, a spoon. Civilization.'),
        task('lights', -12.15, 1.2, 'E   Wake the chandeliers', 'The room warms by several degrees of courage.'),
        task('sign', 4.3, -7.5, 'E   Light the sign', 'All twelve letters, and a little pride.'),
      ],
    }
    runtime.world = world
    return () => {
      if (runtime.world === world) runtime.world = null
    }
  }, [])

  return (
    <group>
      <GlossFloor width={26} depth={18.4} color="#cfc4bc" position={[0, 0, 0.4]} />
      {!carpet && (
        <mesh rotation-x={-Math.PI / 2} position={[8.4, 0.02, 2.2]} receiveShadow>
          <planeGeometry args={[6.2, 5.4]} />
          <meshStandardMaterial color="#b08962" roughness={0.9} />
        </mesh>
      )}
      {carpet && (
        <mesh rotation-x={-Math.PI / 2} position={[8.4, 0.03, 2.2]} receiveShadow>
          <planeGeometry args={[6.4, 5.6]} />
          <meshStandardMaterial color="#6e2433" roughness={0.78} />
        </mesh>
      )}
      <mesh rotation-x={-Math.PI / 2} position={[2.1, 0.025, 0.2]}>
        <circleGeometry args={[2.5, 40]} />
        <meshStandardMaterial color={party ? '#7a3142' : '#5c4e52'} roughness={0.4} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.55, -8.55]}>
        <boxGeometry args={[25.6, 1.1, 0.12]} />
        <meshStandardMaterial color="#5c2e38" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.6, -8.55]}>
        <boxGeometry args={[25.6, 3.1, 0.1]} />
        <meshStandardMaterial color="#8d7674" roughness={0.72} />
      </mesh>
      <mesh position={[-12.75, 2.4, 0.4]}>
        <boxGeometry args={[0.1, 4.8, 18]} />
        <meshStandardMaterial color="#8d7674" roughness={0.72} />
      </mesh>
      <mesh position={[12.75, 2.4, 0.4]}>
        <boxGeometry args={[0.1, 4.8, 18]} />
        <meshStandardMaterial color="#8d7674" roughness={0.72} />
      </mesh>
      <mesh position={[-4, 5.12, -2]}>
        <boxGeometry args={[17, 0.1, 12]} />
        <meshStandardMaterial color="#e6dcd2" roughness={0.7} />
      </mesh>
      <mesh position={[8.5, 5.12, 5]}>
        <boxGeometry args={[8, 0.1, 6]} />
        <meshStandardMaterial color="#e6dcd2" roughness={0.7} />
      </mesh>
      {!carpet &&
        [6.4, 8.4, 10.4].map((x) => (
          <mesh key={x} position={[x, 4.55, 2]}>
            <boxGeometry args={[0.08, 0.7, 4.6]} />
            <meshStandardMaterial color="#3a3330" roughness={0.6} />
          </mesh>
        ))}
      {TABLES.map(([x, z, dressed]) => (
        <Table key={`${x}-${z}`} x={x} z={z} dressed={dressed || tables} />
      ))}
      {TABLES.map(([x, z, dressed]) =>
        dressed || chairs
          ? [-0.75, 0.75].map((dz, index) => (
              <Chair key={`${x}-${z}-${index}`} position={[x, 0, z + dz]} rotation={dz > 0 ? 0 : Math.PI} />
            ))
          : null,
      )}
      {!chairs &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <Chair key={i} position={[-1.15 + (i % 2) * 0.04, 0.38 * i, 4.75]} rotation={i * 0.22} />
        ))}
      {party && <Chair position={[3.4, 0.2, 1.6]} rotation={0.4} tipped />}
      {!carpet && (
        <mesh position={[7.2, 0.28, 1.2]} rotation={[0, 0.4, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 1.5, 16]} />
          <meshStandardMaterial color="#6e2433" roughness={0.7} />
        </mesh>
      )}
      {!carpet && (
        <group position={[9.6, 0, 3.4]} rotation={[0.22, 0.35, 0]}>
          {[-0.16, 0.16].map((x) => (
            <mesh key={x} position={[x, 1.05, 0]} castShadow>
              <boxGeometry args={[0.035, 2.1, 0.035]} />
              <meshStandardMaterial color="#c2a15a" metalness={0.45} roughness={0.4} />
            </mesh>
          ))}
          {[0.35, 0.7, 1.05, 1.4, 1.75].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <boxGeometry args={[0.32, 0.025, 0.025]} />
              <meshStandardMaterial color="#c2a15a" metalness={0.45} roughness={0.4} />
            </mesh>
          ))}
        </group>
      )}
      {!tables && (
        <mesh position={[-6.2, 0.55, 3.5]} castShadow>
          <boxGeometry args={[0.8, 0.9, 0.5]} />
          <meshStandardMaterial color="#f4f0e6" roughness={0.7} />
        </mesh>
      )}
      <Chandelier position={[-6.2, 4.15, -1.2]} on={lights} />
      <Chandelier position={[-6.2, 4.15, 2.2]} on={lights} />
      <Chandelier position={[1.6, 4.15, -0.2]} on={lights} />
      {!lights && (
        <pointLight position={[8.6, 3.8, 2.2]} color="#d7e4ee" intensity={14} distance={8} decay={2} />
      )}
      <pointLight ref={wash} position={[2, 4.4, 0.4]} color="#ffc49a" intensity={0} distance={14} decay={2} />
      <Neon lit={sign} party={party} />
      <mesh position={[4.35, 1.15, -8.35]}>
        <boxGeometry args={[0.35, 0.5, 0.12]} />
        <meshStandardMaterial color={sign ? '#6d8a62' : '#3a4044'} roughness={0.5} />
      </mesh>
      <mesh position={[-12.55, 1.2, 1.2]}>
        <boxGeometry args={[0.1, 0.28, 0.18]} />
        <meshStandardMaterial color={lights ? '#f2e2c4' : '#d7dde0'} emissive={lights ? '#ffd8a8' : '#000'} emissiveIntensity={lights ? 0.6 : 0} />
      </mesh>
      <group position={[-10.2, 0.18, -6.3]}>
        <mesh receiveShadow>
          <boxGeometry args={[3.4, 0.22, 2.1]} />
          <meshStandardMaterial color="#5c3038" roughness={0.6} />
        </mesh>
        <mesh position={[-0.8, 0.45, 0.2]}>
          <boxGeometry args={[0.7, 0.55, 0.4]} />
          <meshStandardMaterial color="#1c2428" roughness={0.5} />
        </mesh>
        <mesh position={[0.5, 0.4, -0.2]}>
          <cylinderGeometry args={[0.28, 0.28, 0.35, 12]} />
          <meshStandardMaterial color="#f4f0e6" roughness={0.5} />
        </mesh>
      </group>
      {party &&
        DANCERS.map((dancer) => (
          <Citizen
            key={dancer.variant + dancer.phase}
            position={dancer.position}
            variant={dancer.variant}
            dance
            phase={dancer.phase}
          />
        ))}
      {!party && <Citizen position={[-9.5, 0.2, -6]} heading={0.8} variant="waiter" />}
      <Confetti active={party} />
      <Doorway position={[0, 0, 9.15]} rotation={Math.PI} label="RUE" sub="The avenue" />
    </group>
  )
}
