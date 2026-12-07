import { useCallback, useRef, useSyncExternalStore } from 'react'
import { PLACE } from './places'
import type { LocationId, Snapshot, World } from './types'

export function initialSnapshot(): Snapshot {
  return {
    started: false,
    paused: false,
    location: 'airport',
    music: true,
    giffard: false,
    door: false,
    broom: false,
    column: false,
    friend: false,
    carpet: false,
    chairs: false,
    tables: false,
    lights: false,
    sign: false,
    party: false,
    prompt: null,
    toast: null,
    veil: false,
  }
}

let snap: Snapshot = initialSnapshot()
const listeners = new Set<() => void>()

export const runtime = {
  x: PLACE.airport.x,
  y: PLACE.airport.y,
  z: PLACE.airport.z,
  heading: PLACE.airport.heading,
  yaw: PLACE.airport.heading,
  pitch: 0.42,
  distance: 7.15,
  speed: 0,
  phase: 0,
  keys: new Set<string>(),
  world: null as World | null,
  traveling: false,
  portalArm: 0.8,
  snapCam: true,
  camX: 8,
  camY: 5,
  camZ: 14,
  lookX: 0,
  lookY: 1.3,
  lookZ: 0,
  prompt: null as string | null,
  eWas: false,
  toastTimer: 0,
}

function emit() {
  listeners.forEach((listener) => listener())
}

export function getSnap() {
  return snap
}

export function setSnap(patch: Partial<Snapshot>) {
  let changed = false
  const keys = Object.keys(patch) as (keyof Snapshot)[]
  for (const key of keys) {
    if (snap[key] !== patch[key]) changed = true
  }
  if (!changed) return
  snap = { ...snap, ...patch }
  emit()
}

export function replaceSnap(next: Snapshot) {
  snap = next
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSnapshot() {
  return useSyncExternalStore(subscribe, getSnap, getSnap)
}

export function useSnap<T>(selector: (s: Snapshot) => T): T {
  const selectorRef = useRef(selector)
  selectorRef.current = selector
  const get = useCallback(() => selectorRef.current(getSnap()), [])
  return useSyncExternalStore(subscribe, get, get)
}

export function applySpawn(location: LocationId) {
  const place = PLACE[location]
  runtime.x = place.x
  runtime.y = place.y
  runtime.z = place.z
  runtime.heading = place.heading
  runtime.yaw = place.heading
  runtime.speed = 0
  runtime.snapCam = true
  runtime.portalArm = 1.15
}

export function toast(message: string) {
  setSnap({ toast: message })
  window.clearTimeout(runtime.toastTimer)
  runtime.toastTimer = window.setTimeout(() => setSnap({ toast: null }), 4800)
}

export function travel(to: LocationId) {
  if (runtime.traveling) return
  const from = getSnap().location
  if (from === to) return
  runtime.traveling = true
  runtime.portalArm = 2
  runtime.keys.clear()
  setSnap({ veil: true, prompt: null })
  window.setTimeout(() => {
    applySpawn(to)
    setSnap({ location: to, veil: false })
    window.setTimeout(() => {
      runtime.traveling = false
    }, 460)
  }, 420)
}

export function startGame() {
  if (getSnap().started) return
  applySpawn(getSnap().location)
  setSnap({ started: true, paused: false })
  const active = document.activeElement
  if (active instanceof HTMLElement) active.blur()
}

export function resetGame() {
  runtime.keys.clear()
  runtime.traveling = false
  runtime.prompt = null
  window.clearTimeout(runtime.toastTimer)
  replaceSnap(initialSnapshot())
  applySpawn('airport')
}

const PREP = ['carpet', 'chairs', 'tables', 'lights', 'sign'] as const
export type PrepFlag = (typeof PREP)[number]

export function markPrep(flag: PrepFlag, message: string) {
  const cur = getSnap()
  if (cur[flag]) return
  const next = { ...cur, [flag]: true }
  const party = PREP.every((key) => next[key])
  setSnap({ [flag]: true, party })
  toast(party ? 'Opening night finds its feet.' : message)
}

export function salonCount(s: Snapshot) {
  return Number(s.door) + Number(s.broom) + Number(s.column)
}

export function prepCount(s: Snapshot) {
  return Number(s.carpet) + Number(s.chairs) + Number(s.tables) + Number(s.lights) + Number(s.sign)
}

export function hintFor(s: Snapshot) {
  if (!s.giffard) {
    if (s.location === 'office') return 'His name is on the glass. The long way round is the way in.'
    return 'A tower of offices is expecting you. Ask for Mr. Giffard.'
  }
  if (salonCount(s) < 3) {
    if (s.location === 'expo') return 'Three inventions are worth a closer look.'
    return 'A trade salon is showing the latest improvements.'
  }
  if (!s.party) {
    if (s.location === 'restaurant') return 'Opening night, and the room is not ready.'
    if (s.location === 'apartments') {
      return s.friend
        ? 'He saw you. The Royal Garden is further along the street.'
        : 'A friend lives at number 14. The restaurant is further along.'
    }
    return 'Tonight the Royal Garden opens. It would like to be finished first.'
  }
  return 'Stay. The evening has stopped behaving.'
}
