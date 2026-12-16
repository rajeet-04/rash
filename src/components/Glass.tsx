'use client'

import { useEffect } from 'react'

// Drives the glass panels ([data-glass]): a soft light follows the pointer inside the panel and the
// panel leans a little toward it. Everything visual lives in CSS; this only feeds it the position.
export default function Glass() {
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let current: HTMLElement | null = null
    let raf = 0
    let last: PointerEvent | null = null

    const reset = (el: HTMLElement) => {
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
      el.classList.remove('lit')
    }

    const apply = () => {
      raf = 0
      const e = last
      if (!e) return
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-glass]') ?? null
      if (el !== current) {
        if (current) reset(current)
        current = el
      }
      if (!el) return
      const rc = el.getBoundingClientRect()
      const x = (e.clientX - rc.left) / rc.width
      const y = (e.clientY - rc.top) / rc.height
      el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
      el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
      el.classList.add('lit')
      if (fine && !still) {
        // Big panels lean less than small ones, so a wide card never swings.
        const max = Math.min(2.5, 700 / Math.max(rc.width, 1))
        el.style.setProperty('--ry', `${((x - 0.5) * 2 * max).toFixed(2)}deg`)
        el.style.setProperty('--rx', `${((0.5 - y) * 2 * max).toFixed(2)}deg`)
      }
    }

    const onMove = (e: PointerEvent) => {
      last = e
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const onLeave = (e: PointerEvent) => {
      if (!e.relatedTarget && current) {
        reset(current)
        current = null
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerout', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerout', onLeave)
    }
  }, [])
  return null
}
