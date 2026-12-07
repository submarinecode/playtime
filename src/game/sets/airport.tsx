import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box } from '../collision'
import { runtime } from '../store'
import type { World } from '../types'
import { Doorway, GlassSheet, GlossFloor, SkyDome } from '../stage'
import { Citizen, Walker } from '../people'
import { Sign } from '../texture'
import { usePaintedTexture } from '../texture'

const SEATS: [number, number, number][] = []
for (const z of [-1.1, 0.75, 2.6, 4.45]) {
  for (let i = 0; i < 7; i++) SEATS.push([-3.6 + i * 1.2, z, Math.PI])
}

function chairGeometry() {
  const parts: THREE.BufferGeometry[] = []
  const seat = new THREE.BoxGeometry(0.46, 0.04, 0.44)
  seat.translate(0, 0.46, 0)
  parts.push(seat)
  const back = new THREE.BoxGeometry(0.46, 0.4, 0.032)
  back.translate(0, 0.68, -0.2)
  parts.push(back)
  for (const [x, z] of [
    [-0.16, -0.16],
    [0.16, -0.16],
    [-0.16, 0.16],
    [0.16, 0.16],
  ] as const) {
    const leg = new THREE.CylinderGeometry(0.015, 0.014, 0.46, 6)
    leg.translate(x, 0.23, z)
    parts.push(leg)
  }
  return mergeGeometries(parts)
}

function Chairs() {
  const geometry = useMemo(() => chairGeometry(), [])
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#171b1e', roughness: 0.4, metalness: 0.38 }),
    [],
  )
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    SEATS.forEach(([x, z, ry], index) => {
      dummy.position.set(x, 0, z)
      dummy.rotation.set(0, ry, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [])
  useLayoutEffect(() => () => {
    geometry.dispose()
    material.dispose()
  }, [geometry, material])
  return <instancedMesh ref={ref} args={[geometry, material, SEATS.length]} castShadow frustumCulled={false} />
}

function drawBoard(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#1a2228'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#8ea3ae'
  g.font = '600 42px Syne, sans-serif'
  g.textAlign = 'left'
  g.fillText('DÉPARTS', 36, 64)
  const rows = [
    ['NEW YORK', '14:10'],
    ['LONDON', '14:10'],
    ['ROMA', '14:10'],
    ['TOKYO', '14:10'],
  ]
  rows.forEach((row, index) => {
    const y = 140 + index * 78
    g.fillStyle = index % 2 ? '#222b32' : '#1e272e'
    g.fillRect(24, y - 28, w - 48, 64)
    g.fillStyle = '#f2f6f4'
    g.font = '500 36px "DM Sans", sans-serif'
    g.fillText(row[0] ?? '', 40, y + 8)
    g.textAlign = 'right'
    g.fillStyle = '#d5e4c8'
    g.fillText(row[1] ?? '', w - 40, y + 8)
    g.textAlign = 'left'
  })
}

function drawPoster(city: string) {
  return (g: CanvasRenderingContext2D, w: number, h: number) => {
    g.fillStyle = '#d5e0e4'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#eef3f4'
    g.fillRect(0, 0, w, h * 0.72)
    g.fillStyle = '#9aadb4'
    g.fillRect(w * 0.28, h * 0.18, w * 0.34, h * 0.5)
    g.fillStyle = '#c5d4da'
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 3; x++) {
        g.fillRect(w * 0.32 + x * w * 0.09, h * 0.24 + y * h * 0.07, w * 0.05, h * 0.035)
      }
    }
    g.fillStyle = '#7f9198'
    g.fillRect(w * 0.62, h * 0.34, w * 0.16, h * 0.34)
    g.fillStyle = '#1c2428'
    g.font = '600 42px Syne, sans-serif'
    g.textAlign = 'center'
    g.fillText(city, w / 2, h * 0.88)
  }
}

function Poster({ city, position }: { city: string; position: [number, number, number] }) {
  const tex = usePaintedTexture(320, 440, city, drawPoster(city))
  return (
    <mesh position={position} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[1.15, 1.58]} />
      <meshStandardMaterial map={tex} roughness={0.7} />
    </mesh>
  )
}

function Board() {
  const tex = usePaintedTexture(900, 520, 'departures', drawBoard)
  return (
    <mesh position={[15.72, 2.7, 4.2]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[4.4, 2.5]} />
      <meshStandardMaterial map={tex} emissive="#9fb4bc" emissiveMap={tex} emissiveIntensity={0.18} roughness={0.45} />
    </mesh>
  )
}

function Plane() {
  return (
    <group position={[3.2, 2.15, -24]} rotation={[0, 0.35, 0]}>
      <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.72, 6.4, 6, 12]} />
        <meshStandardMaterial color="#e7eef1" roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[0, -0.15, 0]} castShadow>
        <boxGeometry args={[7.4, 0.12, 1.5]} />
        <meshStandardMaterial color="#d5dee3" metalness={0.4} roughness={0.32} />
      </mesh>
      <mesh position={[-3.15, 0.35, 0]} castShadow>
        <boxGeometry args={[1.5, 0.9, 0.12]} />
        <meshStandardMaterial color="#dfe7eb" metalness={0.3} roughness={0.35} />
      </mesh>
      <mesh position={[-3.35, 0.85, 0]}>
        <boxGeometry args={[0.7, 0.08, 0.7]} />
        <meshStandardMaterial color="#c5d0d4" metalness={0.4} roughness={0.3} />
      </mesh>
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, -0.55, 0.2]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 0.7, 12]} />
          <meshStandardMaterial color="#c9d3d6" metalness={0.55} roughness={0.28} />
        </mesh>
      ))}
      <mesh position={[2.4, 0.15, 0]}>
        <boxGeometry args={[2.2, 0.16, 0.7]} />
        <meshStandardMaterial color="#1e272c" roughness={0.4} metalness={0.2} />
      </mesh>
    </group>
  )
}

const MULLIONS: { position: [number, number, number]; args: [number, number, number] }[] = []
for (let i = 0; i <= 12; i++) {
  MULLIONS.push({ position: [-14.2 + i * 2.36, 3.15, -11.82], args: [0.06, 6.3, 0.08] })
}
for (const y of [1.15, 3.2, 5.15]) {
  MULLIONS.push({ position: [0, y, -11.78], args: [28.4, 0.05, 0.06] })
}

export function Airport() {
  useLayoutEffect(() => {
    const world: World = {
      blocks: [
        box(0, -12, 32, 0.2, 0, 7),
        box(-16, 1, 0.2, 26, 0, 7),
        box(16, -5.2, 0.2, 13.2, 0, 7),
        box(16, 8.6, 0.2, 9.6, 0, 7),
        box(0, 14, 32, 0.2, 0, 7),
        box(-9, -5, 0.7, 0.7, 0, 6.4),
        box(9, -5, 0.7, 0.7, 0, 6.4),
        box(-9, 3, 0.7, 0.7, 0, 6.4),
        box(9, 3, 0.7, 0.7, 0, 6.4),
        box(-12.5, -6, 3.2, 0.8, 0, 1.2),
      ],
      bounds: { minX: -15.6, maxX: 15.7, minZ: -11.6, maxZ: 13.6 },
      groundY: () => 0,
      overlooks: [],
      camMaxY: 6.15,
      portals: [{ x: 15.15, z: 2.2, radius: 1.2, to: 'office' }],
      interacts: [],
    }
    runtime.world = world
    return () => {
      if (runtime.world === world) runtime.world = null
    }
  }, [])

  return (
    <group>
      <SkyDome top="#8ea8b4" horizon="#d5e2e6" ground="#b7c4c6" />
      <GlossFloor width={32} depth={26} color="#c5d0cc" position={[0, 0, 1]} />
      <mesh rotation-x={-Math.PI / 2} position={[2, 0.005, -22]} receiveShadow>
        <planeGeometry args={[40, 24]} />
        <meshStandardMaterial color="#aeb6b4" roughness={0.86} metalness={0.08} />
      </mesh>
      <mesh position={[0, 6.72, 1]}>
        <boxGeometry args={[32, 0.16, 25.2]} />
        <meshStandardMaterial color="#d7e0e3" roughness={0.7} />
      </mesh>
      {[-8, -2, 4, 10].map((z) => (
        <mesh key={z} position={[0, 6.58, z]}>
          <boxGeometry args={[10, 0.06, 0.35]} />
          <meshStandardMaterial color="#f4f7f8" emissive="#f7fbff" emissiveIntensity={0.7} />
        </mesh>
      ))}
      {[-8, -2, 4, 10].map((z) => (
        <rectAreaLight key={z} position={[0, 6.4, z]} rotation={[-Math.PI / 2, 0, 0]} width={8} height={0.4} intensity={8} color="#f3f7fb" />
      ))}
      <mesh position={[-15.95, 3.2, 1]}>
        <boxGeometry args={[0.16, 6.4, 25]} />
        <meshStandardMaterial color="#d7e0e4" roughness={0.62} />
      </mesh>
      <mesh position={[15.95, 3.2, -5.2]}>
        <boxGeometry args={[0.16, 6.4, 13.2]} />
        <meshStandardMaterial color="#d7e0e4" roughness={0.62} />
      </mesh>
      <mesh position={[15.95, 3.2, 8.6]}>
        <boxGeometry args={[0.16, 6.4, 9.6]} />
        <meshStandardMaterial color="#d7e0e4" roughness={0.62} />
      </mesh>
      <mesh position={[0, 3.2, 13.92]}>
        <boxGeometry args={[32, 6.4, 0.16]} />
        <meshStandardMaterial color="#d7e0e4" roughness={0.62} />
      </mesh>
      <GlassSheet width={28.2} height={6.2} position={[0, 3.2, -12.05]} transmission />
      {MULLIONS.map((mullion, index) => (
        <mesh key={index} position={mullion.position} castShadow>
          <boxGeometry args={mullion.args} />
          <meshStandardMaterial color="#8b98a0" metalness={0.84} roughness={0.24} />
        </mesh>
      ))}
      {[-9, 9].map((x) =>
        [-5, 3].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 3.2, z]} castShadow>
            <cylinderGeometry args={[0.32, 0.34, 6.4, 18]} />
            <meshStandardMaterial color="#e1e8ea" roughness={0.45} metalness={0.18} />
          </mesh>
        )),
      )}
      <Chairs />
      {[-1.1, 0.75, 2.6, 4.45].map((z) => (
        <mesh key={z} position={[0, 0.2, z]} castShadow>
          <boxGeometry args={[8.2, 0.04, 0.08]} />
          <meshStandardMaterial color="#9aa6ab" metalness={0.75} roughness={0.28} />
        </mesh>
      ))}
      <Plane />
      <Board />
      {['NEW YORK', 'LONDON', 'ROMA', 'TOKYO'].map((city, index) => (
        <Poster key={city} city={city} position={[-15.78, 2.5, -4.2 + index * 1.7]} />
      ))}
      <mesh position={[-13.4, 0.55, -6]} castShadow>
        <boxGeometry args={[3.4, 1.05, 0.7]} />
        <meshStandardMaterial color="#d5dee2" roughness={0.45} metalness={0.12} />
      </mesh>
      <Sign lines={['RENSEIGNEMENTS']} width={2.2} height={0.32} position={[-13.4, 1.25, -5.6]} />
      <mesh position={[-6, 0.18, 7.2]} castShadow>
        <boxGeometry args={[0.55, 0.32, 0.36]} />
        <meshStandardMaterial color="#b7a48a" roughness={0.7} />
      </mesh>
      <mesh position={[-5.2, 0.14, 7.5]} castShadow>
        <boxGeometry args={[0.42, 0.24, 0.28]} />
        <meshStandardMaterial color="#8d969a" roughness={0.55} metalness={0.2} />
      </mesh>
      <Citizen position={[-12.2, 0, -5.2]} heading={Math.PI / 2} variant="sage" />
      <Citizen position={[-4, 0, 6.2]} heading={0.4} variant="suit" />
      <Citizen position={[6.5, 0, -7.4]} heading={-0.6} variant="worker" />
      <Walker from={[-8, 9.2]} to={[9, 9.2]} speed={0.55} offset={0.2} />
      <Walker from={[6, -8.4]} to={[-6, -8.4]} variant="dark" speed={0.42} offset={1.1} />
      <Doorway position={[15.35, 0, 2.2]} rotation={-Math.PI / 2} label="BUREAUX" sub="Taxis · Tour Giffard" />
    </group>
  )
}
