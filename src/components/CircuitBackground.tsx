'use client'

import { useEffect, useRef } from 'react'

// Circuit-board background. Generated with AnimatedWebs, then fixed and fitted to this site:
// the pointer lives in a ref so the scene is built once, the canvas transform is reset on
// resize, traces are drawn in a light green that shows on the board colour, the layout is
// rebuilt when the window size changes, and reduced motion gets one still frame.
// Traces near the pointer brighten, and a gold signal travels along each one.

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

export default function CircuitBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointer = useRef({ x: -1000, y: -1000 })

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let w = 0
    let h = 0
    let traces: Trace[] = []
    const setSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      traces = layout(w, h)
    }

    const drawTraces = () => {
      const { x: mx, y: my } = pointer.current
      for (const t of traces) {
        let min = Infinity
        for (let i = 0; i < t.points.length - 1; i++) {
          const a = t.points[i]
          const b = t.points[i + 1]
          const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1
          const k = Math.max(0, Math.min(1, ((mx - a.x) * (b.x - a.x) + (my - a.y) * (b.y - a.y)) / len2))
          min = Math.min(min, Math.hypot(mx - (a.x + k * (b.x - a.x)), my - (a.y + k * (b.y - a.y))))
        }
        const glow = Math.max(0, 1 - min / 140)
        ctx.beginPath()
        t.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
        ctx.strokeStyle = `rgba(127, 214, 176, ${0.09 + glow * 0.3})`
        ctx.lineWidth = 1.2
        ctx.stroke()
        // A pad at each end of the trace.
        for (const p of [t.points[0], t.points[t.points.length - 1]]) {
          ctx.beginPath()
          ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(127, 214, 176, ${0.16 + glow * 0.35})`
          ctx.stroke()
        }
      }
    }

    const drawSignals = (elapsed: number) => {
      ctx.fillStyle = '#e4bd5b'
      ctx.shadowColor = 'rgba(228, 189, 91, 0.6)'
      ctx.shadowBlur = 8
      traces.forEach((t, ti) => {
        let at = ((elapsed * 0.09 + ti * 0.13) % 1) * t.length
        let i = 0
        while (i < t.segments.length - 1 && at > t.segments[i]) at -= t.segments[i++]
        const a = t.points[i]
        const b = t.points[i + 1]
        const k = Math.min(1, at / t.segments[i])
        ctx.globalAlpha = 0.55
        ctx.beginPath()
        ctx.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 2.4, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.globalAlpha = 1
      ctx.shadowBlur = 0
    }

    setSize()

    if (reduce) {
      // One still frame, redrawn only when the window changes size.
      const still = () => {
        setSize()
        ctx.clearRect(0, 0, w, h)
        drawTraces()
      }
      still()
      window.addEventListener('resize', still)
      return () => window.removeEventListener('resize', still)
    }

    let raf = 0
    const start = performance.now()
    const frame = (now: number) => {
      ctx.clearRect(0, 0, w, h)
      drawTraces()
      drawSignals((now - start) / 1000)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    const onMove = (e: PointerEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY }
    }
    const onVisible = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) raf = requestAnimationFrame(frame)
    }
    window.addEventListener('resize', setSize)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', setSize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return <canvas ref={canvasRef} className="circuit-bg" aria-hidden="true" />
}
