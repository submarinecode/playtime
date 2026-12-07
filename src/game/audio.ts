import { getSnap } from './store'
import type { Snapshot } from './types'
import type { LocationId } from './types'

const PADS: Record<LocationId, number[]> = {
  airport: [196, 246.94, 293.66],
  office: [174.61, 220, 261.63],
  expo: [220, 277.18, 329.63],
  apartments: [130.81, 164.81, 196],
  restaurant: [146.83, 174.61, 220],
}

function midi(note: number) {
  return 440 * 2 ** ((note - 69) / 12)
}

class Score {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private padGain: GainNode | null = null
  private padOsc: OscillatorNode[] = []
  private jazzGain: GainNode | null = null
  private noise: AudioBuffer | null = null
  private nextAt = 0
  private step = 0
  private chimeAt = 0
  private started = false

  async start() {
    if (this.started) {
      await this.ctx?.resume()
      this.sync()
      return
    }
    const ctx = new AudioContext()
    this.ctx = ctx
    const master = ctx.createGain()
    master.gain.value = 0.0001
    master.connect(ctx.destination)
    this.master = master

    const padGain = ctx.createGain()
    padGain.gain.value = 0.0001
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 640
    padGain.connect(filter)
    filter.connect(master)
    this.padGain = padGain
    this.padOsc = PADS.airport.map((freq, index) => {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq
      const gain = ctx.createGain()
      gain.gain.value = index === 0 ? 0.05 : 0.03
      osc.connect(gain)
      gain.connect(padGain)
      osc.start()
      return osc
    })

    const jazzGain = ctx.createGain()
    jazzGain.gain.value = 0.0001
    jazzGain.connect(master)
    this.jazzGain = jazzGain

    const count = ctx.sampleRate
    const buffer = ctx.createBuffer(1, count, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < count; i++) data[i] = Math.random() * 2 - 1
    this.noise = buffer

    this.started = true
    this.nextAt = ctx.currentTime + 0.1
    this.chimeAt = ctx.currentTime + 6
    window.setInterval(() => this.tick(), 90)
    await ctx.resume()
    this.sync()
  }

  sync(snapshot: Snapshot = getSnap()) {
    const ctx = this.ctx
    const master = this.master
    const padGain = this.padGain
    const jazzGain = this.jazzGain
    if (!ctx || !master || !padGain || !jazzGain || !this.started) return
    const on = snapshot.started && snapshot.music && !snapshot.paused
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(on ? 0.85 : 0.0001, ctx.currentTime, 0.08)
    const jazz = on && snapshot.party && snapshot.location === 'restaurant'
    padGain.gain.setTargetAtTime(jazz ? 0.0001 : 0.9, ctx.currentTime, 0.15)
    jazzGain.gain.setTargetAtTime(jazz ? 0.55 : 0.0001, ctx.currentTime, 0.2)
    const chord = PADS[snapshot.location]
    this.padOsc.forEach((osc, index) => {
      const freq = chord[index] ?? chord[0] ?? 196
      osc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.4)
    })
  }

  blip(kind: 'tick' | 'thud' | 'switch' = 'tick') {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master || !getSnap().music) return
    const now = ctx.currentTime + 0.01
    if (kind === 'tick') this.tone(now, 660, 0.08, 'triangle', 0.03, 'master')
    if (kind === 'thud') this.tone(now, 110, 0.16, 'sine', 0.05, 'master')
    if (kind === 'switch') {
      this.tone(now, 520, 0.07, 'sine', 0.025, 'master')
      this.tone(now + 0.06, 780, 0.1, 'sine', 0.02, 'master')
    }
  }

  private tick() {
    const ctx = this.ctx
    const jazzGain = this.jazzGain
    if (!ctx || !jazzGain) return
    const snapshot = getSnap()
    const jazz = snapshot.started && snapshot.music && snapshot.party && snapshot.location === 'restaurant'
    const eighth = 60 / 96 / 2
    if (jazz) {
      while (this.nextAt < ctx.currentTime + 0.25) {
        this.playStep(this.step, this.nextAt)
        this.step = (this.step + 1) % 32
        this.nextAt += eighth
      }
    } else {
      this.nextAt = ctx.currentTime + 0.12
    }
    if (snapshot.location === 'airport' && snapshot.started && snapshot.music && ctx.currentTime > this.chimeAt) {
      this.tone(ctx.currentTime, 587.33, 0.7, 'sine', 0.018, 'master')
      this.tone(ctx.currentTime + 0.14, 880, 1.05, 'sine', 0.012, 'master')
      this.chimeAt = ctx.currentTime + 17 + Math.random() * 8
    }
  }

  private playStep(step: number, time: number) {
    const bar = Math.floor(step / 8) % 4
    const eighth = step % 8
    const chords = [
      [53, 57, 60, 64],
      [58, 62, 65, 69],
      [55, 59, 62, 65],
      [53, 57, 60, 67],
    ]
    const chord = chords[bar] ?? [53, 57, 60]
    if (eighth === 0) {
      chord.forEach((note, index) => {
        this.tone(time, midi(note), 0.55, 'triangle', 0.018 - index * 0.002, 'jazz')
      })
    }
    if (eighth % 2 === 0) {
      const walk = [0, 7, 12, 10]
      const add = walk[eighth / 2] ?? 0
      this.tone(time, midi((chord[0] ?? 53) - 12 + add), 0.28, 'sine', 0.04, 'jazz')
    } else {
      this.hat(time)
    }
  }

  private tone(
    time: number,
    freq: number,
    dur: number,
    type: OscillatorType,
    amount: number,
    bus: 'master' | 'jazz',
  ) {
    const ctx = this.ctx
    const dest = bus === 'jazz' ? this.jazzGain : this.master
    if (!ctx || !dest) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, time)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, amount), time + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur)
    osc.connect(gain)
    gain.connect(dest)
    osc.start(time)
    osc.stop(time + dur + 0.03)
  }

  private hat(time: number) {
    const ctx = this.ctx
    const jazzGain = this.jazzGain
    const noise = this.noise
    if (!ctx || !jazzGain || !noise) return
    const src = ctx.createBufferSource()
    src.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = 5000
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.03, time)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(jazzGain)
    src.start(time)
    src.stop(time + 0.05)
  }
}

export const audio = new Score()
