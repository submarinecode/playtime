import { useLayoutEffect } from 'react'
import {
  CD,
  CEILING_Y,
  GALLERY_Y,
  GALLERY_Z0,
  GALLERY_Z1,
  OFFICE,
  OZ,
  STAIR,
  cellCenter,
} from '../maze'
import { audio } from '../audio'
import { getSnap, runtime, setSnap, toast } from '../store'
import type { World, Xform } from '../types'
import { Doorway, GlossFloor } from '../stage'
import { StaticMesh } from '../instances'
import { Citizen } from '../people'
import { Sign } from '../texture'

const ordinary = OFFICE.desks.filter((desk) => !desk.giffard)
const tops: Xform[] = ordinary.map((desk) => ({ x: desk.x, y: 0.74, z: desk.z, sx: 1.18, sy: 0.045, sz: 0.62 }))
const legs: Xform[] = ordinary.flatMap((desk) =>
  [-0.5, 0.5].flatMap((dx) =>
    [-0.24, 0.24].map((dz) => ({
      x: desk.x + dx,
      y: 0.36,
      z: desk.z + dz,
      sx: 0.04,
      sy: 0.72,
      sz: 0.04,
    })),
  ),
)
const papers: Xform[] = ordinary.map((desk) => ({
  x: desk.x + 0.12,
  y: 0.775,
  z: desk.z + 0.05,
  sx: 0.32,
  sy: 0.008,
  sz: 0.24,
}))

const stairSteps: Xform[] = []
const stepCount = 20
for (let i = 0; i < stepCount; i++) {
  const t0 = i / stepCount
  const t1 = (i + 1) / stepCount
  const z = STAIR.z0 + ((t0 + t1) / 2) * (STAIR.z1 - STAIR.z0)
  const top = t1 * GALLERY_Y
  const rise = Math.max(0.08, (t1 - t0) * GALLERY_Y)
  stairSteps.push({
    x: (STAIR.x0 + STAIR.x1) / 2,
    y: top - rise / 2,
    z,
    sx: STAIR.x1 - STAIR.x0 - 0.18,
    sy: rise,
    sz: ((STAIR.z1 - STAIR.z0) / stepCount) * 0.98,
  })
}

const plates: { name: string; c: number }[] = [
  { name: 'MOREAU', c: 0 },
  { name: 'BLANC', c: 1 },
  { name: 'FONTAINE', c: 4 },
]

const giffard = OFFICE.desks.find((desk) => desk.giffard)

function slab(x0: number, x1: number, z0: number, z1: number) {
  return {
    position: [(x0 + x1) / 2, GALLERY_Y - 0.11, (z0 + z1) / 2] as [number, number, number],
    args: [x1 - x0, 0.22, z1 - z0] as [number, number, number],
  }
}

const slabs = [
  slab(-7.02, 12, GALLERY_Z0, GALLERY_Z1),
  slab(-12, -11.12, GALLERY_Z0, GALLERY_Z1),
  slab(-11.12, -7.02, 13.55, GALLERY_Z1),
]

export function Office() {
  useLayoutEffect(() => {
    const world: World = {
      blocks: OFFICE.blocks,
      bounds: { minX: -12.35, maxX: 12.35, minZ: -16.35, maxZ: 18.7 },
      groundY: OFFICE.groundY,
      overlooks: OFFICE.overlooks,
      camMaxY: 11.45,
      portals: [
        { x: 0, z: 17.2, radius: 1.15, to: 'airport' },
        { x: 11.25, z: 13.25, radius: 1.15, to: 'expo' },
      ],
      interacts: [
        {
          id: 'giffard',
          x: OFFICE.giffard.x,
          z: OFFICE.giffard.z,
          radius: 1.55,
          label: 'E   Announce yourself',
          hidden: () => getSnap().giffard,
          use: () => {
            if (getSnap().giffard) return
            setSnap({ giffard: true })
            audio.blip('tick')
            toast('Mr. Giffard nods through two panes of glass. The interview is noted.')
          },
        },
        {
          id: 'reception',
          x: -3.4,
          z: 6.8,
          radius: 1.35,
          label: 'E   Ask at the desk',
          use: () => {
            audio.blip('tick')
            toast('Along the glass to the right, they say, and then keep going.')
          },
        },
      ],
    }
    runtime.world = world
    return () => {
      if (runtime.world === world) runtime.world = null
    }
  }, [])

  const nameZ = OZ + 4 * 4.2 + 0.16

  return (
    <group>
      <color attach="background" args={['#c9d3d4']} />
      <GlossFloor width={24} depth={34.4} color="#b7c4bc" position={[0, 0, 1.1]} />
      <mesh position={[0, CEILING_Y, 1.1]}>
        <boxGeometry args={[24.2, 0.18, 34.6]} />
        <meshStandardMaterial color="#d5dee2" roughness={0.72} />
      </mesh>
      {slabs.map((piece, index) => (
        <mesh key={index} position={piece.position} receiveShadow>
          <boxGeometry args={piece.args} />
          <meshStandardMaterial color="#c9d4d0" roughness={0.42} metalness={0.22} />
        </mesh>
      ))}
      <mesh position={[-11.55, GALLERY_Y * 0.5, GALLERY_Z0]}>
        <boxGeometry args={[0.9, GALLERY_Y, 0.16]} />
        <meshStandardMaterial color="#d4dee1" roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh position={[2.42, GALLERY_Y * 0.5, GALLERY_Z0]}>
        <boxGeometry args={[19.15, GALLERY_Y, 0.16]} />
        <meshStandardMaterial color="#d4dee1" roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh position={[0.2, GALLERY_Y + 0.96, GALLERY_Z0 + 0.24]} castShadow>
        <boxGeometry args={[23.2, 0.035, 0.035]} />
        <meshStandardMaterial color="#8b98a0" metalness={0.84} roughness={0.24} />
      </mesh>
      {[-10.5, -6.2, -2, 2.4, 6.8, 10.6].map((x) => (
        <mesh key={x} position={[x, GALLERY_Y + 0.5, GALLERY_Z0 + 0.24]} castShadow>
          <boxGeometry args={[0.04, 1, 0.04]} />
          <meshStandardMaterial color="#8b98a0" metalness={0.84} roughness={0.24} />
        </mesh>
      ))}
      <Sign
        lines={['GIFFARD']}
        width={2.2}
        height={0.36}
        position={[4.2, 2.35, GALLERY_Z0 - 0.12]}
        rotation={[0, Math.PI, 0]}
      />
      <StaticMesh items={stairSteps} castShadow receiveShadow>
        <boxGeometry />
        <meshStandardMaterial color="#dfe6e8" roughness={0.4} metalness={0.16} />
      </StaticMesh>
      <StaticMesh items={OFFICE.lines} receiveShadow>
        <boxGeometry />
        <meshStandardMaterial color="#8ea49c" roughness={0.7} />
      </StaticMesh>
      <StaticMesh items={OFFICE.frames} castShadow>
        <boxGeometry />
        <meshStandardMaterial color="#7e8c93" metalness={0.78} roughness={0.28} />
      </StaticMesh>
      <StaticMesh items={OFFICE.glass}>
        <planeGeometry />
        <meshPhysicalMaterial
          color="#c5dbe6"
          roughness={0.06}
          metalness={0}
          transparent
          opacity={0.22}
          envMapIntensity={2.2}
          depthWrite={false}
          side={2}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </StaticMesh>
      {OFFICE.hero.map((pane, index) => (
        <mesh key={index} position={[pane.x, pane.y, pane.z]} rotation={[0, pane.ry ?? 0, 0]}>
          <planeGeometry args={[pane.sx, pane.sy]} />
          <meshPhysicalMaterial
            color="#e7f3f6"
            transmission={1}
            thickness={0.35}
            roughness={0.04}
            ior={1.45}
            transparent
            envMapIntensity={1.4}
            side={2}
          />
        </mesh>
      ))}
      <StaticMesh items={tops} castShadow receiveShadow>
        <boxGeometry />
        <meshStandardMaterial color="#ddd6c8" roughness={0.55} />
      </StaticMesh>
      <StaticMesh items={legs} castShadow>
        <boxGeometry />
        <meshStandardMaterial color="#8d979c" metalness={0.7} roughness={0.32} />
      </StaticMesh>
      <StaticMesh items={papers}>
        <boxGeometry />
        <meshStandardMaterial color="#f4f1ea" roughness={0.8} />
      </StaticMesh>
      {giffard && (
        <group position={[giffard.x, 0, giffard.z]}>
          <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.55, 0.06, 0.78]} />
            <meshStandardMaterial color="#3a3532" roughness={0.42} metalness={0.08} />
          </mesh>
          {[-0.66, 0.66].flatMap((x) =>
            [-0.3, 0.3].map((z) => (
              <mesh key={`${x}-${z}`} position={[x, 0.36, z]}>
                <boxGeometry args={[0.05, 0.72, 0.05]} />
                <meshStandardMaterial color="#2c3034" metalness={0.4} roughness={0.4} />
              </mesh>
            )),
          )}
        </group>
      )}
      <mesh rotation-x={-Math.PI / 2} position={[OFFICE.giffard.x, 0.02, OFFICE.giffard.z]}>
        <planeGeometry args={[3.5, 3.7]} />
        <meshStandardMaterial color="#efe3d0" roughness={0.78} />
      </mesh>
      <pointLight position={[OFFICE.giffard.x, 2.05, OFFICE.giffard.z]} color="#ffe1c4" intensity={6} distance={7} decay={2} />
      {OFFICE.people.map((person, index) => (
        <Citizen
          key={`${person.x}-${person.z}-${index}`}
          position={[person.x, 0, person.z]}
          heading={person.heading}
          variant={person.variant}
          seated={person.seated}
          scale={person.variant === 'dark' ? 1.06 : 1}
        />
      ))}
      <Citizen position={[-3.4, 0, 6.75]} heading={0.2} variant="suit" />
      <mesh position={[-3.4, 0.55, 7.35]} castShadow>
        <boxGeometry args={[1.8, 1.05, 0.62]} />
        <meshStandardMaterial color="#d5dee2" roughness={0.4} metalness={0.15} />
      </mesh>
      <Sign
        lines={['RÉPERTOIRE', 'GIFFARD  510']}
        sub="East glass, then north"
        width={1.7}
        height={0.7}
        position={[2.6, 1.45, 7.1]}
        rotation={[0, Math.PI, 0]}
      />
      <Sign lines={['GIFFARD']} width={0.9} height={0.22} position={[cellCenter(5, 0).x, 2.02, OZ + CD + 0.16]} />
      {plates.map((plate) => (
        <Sign
          key={plate.name}
          lines={[plate.name]}
          width={0.85}
          height={0.2}
          position={[cellCenter(plate.c, 3).x, 1.95, nameZ]}
        />
      ))}
      {[-8, -2, 4, 10].map((x) => (
        <mesh key={x} position={[x, 8.5, -4]}>
          <boxGeometry args={[2.4, 0.08, 0.45]} />
          <meshStandardMaterial color="#f5f8fb" emissive="#eef3ff" emissiveIntensity={0.85} />
        </mesh>
      ))}
      {[-8, 0, 8].map((x) => (
        <rectAreaLight key={x} position={[x, 8.3, -5]} rotation={[-Math.PI / 2, 0, 0]} width={3} height={0.8} intensity={14} color="#f4f7ff" />
      ))}
      <Doorway position={[0, GALLERY_Y, 17.35]} rotation={Math.PI} label="AÉROPORT" sub="Return" />
      <Doorway position={[11.45, GALLERY_Y, 13.25]} rotation={-Math.PI / 2} label="SALON" sub="Inventions" />
    </group>
  )
}
