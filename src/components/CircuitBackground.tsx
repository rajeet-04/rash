'use client'

import { useEffect, useRef } from 'react'

// Circuit-board background. Generated with AnimatedWebs, then fixed and fitted to this site:
// the pointer lives in a ref so the scene is built once, the canvas transform is reset on
// resize, traces are drawn in a light green that shows on the board colour, the layout is
// rebuilt when the window size changes, and reduced motion gets one still frame.
// Traces near the pointer brighten, and a gold signal travels along every third one.
// The traces and the signals are separate canvases: the traces are only redrawn when their
// brightness changes, and each signal clears and redraws just its own few pixels.

type Trace = { points: { x: number; y: number }[]; segments: number[]; length: number }

function rng(seed: number) {
  let x = seed
  return () => {
    x ^= x << 13
    x ^= x >> 17
    x ^= x << 5
    return (x >>> 0) / 0xffffffff
  }
}

function layout(w: number, h: number): Trace[] {
  const rand = rng(0xdeadbeef)
  const count = Math.round(Math.min(18, Math.max(8, (w * h) / 70000)))
  const margin = 40
  const traces: Trace[] = []
  for (let i = 0; i < count; i++) {
    const points: { x: number; y: number }[] = []
    let x = margin + rand() * (w - 2 * margin)
    let y = margin + rand() * (h - 2 * margin)
    points.push({ x, y })
    const segs = 3 + Math.floor(rand() * 3)
    for (let s = 0; s < segs; s++) {
      // Short right-angle runs, like routed copper, rather than lines across the whole screen.
      if (s % 2 === 0) x = Math.min(w - margin, Math.max(margin, x + (rand() - 0.5) * 360))
      else y = Math.min(h - margin, Math.max(margin, y + (rand() - 0.5) * 260))
      points.push({ x, y })
    }
    const segments: number[] = []
    let length = 0
    for (let p = 0; p < points.length - 1; p++) {
      const l = Math.hypot(points[p + 1].x - points[p].x, points[p + 1].y - points[p].y) || 1
      segments.push(l)
      length += l
    }
    traces.push({ points, segments, length })
  }
  return traces
}

// A gold dot with a soft halo, drawn once and stamped, instead of a canvas shadow every frame.
const SPRITE = 24
function signalSprite(dpr: number) {
  const c = document.createElement('canvas')
  c.width = c.height = SPRITE * dpr
  const g = c.getContext('2d')
  if (!g) return c
  g.scale(dpr, dpr)
  const m = SPRITE / 2
  const halo = g.createRadialGradient(m, m, 0, m, m, 9)
  halo.addColorStop(0, 'rgba(228, 189, 91, 0.25)')
  halo.addColorStop(1, 'rgba(228, 189, 91, 0)')
  g.fillStyle = halo
  g.fillRect(0, 0, SPRITE, SPRITE)
  g.fillStyle = 'rgba(228, 189, 91, 0.6)'
  g.beginPath()
  g.arc(m, m, 2.4, 0, Math.PI * 2)
  g.fill()
  return c
}

const FRAME_MS = 1000 / 30

export default function CircuitBackground() {
  const boardRef = useRef<HTMLCanvasElement>(null)
  const signalRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const board = boardRef.current
    const signal = signalRef.current
    const ctx = board?.getContext('2d')
    const sig = signal?.getContext('2d')
    if (!board || !signal || !ctx || !sig) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let w = 0
    let h = 0
    let traces: Trace[] = []
    let glows: number[] = []
    let sprite: HTMLCanvasElement
    let stamped: { x: number; y: number }[] = []

    const drawTraces = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.lineWidth = 1.2
      traces.forEach((t, ti) => {
        const glow = glows[ti]
        ctx.beginPath()
        t.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
        ctx.strokeStyle = `rgba(127, 214, 176, ${0.09 + glow * 0.3})`
        ctx.stroke()
        // A pad at each end of the trace.
        ctx.strokeStyle = `rgba(127, 214, 176, ${0.16 + glow * 0.35})`
        for (const p of [t.points[0], t.points[t.points.length - 1]]) {
          ctx.beginPath()
          ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2)
          ctx.stroke()
        }
      })
    }

    // How bright each trace is for a pointer position, in steps, so tiny moves don't redraw.
    const glowAt = (t: Trace, mx: number, my: number) => {
      let min = Infinity
      for (let i = 0; i < t.points.length - 1; i++) {
        const a = t.points[i]
        const b = t.points[i + 1]
        const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1
        const k = Math.max(0, Math.min(1, ((mx - a.x) * (b.x - a.x) + (my - a.y) * (b.y - a.y)) / len2))
        min = Math.min(min, Math.hypot(mx - (a.x + k * (b.x - a.x)), my - (a.y + k * (b.y - a.y))))
      }
      return Math.round(Math.max(0, 1 - min / 140) * 20) / 20
    }

    const setSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      for (const [c, x] of [[board, ctx], [signal, sig]] as const) {
        c.width = Math.round(w * dpr)
        c.height = Math.round(h * dpr)
        x.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      sprite = signalSprite(dpr)
      stamped = []
      traces = layout(w, h)
      glows = traces.map(() => 0)
      drawTraces()
    }

    const drawSignals = (elapsed: number) => {
      for (const p of stamped) sig.clearRect(p.x - 1, p.y - 1, SPRITE + 2, SPRITE + 2)
      stamped = []
      for (let ti = 0; ti < traces.length; ti += 3) {
        const t = traces[ti]
        let at = ((elapsed * 0.09 + ti * 0.13) % 1) * t.length
        let i = 0
        while (i < t.segments.length - 1 && at > t.segments[i]) at -= t.segments[i++]
        const a = t.points[i]
        const b = t.points[i + 1]
        const k = Math.min(1, at / t.segments[i])
        const p = { x: a.x + (b.x - a.x) * k - SPRITE / 2, y: a.y + (b.y - a.y) * k - SPRITE / 2 }
        sig.drawImage(sprite, p.x, p.y, SPRITE, SPRITE)
        stamped.push(p)
      }
    }

    setSize()
    window.addEventListener('resize', setSize)
    if (reduce) return () => window.removeEventListener('resize', setSize)

    let raf = 0
    let last = 0
    let pointer: { x: number; y: number } | null = null
    const start = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (now - last < FRAME_MS - 2) return
      last = now
      if (pointer) {
        const { x, y } = pointer
        pointer = null
        const next = traces.map((t) => glowAt(t, x, y))
        if (next.some((g, i) => g !== glows[i])) {
          glows = next
          drawTraces()
        }
      }
      drawSignals((now - start) / 1000)
    }
    raf = requestAnimationFrame(frame)

    const onMove = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY }
    }
    const onVisible = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) raf = requestAnimationFrame(frame)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', setSize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return (
    <>
      <canvas ref={boardRef} className="circuit-bg" aria-hidden="true" />
      <canvas ref={signalRef} className="circuit-bg" aria-hidden="true" />
    </>
  )
}
