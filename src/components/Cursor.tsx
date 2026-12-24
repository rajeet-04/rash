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
  const corners = useRef<(HTMLElement | null)[]>([])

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
    let size = ''

    // Brackets and readout move with transforms only, and only when the target's size changes,
    // so a locked reticle costs no layout or style work per frame.
    const frame = (w: number, h: number) => {
      const key = `${w}x${h}`
      if (key === size) return
      size = key
      const [tl, tr, bl, br] = corners.current
      const x = w / 2
      const y = h / 2
      if (tl) tl.style.transform = `translate(${-x - 2}px, ${-y - 2}px)`
      if (tr) tr.style.transform = `translate(${x - 7}px, ${-y - 2}px)`
      if (bl) bl.style.transform = `translate(${-x - 2}px, ${y - 7}px)`
      if (br) br.style.transform = `translate(${x - 7}px, ${y - 7}px)`
      if (read.current) read.current.style.transform = `translate(${-x - 2}px, ${y + 6}px)`
    }

    const place = (el: HTMLElement | null, x: number, y: number) => {
      if (el) el.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }

    const tick = () => {
      raf = 0
      let tx = p.x
      let ty = p.y
      if (locked && locked.isConnected) {
        const rc = locked.getBoundingClientRect()
        tx = rc.left + rc.width / 2
        ty = rc.top + rc.height / 2
        frame(Math.round(rc.width + 12), Math.round(rc.height + 10))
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
      // Sleep once the ring has caught up; a move, a scroll or a new target wakes it.
      const settled = Math.hypot(tx - r.x, ty - r.y) < 0.1 && Math.hypot(r.vx, r.vy) < 0.05
      if (!settled) raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const lock = (el: Element) => {
      locked = el
      box.current?.classList.add('locked')
    }
    const unlock = () => {
      locked = null
      box.current?.classList.remove('locked')
      frame(16, 16) // brackets fold back in around the ring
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
      wake()
    }
    const onLeave = (e: PointerEvent) => {
      if (!e.relatedTarget) {
        shown = false
        root.classList.remove('cursor-on')
      }
    }
    // Press squeezes the reticle; release lets it spring back. Transitions, so rapid clicks retarget.
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') box.current?.classList.add('press')
    }
    const onUp = () => box.current?.classList.remove('press')

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerout', onLeave)
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onUp, { passive: true })
    // A locked target can move under a still pointer when the page scrolls.
    window.addEventListener('scroll', wake, { passive: true })
    frame(16, 16)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerout', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      root.classList.remove('has-cursor', 'cursor-on')
    }
  }, [])

  return (
    <div className="cursor" aria-hidden="true">
      <div ref={ring} className="cur-ring">
        <div ref={box} className="cur-box">
          <span className="cur-circle" />
          {['tl', 'tr', 'bl', 'br'].map((c, i) => (
            <i key={c} ref={(el) => void (corners.current[i] = el)} className={`c ${c}`} />
          ))}
          <span ref={read} className="cur-read" />
        </div>
      </div>
      <div ref={dot} className="cur-dot" />
    </div>
  )
}
