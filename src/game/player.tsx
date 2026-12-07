import { useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ATTRACT } from './places'
import { audio } from './audio'
import { clampBounds, moveWithBlocks, PLAYER_H, PLAYER_R, segmentClearance } from './collision'
import { getSnap, runtime, setSnap, startGame, travel } from './store'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function PlayerRig() {
  const camera = useThree((state) => state.camera)
  const gl = useThree((state) => state.gl)

  useEffect(() => {
    const element = gl.domElement
    let dragging = false
    let lastX = 0
    let lastY = 0

    const onDown = (event: PointerEvent) => {
      if (!getSnap().started || getSnap().paused || getSnap().veil) return
      dragging = true
      lastX = event.clientX
      lastY = event.clientY
      element.setPointerCapture(event.pointerId)
    }
    const onMove = (event: PointerEvent) => {
      if (!dragging) return
      const dx = event.clientX - lastX
      const dy = event.clientY - lastY
      lastX = event.clientX
      lastY = event.clientY
      runtime.yaw -= dx * 0.005
      runtime.pitch = clamp(runtime.pitch + dy * 0.0032, 0.16, 1.12)
    }
    const onUp = () => {
      dragging = false
    }
    const onWheel = (event: WheelEvent) => {
      if (!getSnap().started) return
      event.preventDefault()
      runtime.distance = clamp(runtime.distance + event.deltaY * 0.004, 4.1, 11.5)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return
      const key = event.key.toLowerCase()
      runtime.keys.add(key)
      if (key === 'escape' && getSnap().started) setSnap({ paused: !getSnap().paused })
      if (key === 'm' && getSnap().started) setSnap({ music: !getSnap().music })
      if (key === 'enter' && !getSnap().started) {
        void audio.start()
        startGame()
      }
      if (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright' || key === ' ') {
        event.preventDefault()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      runtime.keys.delete(event.key.toLowerCase())
    }
    const onBlur = () => runtime.keys.clear()

    element.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    element.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      element.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      element.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [gl])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const snapshot = getSnap()
    const cam = camera as THREE.PerspectiveCamera
    cam.fov = 46
    cam.updateProjectionMatrix()

    if (!snapshot.started) {
      const shot = ATTRACT[snapshot.location]
      const drift = Math.sin(state.clock.elapsedTime * 0.18) * 0.55
      cam.position.set(shot.pos[0] + drift, shot.pos[1], shot.pos[2])
      cam.lookAt(shot.look[0], shot.look[1], shot.look[2])
      runtime.snapCam = true
      return
    }

    const world = runtime.world
    const halted = snapshot.paused || snapshot.veil || runtime.traveling || !world
    if (!halted && world) {
      const yaw = runtime.yaw
      const forwardX = -Math.sin(yaw)
      const forwardZ = -Math.cos(yaw)
      const rightX = Math.cos(yaw)
      const rightZ = -Math.sin(yaw)
      let wishX = 0
      let wishZ = 0
      if (runtime.keys.has('w') || runtime.keys.has('arrowup')) {
        wishX += forwardX
        wishZ += forwardZ
      }
      if (runtime.keys.has('s') || runtime.keys.has('arrowdown')) {
        wishX -= forwardX
        wishZ -= forwardZ
      }
      if (runtime.keys.has('d') || runtime.keys.has('arrowright')) {
        wishX += rightX
        wishZ += rightZ
      }
      if (runtime.keys.has('a') || runtime.keys.has('arrowleft')) {
        wishX -= rightX
        wishZ -= rightZ
      }
      const length = Math.hypot(wishX, wishZ)
      const moving = length > 0.001
      if (moving) {
        wishX /= length
        wishZ /= length
      }
      const hurry = runtime.keys.has('shift')
      const target = moving ? (hurry ? 5.25 : 3.1) : 0
      runtime.speed += (target - runtime.speed) * (1 - Math.exp(-8 * dt))
      runtime.phase += runtime.speed * dt * 2.35
      const stepX = wishX * runtime.speed * dt
      const stepZ = wishZ * runtime.speed * dt
      const moved = moveWithBlocks(runtime.x, runtime.z, stepX, stepZ, runtime.y, PLAYER_R, PLAYER_H, world.blocks)
      const bounded = clampBounds(moved.x, moved.z, PLAYER_R, world.bounds)
      runtime.x = bounded.x
      runtime.z = bounded.z
      const ground = world.groundY(runtime.x, runtime.z)
      runtime.y += (ground - runtime.y) * (1 - Math.exp(-14 * dt))
      if (moving && runtime.speed > 0.15) {
        let turn = Math.atan2(-wishX, -wishZ) - runtime.heading
        while (turn > Math.PI) turn -= Math.PI * 2
        while (turn < -Math.PI) turn += Math.PI * 2
        runtime.heading += turn * (1 - Math.exp(-10 * dt))
      }

      runtime.portalArm = Math.max(0, runtime.portalArm - dt)
      if (runtime.portalArm <= 0) {
        for (const portal of world.portals) {
          const dx = runtime.x - portal.x
          const dz = runtime.z - portal.z
          if (dx * dx + dz * dz < portal.radius * portal.radius) {
            travel(portal.to)
            break
          }
        }
      }

      let best: (typeof world.interacts)[number] | null = null
      let bestD = Infinity
      for (const item of world.interacts) {
        if (item.hidden?.()) continue
        const dx = runtime.x - item.x
        const dz = runtime.z - item.z
        const dist = dx * dx + dz * dz
        if (dist < item.radius * item.radius && dist < bestD) {
          best = item
          bestD = dist
        }
      }
      const label = best?.label ?? null
      if (label !== runtime.prompt) {
        runtime.prompt = label
        setSnap({ prompt: label })
      }
      const pressed = runtime.keys.has('e')
      if (pressed && !runtime.eWas && best) best.use()
      runtime.eWas = pressed
    }

    const zone = world?.overlooks.find(
      (entry) =>
        runtime.x >= entry.minX &&
        runtime.x <= entry.maxX &&
        runtime.z >= entry.minZ &&
        runtime.z <= entry.maxZ,
    )
    let pitch = runtime.pitch
    let distance = runtime.distance
    const faceX = -Math.sin(zone ? runtime.heading : runtime.yaw)
    const faceZ = -Math.cos(zone ? runtime.heading : runtime.yaw)
    const lookX = runtime.x + faceX * (zone ? zone.lookAhead : 1.15)
    const lookZ = runtime.z + faceZ * (zone ? zone.lookAhead : 1.15)
    const lookY = runtime.y + (zone ? 1.35 - zone.lookDrop : 1.32)
    if (zone) {
      pitch = clamp(pitch + zone.pitchBias, 0.2, 1.15)
      distance += zone.distBias
    }
    const horizontal = Math.cos(pitch) * distance
    let camX = runtime.x + Math.sin(runtime.yaw) * horizontal
    let camZ = runtime.z + Math.cos(runtime.yaw) * horizontal
    let camY = runtime.y + 1.15 + Math.sin(pitch) * distance
    if (world) {
      const clear = segmentClearance(runtime.x, runtime.z, runtime.y + 1.3, camX, camZ, camY, world.blocks)
      if (clear < 1) {
        const scale = Math.max(0.28, clear - 0.06)
        camX = runtime.x + (camX - runtime.x) * scale
        camZ = runtime.z + (camZ - runtime.z) * scale
        camY = runtime.y + 1.15 + (camY - (runtime.y + 1.15)) * scale
      }
    }
    const maxY = world?.camMaxY ?? 30
    if (camY > maxY) camY = maxY
    const blend = runtime.snapCam ? 1 : 1 - Math.exp(-4.2 * dt)
    runtime.camX += (camX - runtime.camX) * blend
    runtime.camY += (camY - runtime.camY) * blend
    runtime.camZ += (camZ - runtime.camZ) * blend
    runtime.lookX += (lookX - runtime.lookX) * blend
    runtime.lookY += (lookY - runtime.lookY) * blend
    runtime.lookZ += (lookZ - runtime.lookZ) * blend
    runtime.snapCam = false
    cam.position.set(runtime.camX, runtime.camY, runtime.camZ)
    cam.lookAt(runtime.lookX, runtime.lookY, runtime.lookZ)
  })

  useEffect(() => {
    if (!import.meta.env.DEV) return
    window.__playtime = { runtime, travel, setSnap, getSnap, startGame }
  }, [])

  return null
}
