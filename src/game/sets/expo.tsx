import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, PointLight } from 'three'
import { box } from '../collision'
import { audio } from '../audio'
import { Citizen, Walker } from '../people'
import { Doorway, GlassSheet, GlossFloor, Metal } from '../stage'
import { getSnap, runtime, setSnap, toast, useSnap } from '../store'
import { Sign } from '../texture'
import type { World } from '../types'

function useFlag(flag: 'door' | 'broom' | 'column') {
  return useSnap((s) => s[flag])
}

function Ring({ position, show }: { position: [number, number, number]; show: boolean }) {
  if (!show) return null
  return (
    <mesh rotation-x={-Math.PI / 2} position={position}>
      <ringGeometry args={[0.72, 0.82, 40]} />
      <meshBasicMaterial color="#c6a15b" transparent opacity={0.85} />
    </mesh>
  )
}

function SilentDoor() {
  const seen = useFlag('door')
  const hinge = useRef<Group>(null)
  const angle = useRef(0.78)
  useFrame((_, dt) => {
    const target = seen ? 0.03 : 0.78
    angle.current += (target - angle.current) * (1 - Math.exp(-3 * dt))
    if (hinge.current) hinge.current.rotation.y = angle.current
  })
  return (
    <group position={[-8, 0, -6.6]}>
      <mesh position={[0, 1.15, -0.45]} castShadow>
        <boxGeometry args={[1.7, 2.3, 0.08]} />
        <meshStandardMaterial color="#e7eeef" roughness={0.4} metalness={0.12} />
      </mesh>
      <mesh position={[-0.62, 1.1, 0]}>
        <boxGeometry args={[0.08, 2.2, 0.1]} />
        <Metal />
      </mesh>
      <mesh position={[0.62, 1.1, 0]}>
        <boxGeometry args={[0.08, 2.2, 0.1]} />
        <Metal />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <boxGeometry args={[1.32, 0.08, 0.1]} />
        <Metal />
      </mesh>
      <group ref={hinge} position={[-0.52, 0, 0.08]}>
        <mesh position={[0.52, 1.08, 0]} castShadow>
          <boxGeometry args={[1.02, 2.08, 0.045]} />
          <meshStandardMaterial color="#d7e0dc" roughness={0.32} metalness={0.08} />
        </mesh>
        <mesh position={[0.72, 1.05, 0.04]}>
          <boxGeometry args={[0.16, 0.1, 0.02]} />
          <meshStandardMaterial color="#c6a15b" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      <Sign lines={['SANS BRUIT']} sub="It closes. That is the product." width={1.7} height={0.55} position={[0, 2.55, 0.2]} />
      <Citizen position={[1.35, 0, 0.35]} heading={-1.4} variant="dark" />
    </group>
  )
}

function Broom() {
  const on = useFlag('broom')
  const lamp = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    if (lamp.current) lamp.current.intensity = on ? 4.5 + Math.sin(clock.elapsedTime * 18) * 0.15 : 0
  })
  return (
    <group position={[0, 0, -6.5]} rotation={[0.06, 0.2, 0.04]}>
      <mesh position={[0, 0.62, 0]} castShadow>
        <boxGeometry args={[0.86, 0.06, 0.86]} />
        <meshStandardMaterial color="#e8eeef" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.05, 0]} rotation={[0, 0, 0.08]} castShadow>
        <cylinderGeometry args={[0.02, 0.022, 1.45, 8]} />
        <meshStandardMaterial color="#8d6844" roughness={0.62} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <mesh key={i} position={[-0.27 + i * 0.09, 0.28, 0.02]} castShadow>
          <boxGeometry args={[0.035, 0.36, 0.1]} />
          <meshStandardMaterial color="#c6b48a" roughness={0.86} />
        </mesh>
      ))}
      {[-0.16, 0.22].map((x) => (
        <group key={x} position={[x, 0.48, 0.12]}>
          <mesh>
            <torusGeometry args={[0.07, 0.012, 8, 16]} />
            <meshStandardMaterial color="#d5dde0" metalness={0.9} roughness={0.18} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshStandardMaterial
              color={on ? '#fff6e4' : '#9aa3a8'}
              emissive={on ? '#fff1d2' : '#000'}
              emissiveIntensity={on ? 2.4 : 0}
              roughness={0.2}
              metalness={0.4}
            />
          </mesh>
        </group>
      ))}
      <pointLight ref={lamp} position={[0.05, 0.5, 0.4]} color="#fff3d6" distance={5.5} decay={2} />
      <Sign lines={['BALAI DE NUIT']} sub="Headlamps, for the dust" width={1.7} height={0.52} position={[0, 1.85, 0]} />
    </group>
  )
}

function ColumnBin() {
  const flutes = []
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    flutes.push([Math.cos(a) * 0.28, Math.sin(a) * 0.28, -a] as const)
  }
  return (
    <group position={[8, 0, -6.4]}>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[0.78, 0.16, 0.78]} />
        <meshStandardMaterial color="#e7e2d6" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.22, 0]}>
        <boxGeometry args={[0.7, 0.1, 0.7]} />
        <meshStandardMaterial color="#efeae0" roughness={0.4} />
      </mesh>
      {flutes.map(([x, z, rot], index) => (
        <mesh key={index} position={[x, 0.7, z]} rotation={[0, rot, 0]} castShadow>
          <boxGeometry args={[0.07, 1.05, 0.05]} />
          <meshStandardMaterial color="#f3efe6" roughness={0.42} />
        </mesh>
      ))}
      <mesh position={[0, 1.18, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.08, 16]} />
        <meshStandardMaterial color="#1c2428" roughness={0.5} />
      </mesh>
      <Sign lines={['ORDRE DORIQUE']} sub="A classical education for rubbish" width={1.8} height={0.55} position={[0, 1.7, 0.45]} />
    </group>
  )
}

function Glasses() {
  return (
    <group position={[-6.5, 0, 4.6]}>
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[0.08, 1.8, 0.08]} />
        <Metal />
      </mesh>
      <group position={[0, 1.35, 0.1]} rotation={[0.4, 0.2, 0.6]}>
        <mesh position={[-0.08, 0, 0]}>
          <torusGeometry args={[0.07, 0.008, 8, 16]} />
          <meshStandardMaterial color="#22282c" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0.08, 0, 0]}>
          <torusGeometry args={[0.07, 0.008, 8, 16]} />
          <meshStandardMaterial color="#22282c" metalness={0.4} roughness={0.3} />
        </mesh>
      </group>
      <Sign lines={['LUNETTES']} width={1.1} height={0.28} position={[0, 1.9, 0]} />
    </group>
  )
}

export function Expo() {
  const door = useFlag('door')
  const broom = useFlag('broom')
  const column = useFlag('column')

  useLayoutEffect(() => {
    const collect = (id: 'door' | 'broom' | 'column', message: string, sound: 'tick' | 'thud' | 'switch' | 'none') => {
      if (getSnap()[id]) return
      setSnap({ [id]: true })
      if (sound !== 'none') audio.blip(sound)
      const count = Number(getSnap().door) + Number(getSnap().broom) + Number(getSnap().column)
      toast(count >= 3 ? 'The salon has been thoroughly examined.' : message)
    }
    const world: World = {
      blocks: [
        box(0, -10, 30, 0.2, 0, 6),
        box(0, 10, 30, 0.2, 0, 6),
        box(-15, -4, 0.2, 12, 0, 6),
        box(-15, 5, 0.2, 10, 0, 6),
        box(15, -4, 0.2, 12, 0, 6),
        box(15, 5, 0.2, 10, 0, 6),
        box(-8, -8.2, 3.2, 0.4, 0, 1.4),
        box(0, -8.2, 3.2, 0.4, 0, 1.4),
        box(8, -8.2, 3.2, 0.4, 0, 1.4),
      ],
      bounds: { minX: -14.7, maxX: 14.7, minZ: -9.6, maxZ: 9.6 },
      groundY: () => 0,
      overlooks: [],
      camMaxY: 5.55,
      portals: [
        { x: -14.35, z: 0.2, radius: 1.15, to: 'office' },
        { x: 14.35, z: 0.2, radius: 1.15, to: 'apartments' },
      ],
      interacts: [
        {
          id: 'door',
          x: -8,
          z: -5.3,
          radius: 1.7,
          label: 'E   Try the silent door',
          hidden: () => getSnap().door,
          use: () => collect('door', 'It shuts. The silence is the whole product.', 'none'),
        },
        {
          id: 'broom',
          x: 0,
          z: -5.2,
          radius: 1.6,
          label: 'E   Switch on the broom',
          hidden: () => getSnap().broom,
          use: () => collect('broom', 'For dust that gathers after dark.', 'switch'),
        },
        {
          id: 'column',
          x: 8,
          z: -5.1,
          radius: 1.6,
          label: 'E   Admire the column',
          hidden: () => getSnap().column,
          use: () => collect('column', 'Rubbish, given a classical education.', 'thud'),
        },
      ],
    }
    runtime.world = world
    return () => {
      if (runtime.world === world) runtime.world = null
    }
  }, [])

  return (
    <group>
      <GlossFloor width={30} depth={20} color="#d5dbd8" position={[0, 0, 0]} />
      <mesh position={[0, 6.15, 0]}>
        <boxGeometry args={[30, 0.12, 20]} />
        <meshStandardMaterial color="#e7ecec" roughness={0.6} />
      </mesh>
      {[-8, 0, 8].map((x) => (
        <mesh key={x} position={[x, 5.95, -2]}>
          <boxGeometry args={[3.5, 0.06, 0.4]} />
          <meshStandardMaterial color="#f7fbfb" emissive="#f4f8ff" emissiveIntensity={0.65} />
        </mesh>
      ))}
      {[-8, 0, 8].map((x) => (
        <rectAreaLight key={`l-${x}`} position={[x, 5.7, -2]} rotation={[-Math.PI / 2, 0, 0]} width={3.2} height={0.5} intensity={10} color="#f7fbff" />
      ))}
      <mesh position={[0, 4.35, 0]}>
        <boxGeometry args={[12, 0.08, 0.7]} />
        <meshStandardMaterial color="#2c3a40" roughness={0.5} />
      </mesh>
      <Sign lines={['SALON']} sub="Équipement nouveau" width={3.2} height={0.7} position={[0, 4.35, 0.38]} bg="#2c3a40" fg="#e7eef0" />
      <SilentDoor />
      <Broom />
      <ColumnBin />
      <Ring position={[-8, 0.03, -5.6]} show={!door} />
      <Ring position={[0, 0.03, -5.5]} show={!broom} />
      <Ring position={[8, 0.03, -5.4]} show={!column} />
      <Glasses />
      <group position={[6.2, 0, 4.4]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.7, 0.08, 0.7]} />
          <meshStandardMaterial color="#c5ced2" metalness={0.65} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.72, -0.28]} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[0.7, 0.55, 0.06]} />
          <meshStandardMaterial color="#d5dee2" metalness={0.55} roughness={0.28} />
        </mesh>
        <Sign lines={['FAUTEUIL']} width={1.1} height={0.26} position={[0, 1.35, 0]} />
      </group>
      <GlassSheet width={6} height={2.4} position={[0, 3.2, -9.85]} />
      <Citizen position={[-3.2, 0, 1.2]} heading={-0.4} variant="sage" />
      <Citizen position={[4.4, 0, 1.6]} heading={2.4} variant="suit" />
      <Walker from={[-6, 2.4]} to={[7, 2.4]} speed={0.48} offset={0.4} />
      <Doorway position={[-14.55, 0, 0.2]} rotation={Math.PI / 2} label="BUREAUX" sub="Return" />
      <Doorway position={[14.55, 0, 0.2]} rotation={-Math.PI / 2} label="RUE" sub="Evening" />
    </group>
  )
}
