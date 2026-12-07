import { box, hits, PLAYER_H, PLAYER_R, type AABB } from './collision'
import type { Overlook, Xform } from './types'

export const OX = -12
export const OZ = -16
export const CW = 4
export const CD = 4.2
export const COLS = 6
export const ROWS = 5
export const WALL_H = 2.28
export const WALL_T = 0.09
export const GALLERY_Y = 4.6
export const GALLERY_Z0 = 9.2
export const GALLERY_Z1 = 17.8
export const SOUTH_Z = 18.35
export const CEILING_Y = 12.45
export const DOOR_GAP = 1.32

export const STAIR = { x0: -11.05, x1: -7.15, z0: 5.5, z1: 14 }

const WALK = new Set([
  '0,4', '1,4', '2,4', '3,4', '4,4', '5,4',
  '5,3', '5,2', '5,1', '5,0',
  '2,3', '2,2', '3,2', '4,2', '4,1', '4,0',
  '3,1', '3,0', '2,0',
  '0,3', '0,2', '1,2', '1,3',
  '4,3', '3,3',
])

const BLOCKED = new Set(['4,0|5,0', '5,0|4,0'])

export function cellCenter(c: number, r: number) {
  return { x: OX + (c + 0.5) * CW, z: OZ + (r + 0.5) * CD }
}

function key(c: number, r: number) {
  return `${c},${r}`
}

function isWalk(c: number, r: number) {
  return WALK.has(key(c, r))
}

function linked(c: number, r: number, nc: number, nr: number) {
  if (!isWalk(c, r) || !isWalk(nc, nr)) return false
  return !BLOCKED.has(`${key(c, r)}|${key(nc, nr)}`)
}

export function officeGroundY(x: number, z: number) {
  if (x >= STAIR.x0 && x <= STAIR.x1 && z >= STAIR.z0 && z <= STAIR.z1) {
    const t = (z - STAIR.z0) / (STAIR.z1 - STAIR.z0)
    return Math.min(1, Math.max(0, t)) * GALLERY_Y
  }
  if (z >= GALLERY_Z0 && z <= GALLERY_Z1 && x >= OX + 0.35 && x <= OX + COLS * CW - 0.35) {
    return GALLERY_Y
  }
  return 0
}

function pushFrame(
  frames: Xform[],
  axis: 'x' | 'z',
  x: number,
  z: number,
  length: number,
) {
  const h = WALL_H
  const t = WALL_T + 0.025
  if (axis === 'z') {
    frames.push({ x, y: 0.045, z, sx: t, sy: 0.09, sz: length })
    frames.push({ x, y: h - 0.03, z, sx: t, sy: 0.06, sz: length })
    frames.push({ x, y: h / 2, z: z - length / 2, sx: t, sy: h, sz: 0.055 })
    frames.push({ x, y: h / 2, z: z + length / 2, sx: t, sy: h, sz: 0.055 })
  } else {
    frames.push({ x, y: 0.045, z, sx: length, sy: 0.09, sz: t })
    frames.push({ x, y: h - 0.03, z, sx: length, sy: 0.06, sz: t })
    frames.push({ x: x - length / 2, y: h / 2, z, sx: 0.055, sy: h, sz: t })
    frames.push({ x: x + length / 2, y: h / 2, z, sx: 0.055, sy: h, sz: t })
  }
}

function addSegment(
  blocks: AABB[],
  glass: Xform[],
  frames: Xform[],
  hero: Xform[],
  axis: 'x' | 'z',
  x: number,
  z: number,
  length: number,
  isHero: boolean,
) {
  if (length < 0.12) return
  const maxY = WALL_H
  if (axis === 'z') blocks.push(box(x, z, WALL_T, length, 0, maxY))
  else blocks.push(box(x, z, length, WALL_T, 0, maxY))
  pushFrame(frames, axis, x, z, length)
  const pane: Xform =
    axis === 'z'
      ? { x, y: WALL_H / 2, z, ry: Math.PI / 2, sx: length * 0.94, sy: WALL_H * 0.9, sz: 1 }
      : { x, y: WALL_H / 2, z, sx: length * 0.94, sy: WALL_H * 0.9, sz: 1 }
  if (isHero) hero.push(pane)
  else glass.push(pane)
}

function addEdge(
  blocks: AABB[],
  glass: Xform[],
  frames: Xform[],
  hero: Xform[],
  axis: 'x' | 'z',
  x: number,
  z: number,
  length: number,
  door: boolean,
  isHero: boolean,
) {
  if (!door) {
    addSegment(blocks, glass, frames, hero, axis, x, z, length, isHero)
    return
  }
  const side = (length - DOOR_GAP) / 2
  if (side < 0.08) return
  const shift = DOOR_GAP / 2 + side / 2
  if (axis === 'z') {
    addSegment(blocks, glass, frames, hero, axis, x, z - shift, side, false)
    addSegment(blocks, glass, frames, hero, axis, x, z + shift, side, false)
  } else {
    addSegment(blocks, glass, frames, hero, axis, x - shift, z, side, false)
    addSegment(blocks, glass, frames, hero, axis, x + shift, z, side, false)
  }
}

export type DeskSpot = { x: number; z: number; giffard?: boolean }
export type PersonSpot = {
  x: number
  z: number
  heading: number
  variant: 'suit' | 'dark' | 'sage' | 'worker'
  seated: boolean
}

export type OfficeBuild = {
  blocks: AABB[]
  glass: Xform[]
  frames: Xform[]
  hero: Xform[]
  desks: DeskSpot[]
  people: PersonSpot[]
  lines: Xform[]
  giffard: { x: number; z: number }
  groundY: (x: number, z: number) => number
  overlooks: Overlook[]
}

function corridor(c: number, r: number) {
  return r === 4 || (c === 5 && r !== 0)
}

export function buildOffice(): OfficeBuild {
  const blocks: AABB[] = []
  const glass: Xform[] = []
  const frames: Xform[] = []
  const hero: Xform[] = []

  for (let cEdge = 0; cEdge <= COLS; cEdge++) {
    for (let r = 0; r < ROWS; r++) {
      const door = cEdge > 0 && cEdge < COLS && linked(cEdge - 1, r, cEdge, r)
      const x = OX + cEdge * CW
      const z = OZ + (r + 0.5) * CD
      const isHero = cEdge === 5 && r === 0 && !door
      addEdge(blocks, glass, frames, hero, 'z', x, z, CD, door, isHero)
    }
  }

  for (let rEdge = 0; rEdge <= ROWS; rEdge++) {
    for (let c = 0; c < COLS; c++) {
      const internal = rEdge > 0 && rEdge < ROWS && linked(c, rEdge - 1, c, rEdge)
      const entrance = rEdge === ROWS && c === 2
      const door = internal || entrance
      const z = OZ + rEdge * CD
      const x = OX + (c + 0.5) * CW
      addEdge(blocks, glass, frames, hero, 'x', x, z, CW, door, false)
    }
  }

  // Lobby shell around the gallery, south of the maze.
  const eastGap = { z0: 12.45, z1: 14.05 }
  blocks.push(box(-12, (5 + SOUTH_Z) / 2, WALL_T, SOUTH_Z - 5, 0, CEILING_Y))
  const eastLenA = eastGap.z0 - 5
  blocks.push(box(12, 5 + eastLenA / 2, WALL_T, eastLenA, 0, CEILING_Y))
  const eastLenB = SOUTH_Z - eastGap.z1
  blocks.push(box(12, eastGap.z1 + eastLenB / 2, WALL_T, eastLenB, 0, CEILING_Y))
  const southGap = 1.7
  const southSide = (24 - southGap) / 2
  blocks.push(box(OX + southSide / 2, SOUTH_Z, southSide, WALL_T, 0, CEILING_Y))
  blocks.push(box(12 - southSide / 2, SOUTH_Z, southSide, WALL_T, 0, CEILING_Y))

  // Gallery fascia stops people on the ground from stepping up into the slab.
  const fasciaZ = GALLERY_Z0 + 0.08
  const innerEast = OX + COLS * CW
  const leftW = STAIR.x0 - OX
  blocks.push(box(OX + leftW / 2, fasciaZ, leftW, 0.34, 0, GALLERY_Y - 0.14))
  const rightW = innerEast - STAIR.x1
  blocks.push(box(STAIR.x1 + rightW / 2, fasciaZ, rightW, 0.34, 0, GALLERY_Y - 0.14))

  // Railing along the gallery edge. High enough that only the upper floor collides.
  blocks.push(box(0, GALLERY_Z0 + 0.28, 24 - 0.8, 0.12, GALLERY_Y + 0.02, GALLERY_Y + 1.05))

  // Stair side rails.
  blocks.push(box(STAIR.x0 - 0.08, (STAIR.z0 + 13.05) / 2, 0.1, 13.05 - STAIR.z0, 0, 6))
  blocks.push(box(STAIR.x1 + 0.08, (STAIR.z0 + 13.05) / 2, 0.1, 13.05 - STAIR.z0, 0, 6))

  const desks: DeskSpot[] = []
  const people: PersonSpot[] = []
  const giffardCell = cellCenter(5, 0)

  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      if (corridor(c, r)) continue
      const center = cellCenter(c, r)
      const deskZ = OZ + r * CD + 0.95
      const giffard = c === 5 && r === 0
      desks.push({ x: center.x - (giffard ? 0.15 : 0.35), z: deskZ, giffard })
      const occupy = giffard || (c * 5 + r * 3) % 2 === 0
      if (!occupy) continue
      people.push({
        x: giffard ? center.x + 0.15 : center.x - 0.15,
        z: giffard ? center.z + 0.15 : deskZ + 0.72,
        heading: 0,
        variant: giffard ? 'dark' : (c + r) % 5 === 0 ? 'sage' : (c + r) % 4 === 0 ? 'worker' : 'suit',
        seated: !giffard,
      })
    }
  }

  const lines: Xform[] = []
  for (let c = 0; c <= COLS; c++) {
    lines.push({
      x: OX + c * CW,
      y: 0.012,
      z: OZ + (ROWS * CD) / 2,
      sx: 0.035,
      sy: 0.008,
      sz: ROWS * CD,
    })
  }
  for (let r = 0; r <= ROWS; r++) {
    lines.push({
      x: OX + (COLS * CW) / 2,
      y: 0.012,
      z: OZ + r * CD,
      sx: COLS * CW,
      sy: 0.008,
      sz: 0.035,
    })
  }

  return {
    blocks,
    glass,
    frames,
    hero,
    desks,
    people,
    lines,
    giffard: { x: giffardCell.x, z: giffardCell.z + 0.2 },
    groundY: officeGroundY,
    overlooks: [
      {
        minX: -11.6,
        maxX: 11.6,
        minZ: 9.5,
        maxZ: 13.6,
        pitchBias: 0.34,
        distBias: 1.8,
        lookAhead: 8.5,
        lookDrop: 3.5,
      },
    ],
  }
}

export function auditOffice(data = buildOffice()) {
  const errors: string[] = []
  const start = key(2, 4)
  const goal = key(5, 0)
  const seen = new Set<string>([start])
  const q = [start]
  while (q.length) {
    const cur = q.shift()!
    const [cs, rs] = cur.split(',').map(Number)
    const c = cs ?? 0
    const r = rs ?? 0
    const nbs = [
      [c + 1, r],
      [c - 1, r],
      [c, r + 1],
      [c, r - 1],
    ]
    for (const nb of nbs) {
      const nc = nb[0] ?? 0
      const nr = nb[1] ?? 0
      if (!linked(c, r, nc, nr)) continue
      const k = key(nc, nr)
      if (seen.has(k)) continue
      seen.add(k)
      q.push(k)
    }
  }
  if (!seen.has(goal)) errors.push('no path from the entrance to Giffard')
  if (linked(4, 0, 5, 0)) errors.push('the glass in front of Giffard should not be a door')

  for (const k of WALK) {
    const [cs, rs] = k.split(',').map(Number)
    const c = cs ?? 0
    const r = rs ?? 0
    const p = cellCenter(c, r)
    if (data.blocks.some((b) => hits(p.x, p.z, 0, PLAYER_R, PLAYER_H, b))) {
      errors.push(`cell ${k} center is blocked`)
    }
  }

  const entrance = { x: cellCenter(2, 4).x, z: OZ + ROWS * CD }
  if (data.blocks.some((b) => hits(entrance.x, entrance.z, 0, 0.2, PLAYER_H, b))) {
    errors.push('entrance door is blocked')
  }

  const spawn = { x: 1.5, z: 12.4, y: GALLERY_Y }
  if (data.blocks.some((b) => hits(spawn.x, spawn.z, spawn.y, PLAYER_R, PLAYER_H, b))) {
    errors.push('gallery spawn is blocked')
  }

  const foot = { x: (STAIR.x0 + STAIR.x1) / 2, z: STAIR.z0 + 0.15 }
  if (officeGroundY(foot.x, foot.z) > 0.2) errors.push('stair should start at the ground')
  const top = { x: foot.x, z: STAIR.z1 - 0.05 }
  if (officeGroundY(top.x, top.z) < GALLERY_Y - 0.15) errors.push('stair should reach the gallery')

  return { ok: errors.length === 0, errors }
}

export const OFFICE = buildOffice()

const audit = auditOffice(OFFICE)
if (!audit.ok) {
  throw new Error(`Office maze failed validation: ${audit.errors.join('; ')}`)
}
