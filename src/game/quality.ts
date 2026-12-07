import { useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'

export type Quality = 'high' | 'low'

let quality: Quality = 'high'
const listeners = new Set<() => void>()

export function getQuality() {
  return quality
}

export function dropQuality() {
  if (quality === 'low') return
  quality = 'low'
  listeners.forEach((listener) => listener())
}

export function useQuality() {
  const [value, setValue] = useState(quality)
  useEffect(() => {
    const listener = () => setValue(quality)
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [])
  return value
}

export function QualityWatch() {
  const samples = { frames: 0, time: 0, waited: 0 }
  useFrame((_, dt) => {
    if (quality === 'low') return
    const step = Math.min(dt, 0.1)
    samples.waited += step
    if (samples.waited < 6) return
    samples.frames += 1
    samples.time += step
    if (samples.time < 3) return
    const fps = samples.frames / samples.time
    samples.frames = 0
    samples.time = 0
    if (fps < 22) dropQuality()
  })
  return null
}
