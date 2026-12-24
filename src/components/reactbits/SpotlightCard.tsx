'use client'

import { useEffect, useRef, type ElementType, type ReactNode } from 'react'

// Adapted from React Bits (https://reactbits.dev, David Haz, MIT + Commons Clause).
// A soft light follows the pointer inside the card, and its edge lights up as the pointer comes
// near, so neighbouring cards catch the light too. Trimmed for this site: the original gives
// every card its own window listeners and frame loop; here all cards share one of each, and
// only the ones on screen are measured.

const PROXIMITY = 110

const visible = new Set<HTMLElement>()
let mounted = 0
let raf = 0
let pointer: { x: number; y: number } | null = null

function paint() {
  raf = 0
  // Read every box first, then write, so the browser lays out at most once.
  const boxes = Array.from(visible, (el) => ({ el, r: el.getBoundingClientRect() }))
  for (const { el, r } of boxes) {
    let near = 0
    if (pointer) {
      const x = pointer.x - r.left
      const y = pointer.y - r.top
      const gap = Math.hypot(Math.max(0, -x, x - r.width), Math.max(0, -y, y - r.height))
      near = gap < PROXIMITY ? (1 - gap / PROXIMITY) ** 2 : 0
      if (near > 0) {
        el.style.setProperty('--x', `${Math.round(x)}px`)
        el.style.setProperty('--y', `${Math.round(y)}px`)
      }
    }
    const value = near.toFixed(2)
    if (el.dataset.near !== value) {
      el.dataset.near = value
      el.style.setProperty('--near', value)
    }
  }
}
const schedule = () => {
  if (!raf && visible.size) raf = requestAnimationFrame(paint)
}
const onMove = (e: PointerEvent) => {
  if (e.pointerType === 'touch') return
  pointer = { x: e.clientX, y: e.clientY }
  schedule()
}
const onOut = (e: PointerEvent) => {
  if (e.relatedTarget) return
  pointer = null
  schedule()
}

export default function SpotlightCard({
  as: Tag = 'div',
  className = '',
  children,
}: {
  as?: ElementType
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (mounted++ === 0) {
      window.addEventListener('pointermove', onMove, { passive: true })
      window.addEventListener('scroll', schedule, { passive: true })
      document.addEventListener('pointerout', onOut)
    }
    const io = new IntersectionObserver((entries) => {
      if (entries[entries.length - 1].isIntersecting) visible.add(el)
      else visible.delete(el)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      visible.delete(el)
      if (--mounted === 0) {
        cancelAnimationFrame(raf)
        raf = 0
        pointer = null
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('scroll', schedule)
        document.removeEventListener('pointerout', onOut)
      }
    }
  }, [])

  return (
    <Tag ref={ref} className={`spot ${className}`.trim()}>
      <span className="spot-light" aria-hidden="true" />
      {children}
      <span className="spot-edge" aria-hidden="true" />
    </Tag>
  )
}
