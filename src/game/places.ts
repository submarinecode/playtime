import { GALLERY_Y } from './maze'
import type { LocationId } from './types'

export type Place = {
  id: LocationId
  label: string
  line: string
  x: number
  y: number
  z: number
  heading: number
}

const airport: Place = { id: 'airport', label: 'Aéroport', line: 'Arrivals in glass', x: 0, y: 0, z: 4.2, heading: 0 }
const office: Place = { id: 'office', label: 'Bureaux', line: 'Tour Giffard', x: 1.5, y: GALLERY_Y, z: 12.4, heading: 0 }
const expo: Place = { id: 'expo', label: 'Salon', line: 'New inventions', x: -2.2, y: 0, z: 3.4, heading: 0 }
const apartments: Place = { id: 'apartments', label: 'Immeuble', line: 'Picture windows', x: -2, y: 0, z: 5.4, heading: 0 }
const restaurant: Place = { id: 'restaurant', label: 'Royal Garden', line: 'Opening night', x: 0, y: 0, z: 6.6, heading: 0 }

export const PLACES: Place[] = [airport, office, expo, apartments, restaurant]

export const PLACE: Record<LocationId, Place> = {
  airport,
  office,
  expo,
  apartments,
  restaurant,
}

export const ATTRACT: Record<LocationId, { pos: [number, number, number]; look: [number, number, number] }> = {
  airport: { pos: [8.2, 4.4, 10.5], look: [-1.2, 1.15, -3.5] },
  office: { pos: [0.4, 9.4, 15.2], look: [0.2, 1.05, -3] },
  expo: { pos: [-5.5, 3.5, 6.4], look: [1.5, 1.15, -5.5] },
  apartments: { pos: [1.2, 2.85, 12.2], look: [-0.6, 1.4, -0.8] },
  restaurant: { pos: [6.2, 3.15, 7.4], look: [-2.4, 1.35, -1.2] },
}
