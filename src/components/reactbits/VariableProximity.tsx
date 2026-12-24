'use client'

import { useEffect, useRef } from 'react'

// Adapted from React Bits (https://reactbits.dev, David Haz, MIT + Commons Clause).
// Letters near the pointer slide along the font's variable axes. Trimmed for this site: each
// line is passed in, so nothing has to measure wrapping; letter positions are read once and
// cached instead of on every frame; and the loop sleeps as soon as the letters settle.

type Axes = Record<string, number>

const css = (axes: Axes) =>
  Object.entries(axes)
    .map(([k, v]) => `'${k}' ${Math.round(v * 10) / 10}`)
    .join(', ')

export default function VariableProximity({
  lines,
  from,
  to,
  radius = 220,
  smoothing = 80,
}: {
  lines: string[]
  /** Axis values at rest, e.g. { wght: 800, wdth: 125 }. */
  from: Axes
  /** Axis values right under the pointer. */
  to: Axes
  /** Reach of the pointer in px. */
  radius?: number
  /** Time constant of the easing in ms. */
  smoothing?: number
}) {
  const root = useRef<HTMLSpanElement>(null)
  const rest = css(from)

  useEffect(() => {
    const el = root.current
    if (!el) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const letters = Array.from(el.querySelectorAll<HTMLElement>('[data-letter]'))
    const levels = letters.map(() => 0)
    let centers: { x: number; y: number }[] | null = null
    let pointer: { x: number; y: number } | null = null
    let raf = 0
    let last = 0

    // Offsets ignore transforms, so this is right even while the title is still moving into place.
    const measure = () => {
      letters.forEach((l) => (l.style.fontVariationSettings = rest))
      centers = letters.map((l) => ({ x: l.offsetLeft + l.offsetWidth / 2, y: l.offsetTop + l.offsetHeight / 2 }))
    }

    const tick = (now: number) => {
      raf = 0
      const dt = last ? Math.min(now - last, 64) : 16
      last = now
      if (!centers) measure()
      const box = el.getBoundingClientRect()
      const ease = 1 - Math.exp(-dt / smoothing)
      let moving = false
      letters.forEach((letter, i) => {
        const c = centers![i]
        const d = pointer ? Math.hypot(pointer.x - box.left - c.x, pointer.y - box.top - c.y) : Infinity
        const goal = d < radius ? (1 - d / radius) ** 2 : 0
        let next = levels[i] + (goal - levels[i]) * ease
        if (Math.abs(goal - next) < 0.003) next = goal
        else moving = true
        if (next === levels[i]) return
        levels[i] = next
        const at: Axes = {}
        for (const k in from) at[k] = from[k] + ((to[k] ?? from[k]) - from[k]) * next
        letter.style.fontVariationSettings = css(at)
      })
      if (moving) raf = requestAnimationFrame(tick)
      else last = 0
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      pointer = { x: e.clientX, y: e.clientY }
      wake()
    }
    const onOut = (e: PointerEvent) => {
      if (e.relatedTarget) return
      pointer = null
      wake()
    }
    const relayout = () => {
      centers = null
      levels.fill(0)
      wake()
    }

    // Only listen while the title is on screen.
    let on = false
    const listen = (yes: boolean) => {
      if (yes === on) return
      on = yes
      if (yes) {
        window.addEventListener('pointermove', onMove, { passive: true })
        document.addEventListener('pointerout', onOut)
      } else {
        window.removeEventListener('pointermove', onMove)
        document.removeEventListener('pointerout', onOut)
        pointer = null
        wake()
      }
    }
    const io = new IntersectionObserver((entries) => listen(entries[entries.length - 1].isIntersecting))
    io.observe(el)
    window.addEventListener('resize', relayout)
    let live = true
    document.fonts?.ready.then(() => live && relayout())

    return () => {
      live = false
      listen(false)
      io.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', relayout)
    }
    // from and to are constants at the call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rest, radius, smoothing])

  return (
    <span ref={root} className="vp">
      <span className="sr">{lines.join(' ')}</span>
      {lines.map((line) => (
        <span key={line} className="vp-line" aria-hidden="true">
          {line.split('').map((ch, i) => (
            <span key={i} data-letter="" style={{ fontVariationSettings: rest }}>
              {ch}
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}
