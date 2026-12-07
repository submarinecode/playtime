export type AABB = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  minY?: number
  maxY?: number
}

export type Bounds = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export const PLAYER_R = 0.3
export const PLAYER_H = 1.75

export function hits(x: number, z: number, y: number, r: number, h: number, b: AABB) {
  const minY = b.minY ?? 0
  const maxY = b.maxY ?? 2.7
  if (y + h <= minY || y >= maxY) return false
  return x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ
}

export function moveWithBlocks(
  x: number,
  z: number,
  dx: number,
  dz: number,
  y: number,
  r: number,
  h: number,
  blocks: AABB[],
) {
  let nx = x + dx
  if (blocks.some((b) => hits(nx, z, y, r, h, b))) nx = x
  let nz = z + dz
  if (blocks.some((b) => hits(nx, nz, y, r, h, b))) nz = z
  if (nx === x && nz === z && (dx !== 0 || dz !== 0)) {
    // If a corner blocked both axes, try the other order.
    nz = z + dz
    if (blocks.some((b) => hits(x, nz, y, r, h, b))) nz = z
    nx = x + dx
    if (blocks.some((b) => hits(nx, nz, y, r, h, b))) nx = x
  }
  return { x: nx, z: nz }
}

export function clampBounds(x: number, z: number, r: number, b: Bounds) {
  return {
    x: Math.min(b.maxX - r, Math.max(b.minX + r, x)),
    z: Math.min(b.maxZ - r, Math.max(b.minZ + r, z)),
  }
}

export function segmentClearance(
  x0: number,
  z0: number,
  y0: number,
  x1: number,
  z1: number,
  y1: number,
  blocks: AABB[],
) {
  const steps = 8
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const x = x0 + (x1 - x0) * t
    const z = z0 + (z1 - z0) * t
    const y = y0 + (y1 - y0) * t
    if (blocks.some((b) => hits(x, z, y, 0.12, 0.35, b))) return (i - 1) / steps
  }
  return 1
}

export function box(x: number, z: number, sx: number, sz: number, minY = 0, maxY = 2.7): AABB {
  return { minX: x - sx / 2, maxX: x + sx / 2, minZ: z - sz / 2, maxZ: z + sz / 2, minY, maxY }
}
