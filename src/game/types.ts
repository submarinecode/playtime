import type { AABB, Bounds } from './collision'

export type LocationId = 'airport' | 'office' | 'expo' | 'apartments' | 'restaurant'

export type Xform = {
  x: number
  y: number
  z: number
  rx?: number
  ry?: number
  rz?: number
  sx: number
  sy: number
  sz: number
}

export type Interactable = {
  id: string
  x: number
  z: number
  radius: number
  label: string
  hidden?: () => boolean
  use: () => void
}

export type Portal = {
  x: number
  z: number
  radius: number
  to: LocationId
}

export type Overlook = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  pitchBias: number
  distBias: number
  lookAhead: number
  lookDrop: number
}

export type World = {
  blocks: AABB[]
  bounds: Bounds
  groundY: (x: number, z: number) => number
  interacts: Interactable[]
  portals: Portal[]
  overlooks: Overlook[]
  camMaxY: number
}

export type Snapshot = {
  started: boolean
  paused: boolean
  location: LocationId
  music: boolean
  giffard: boolean
  door: boolean
  broom: boolean
  column: boolean
  friend: boolean
  carpet: boolean
  chairs: boolean
  tables: boolean
  lights: boolean
  sign: boolean
  party: boolean
  prompt: string | null
  toast: string | null
  veil: boolean
}
