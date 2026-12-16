'use client'

import { useEffect, useRef } from 'react'

// A gold probe dot that sits exactly on the pointer, and a cream ring that trails it on a spring.
// Over a link or button the ring locks onto it as a square reticle with corner brackets, like the
// arm's gripper closing on a part, and shows where it locked. Mouse and pen only: touch keeps the
// system behaviour, and reduced motion drops the trail.
const TARGETS = 'a, button, [role="button"], summary'

export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const read = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    if (!fine.matches) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const root = document.documentElement
    root.classList.add('has-cursor')

    const p = { x: -100, y: -100 } // pointer
    const r = { x: -100, y: -100, vx: 0, vy: 0 } // ring
    let locked: Element | null = null
    let shown = false
    let raf = 0
    let lastRead = ''

    const place = (el: HTMLElement | null, x: number, y: number) => {
      if (el) el.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }

    const tick = () => {
      let tx = p.x
      let ty = p.y
      const b = box.current
      if (locked && locked.isConnected) {
        const rc = locked.getBoundingClientRect()
        tx = rc.left + rc.width / 2
        ty = rc.top + rc.height / 2
        b?.style.setProperty('--w', `${Math.round(rc.width + 12)}px`)
        b?.style.setProperty('--h', `${Math.round(rc.height + 10)}px`)
        const label = `${String(Math.round(tx)).padStart(4, '0')} ${String(Math.round(ty)).padStart(4, '0')}`
        if (label !== lastRead && read.current) {
          read.current.textContent = label
          lastRead = label
        }
      } else if (locked) {
        unlock()
      }
      if (still) {
        r.x = tx
        r.y = ty
      } else {
        // Spring toward the target: stiff enough to keep up, damped so it doesn't wobble.
        r.vx = (r.vx + (tx - r.x) * 0.22) * 0.58
        r.vy = (r.vy + (ty - r.y) * 0.22) * 0.58
        r.x += r.vx
        r.y += r.vy
      }
      place(ring.current, r.x, r.y)
      raf = requestAnimationFrame(tick)
    }

    const lock = (el: Element) => {
      locked = el
      box.current?.classList.add('locked')
    }
    const unlock = () => {
      locked = null
      box.current?.classList.remove('locked')
      box.current?.style.removeProperty('--w')
      box.current?.style.removeProperty('--h')
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      p.x = e.clientX
      p.y = e.clientY
      place(dot.current, p.x, p.y)
      if (!shown) {
        shown = true
        r.x = p.x
        r.y = p.y
        root.classList.add('cursor-on')
      }
      const t = (e.target as Element | null)?.closest?.(TARGETS) ?? null
      if (t !== locked) {
        if (t) lock(t)
        else unlock()
      }
    }
    const onLeave = (e: PointerEvent) => {
      if (!e.relatedTarget) {
        shown = false
        root.classList.remove('cursor-on')
      }
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const b = box.current
      if (!b) return
      b.classList.remove('press')
      void b.offsetWidth // restart the pulse
      b.classList.add('press')
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerout', onLeave)
    window.addEventListener('pointerdown', onDown, { passive: true })
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerout', onLeave)
      window.removeEventListener('pointerdown', onDown)
      root.classList.remove('has-cursor', 'cursor-on')
    }
  }, [])

  return (
    <div className="cursor" aria-hidden="true">
      <div ref={ring} className="cur-ring">
        <div ref={box} className="cur-box" onAnimationEnd={(e) => e.currentTarget.classList.remove('press')}>
          <i className="c tl" />
          <i className="c tr" />
          <i className="c bl" />
          <i className="c br" />
          <span ref={read} className="cur-read" />
        </div>
      </div>
      <div ref={dot} className="cur-dot" />
    </div>
  )
}
