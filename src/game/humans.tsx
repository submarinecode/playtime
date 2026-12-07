import { useEffect, useMemo, useRef } from 'react'
import { useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js'
import * as THREE from 'three'
import { DRACO } from './props'

const MAN = '/models/man.glb'

export type HumanVariant = 'hulot' | 'suit' | 'dark' | 'sage' | 'worker' | 'waiter' | 'guest' | 'rust' | 'cream'
export type ClipName = 'idle' | 'walk' | 'run' | 'wave'

const scratch = new THREE.Vector3()

const CLIP: Record<ClipName, string> = {
  idle: 'Idle_Neutral',
  walk: 'Walk',
  run: 'Run',
  wave: 'Wave',
}

type Palette = { coat: string; trousers: string; tie: string; shirt: string; hair: string; hat: string | null }

const PALETTE: Record<HumanVariant, Palette> = {
  hulot: { coat: '#c6b59a', trousers: '#3c4450', tie: '#c6b59a', shirt: '#f4f0e6', hair: '#241c16', hat: '#3a342c' },
  suit: { coat: '#5d6872', trousers: '#3e4752', tie: '#1c2838', shirt: '#e7e2d8', hair: '#2a241c', hat: '#2c3338' },
  dark: { coat: '#2c333a', trousers: '#23282e', tie: '#14181c', shirt: '#d9d3c6', hair: '#1a1614', hat: '#1c2126' },
  sage: { coat: '#6d7c72', trousers: '#465148', tie: '#2e3832', shirt: '#e8e3d6', hair: '#3a342c', hat: '#3e4842' },
  worker: { coat: '#4d5c68', trousers: '#3a4650', tie: '#2a3338', shirt: '#ddd6cb', hair: '#2c2824', hat: '#2c3640' },
  waiter: { coat: '#f3f0e8', trousers: '#2b2428', tie: '#6e2433', shirt: '#f7f4ee', hair: '#2a241e', hat: null },
  guest: { coat: '#8d4c55', trousers: '#5e3840', tie: '#2a1c20', shirt: '#f4e7de', hair: '#3a2c28', hat: '#5a3036' },
  rust: { coat: '#8a5340', trousers: '#3e342f', tie: '#4a2c24', shirt: '#f0e6d6', hair: '#2c2018', hat: '#694033' },
  cream: { coat: '#d7cec0', trousers: '#8d8478', tie: '#6a5c50', shirt: '#f6f1e8', hair: '#4a4038', hat: '#b7aa96' },
}

function physical(name: string, color: string, rough: number, sheen: number) {
  const tint = new THREE.Color(color)
  return new THREE.MeshPhysicalMaterial({
    name,
    color: tint,
    roughness: rough,
    metalness: name === 'Eye' ? 0.08 : 0,
    sheen,
    sheenRoughness: 0.42,
    sheenColor: tint,
  })
}

function paint(root: THREE.Object3D, variant: HumanVariant) {
  const look = PALETTE[variant]
  root.traverse((obj) => {
    if (obj.name === 'Pistol') obj.visible = false
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    const sources = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    const next = sources.map((source) => {
      const matName = source.name || ''
      const sourceColor = (source as THREE.MeshStandardMaterial).color
      let color = sourceColor ? '#' + sourceColor.getHexString() : '#888888'
      let rough = 0.55
      let sheen = 0
      if (matName === 'Suit') {
        color = mesh.name === 'Suit_Legs' ? look.trousers : look.coat
        rough = 0.62
        sheen = 0.85
      } else if (matName === 'Tie') {
        color = look.tie
        rough = 0.45
        sheen = 0.4
      } else if (matName === 'White') {
        color = look.shirt
        rough = 0.7
      } else if (matName === 'Skin') {
        color = '#e4c4a4'
        rough = 0.58
        sheen = 0.15
      } else if (matName === 'Hair' || matName === 'Eyebrows') {
        color = look.hair
        rough = 0.7
      } else if (matName === 'Eye') {
        color = '#1a1614'
        rough = 0.25
      } else if (matName === 'Black') {
        color = '#1a1c1e'
        rough = 0.45
      }
      return physical(matName, color, rough, sheen)
    })
    mesh.material = next.length === 1 ? next[0]! : next
  })
}

function addHat(head: THREE.Object3D, color: string) {
  const group = new THREE.Group()
  group.name = 'hat'
  const material = new THREE.MeshPhysicalMaterial({ color, roughness: 0.72, sheen: 0.3, sheenColor: color })
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.012, 28), material)
  brim.position.y = 0.02
  brim.castShadow = true
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.084, 0.08, 20), material)
  crown.position.y = 0.06
  crown.castShadow = true
  group.add(brim, crown)
  head.add(group)
  return group
}

function addUmbrella(hand: THREE.Object3D) {
  const group = new THREE.Group()
  group.name = 'umbrella'
  group.rotation.set(0.35, 0.2, 0.15)
  const shaftMat = new THREE.MeshPhysicalMaterial({ color: '#1c1e20', roughness: 0.35, metalness: 0.15 })
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.82, 10), shaftMat)
  shaft.position.y = -0.42
  shaft.castShadow = true
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.055, 8), shaftMat)
  tip.position.y = -0.85
  tip.rotation.x = Math.PI
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 8, 14, Math.PI * 1.15), new THREE.MeshStandardMaterial({ color: '#3a342c', roughness: 0.5 }))
  handle.position.set(0.02, 0.08, 0)
  handle.rotation.z = -0.5
  group.add(shaft, tip, handle)
  hand.add(group)
  return group
}

function addCoat(chest: THREE.Object3D, color: string) {
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.58,
    sheen: 0.9,
    sheenRoughness: 0.35,
    sheenColor: color,
    side: THREE.DoubleSide,
  })
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.62, 18, 1, true), material)
  coat.name = 'coat'
  coat.position.set(0, -0.22, 0.02)
  coat.castShadow = true
  chest.add(coat)
  return coat
}

function addPipe(head: THREE.Object3D) {
  const group = new THREE.Group()
  group.name = 'pipe'
  group.position.set(0.025, 0.015, 0.055)
  group.rotation.set(0.4, 0.3, -0.6)
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8),
    new THREE.MeshStandardMaterial({ color: '#2a241e', roughness: 0.5 }),
  )
  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#6b3a28', roughness: 0.6 }),
  )
  bowl.position.y = 0.04
  group.add(stem, bowl)
  head.add(group)
  return group
}

export function Human({
  variant,
  clip = 'idle',
  phase = 0,
}: {
  variant: HumanVariant
  clip?: ClipName
  phase?: number
}) {
  const gltf = useGLTF(MAN, DRACO)
  const clone = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene])
  const { actions } = useAnimations(gltf.animations, clone)
  const current = useRef<ClipName | null>(null)
  const dressed = useRef(false)

  useEffect(() => {
    if (dressed.current) return
    dressed.current = true
    paint(clone, variant)
    const look = PALETTE[variant]
    const chest = clone.getObjectByName('Chest')
    if (look.hat) clone.add(addHat(new THREE.Group(), look.hat))
    if (variant === 'hulot') {
      if (chest) addCoat(chest, look.coat)
      clone.add(addUmbrella(new THREE.Group()))
      clone.add(addPipe(new THREE.Group()))
    }
  }, [clone, variant])

  useEffect(() => {
    Object.values(actions).forEach((action) => {
      action?.setLoop(THREE.LoopRepeat, Infinity)
    })
  }, [actions])

  useFrame(() => {
    const root = clone
    const headBone = root.getObjectByName('Head')
    const handBone = root.getObjectByName('WristL')
    const hat = root.getObjectByName('hat')
    const umbrella = root.getObjectByName('umbrella')
    const pipe = root.getObjectByName('pipe')
    const place = (obj: THREE.Object3D | undefined, bone: THREE.Object3D | undefined, lift: number, x: number, z: number) => {
      if (!obj || !bone) return
      bone.getWorldPosition(scratch)
      scratch.y += lift
      root.worldToLocal(scratch)
      obj.position.set(scratch.x + x, scratch.y, scratch.z + z)
      obj.quaternion.identity()
    }
    place(hat, headBone, 0.22, 0, 0)
    place(pipe, headBone, -0.02, 0.02, 0.07)
    place(umbrella, handBone, -0.02, 0, 0.02)

    const body = clone.getObjectByName('Body')
    if (body && current.current) {
      body.position.x = 0.00045
      body.position.z = -0.0456
    }
    if (current.current === clip) return
    const next = actions[CLIP[clip]]
    const prev = current.current ? actions[CLIP[current.current]] : null
    if (!next) return
    next.reset()
    next.time = phase % (next.getClip().duration || 1)
    next.fadeIn(0.18).play()
    prev?.fadeOut(0.18)
    current.current = clip
  })

  return <primitive object={clone} rotation={[0, Math.PI, 0]} />
}

useGLTF.preload(MAN, DRACO)
