import { useLayoutEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export const DRACO = '/draco/'

export type Placement = {
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
}

function meshParts(scene: THREE.Object3D) {
  const parts: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = []
  scene.updateMatrixWorld(true)
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    const groups = mesh.geometry.groups.length
      ? mesh.geometry.groups
      : materials.map((_, index) => ({
          start: 0,
          count: mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position')?.count ?? 0,
          materialIndex: index,
        }))
    if (materials.length === 1 && groups.length <= 1) {
      const geometry = mesh.geometry.clone()
      geometry.applyMatrix4(mesh.matrixWorld)
      const material = materials[0]
      if (material) parts.push({ geometry, material })
      return
    }
    groups.forEach((group) => {
      const geometry = mesh.geometry.clone()
      geometry.applyMatrix4(mesh.matrixWorld)
      geometry.clearGroups()
      geometry.setDrawRange(group.start, group.count)
      const material = materials[group.materialIndex ?? 0]
      if (material) parts.push({ geometry, material })
    })
  })
  return parts
}

export function Prop({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  url: string
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
}) {
  const { scene } = useGLTF(url, DRACO)
  const clone = useMemo(() => scene.clone(true), [scene])
  useLayoutEffect(() => {
    clone.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
    })
  }, [clone])
  return <primitive object={clone} position={position} rotation={rotation} scale={scale} />
}

export function InstancedProp({ url, placements }: { url: string; placements: Placement[] }) {
  const { scene } = useGLTF(url, DRACO)
  const parts = useMemo(() => meshParts(scene), [scene])
  const refs = useRef<(THREE.InstancedMesh | null)[]>([])
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    parts.forEach((_, part) => {
      const mesh = refs.current[part]
      if (!mesh) return
      placements.forEach((item, index) => {
        dummy.position.set(item.position[0], item.position[1], item.position[2])
        const rotation = item.rotation ?? [0, 0, 0]
        dummy.rotation.set(rotation[0], rotation[1], rotation[2])
        const scale = item.scale ?? 1
        dummy.scale.setScalar(scale)
        dummy.updateMatrix()
        mesh.setMatrixAt(index, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    })
  }, [parts, placements])
  if (placements.length === 0) return null
  return (
    <group>
      {parts.map((part, index) => (
        <instancedMesh
          key={index}
          ref={(node) => {
            refs.current[index] = node
          }}
          args={[part.geometry, part.material, placements.length]}
          castShadow
          receiveShadow
          frustumCulled={false}
        />
      ))}
    </group>
  )
}

useGLTF.preload('/models/chair.glb', DRACO)
useGLTF.preload('/models/desk.glb', DRACO)
useGLTF.preload('/models/table.glb', DRACO)
useGLTF.preload('/models/dining-chair.glb', DRACO)
useGLTF.preload('/models/lamp.glb', DRACO)
