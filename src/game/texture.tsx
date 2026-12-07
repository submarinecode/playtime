import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create a sign.')
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

export function usePaintedTexture(
  w: number,
  h: number,
  key: string,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const drawRef = useRef(draw)
  drawRef.current = draw
  const [tex, setTex] = useState(() => paint(w, h, draw))
  const latest = useRef(tex)

  useEffect(() => {
    let alive = true
    const rebuild = () => {
      if (!alive) return
      const next = paint(w, h, drawRef.current)
      latest.current.dispose()
      latest.current = next
      setTex(next)
    }
    void document.fonts.ready.then(rebuild)
    return () => {
      alive = false
    }
  }, [w, h, key])

  useEffect(() => () => latest.current.dispose(), [])
  return tex
}

export function Sign({
  lines,
  sub,
  width = 1.6,
  height = 0.46,
  position,
  rotation,
  bg = '#e7eef1',
  fg = '#1b2428',
  accent,
  emissive = 0,
}: {
  lines: string[]
  sub?: string
  width?: number
  height?: number
  position: [number, number, number]
  rotation?: [number, number, number]
  bg?: string
  fg?: string
  accent?: string
  emissive?: number
}) {
  const key = `${lines.join('|')}|${sub ?? ''}|${bg}|${fg}|${accent ?? ''}|${width}|${height}`
  const pxW = 512
  const pxH = Math.max(128, Math.round(pxW * (height / width)))
  const tex = usePaintedTexture(pxW, pxH, key, (g, w, h) => {
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    if (accent) {
      g.fillStyle = accent
      g.fillRect(0, 0, 14, h)
    }
    g.fillStyle = fg
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const count = lines.length + (sub ? 1 : 0)
    const lineH = h / (count + 0.85)
    const start = h / 2 - ((count - 1) * lineH) / 2
    g.font = `600 ${Math.round(lineH * 0.72)}px Barlow, "Helvetica Neue", sans-serif`
    lines.forEach((line, index) => {
      g.fillText(line, w / 2 + (accent ? 8 : 0), start + index * lineH)
    })
    if (sub) {
      g.font = `500 ${Math.round(lineH * 0.42)}px Barlow, "Helvetica Neue", sans-serif`
      g.fillText(sub, w / 2 + (accent ? 8 : 0), start + lines.length * lineH)
    }
  })

  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial
        map={tex}
        emissive="#fff4ea"
        emissiveMap={tex}
        emissiveIntensity={emissive}
        roughness={0.62}
        metalness={0.04}
      />
    </mesh>
  )
}
