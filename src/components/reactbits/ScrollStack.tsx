'use client'

import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

// Adapted from React Bits (https://reactbits.dev, David Haz, MIT + Commons Clause).
// Cards pin under the header and the next one slides over them, while the covered ones step
// back. Trimmed for this site: the page's own scroll is left alone (no wheel smoothing or
// snapping), it only listens while the stack is on screen, and pinning is switched off in CSS
// on small or short screens and with reduced motion, where the cards are a plain list.
export default function ScrollStack({
  children,
  scale = 0.03,
  dim = 0.35,
}: {
  children: ReactNode
  /** How much a card shrinks for each card on top of it. */
  scale?: number
  /** How dark a card gets for each card on top of it. */
  dim?: number
}) {
  const root = useRef<HTMLDivElement>(null)
  const items = Children.toArray(children)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const slots = Array.from(el.children) as HTMLElement[]
    const drawn = slots.map(() => -1)
    let raf = 0

    const pinned = () => getComputedStyle(slots[0]).position === 'sticky'

    const update = () => {
      raf = 0
      const on = pinned()
      const rects = slots.map((s) => s.getBoundingClientRect())
      const depth = slots.map(() => 0)
      if (on) {
        for (let j = 1; j < slots.length; j++) {
          const under = rects[j - 1]
          const cover = Math.min(1, Math.max(0, (under.bottom - rects[j].top) / Math.max(1, under.height)))
          for (let i = 0; i < j; i++) depth[i] += cover
        }
      }
      slots.forEach((slot, i) => {
        const d = Math.round(depth[i] * 1000) / 1000
        if (d === drawn[i]) return
        drawn[i] = d
        slot.style.setProperty('--s', String(1 - d * scale))
        slot.style.setProperty('--dim', String(1 - (1 - dim) ** d))
      })
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    // A covered card still counts as on screen, so the browser won't scroll to a link that
    // gets keyboard focus inside it. Bring that card back to the top of the stack.
    const onFocus = (e: FocusEvent) => {
      const target = e.target as HTMLElement
      const i = slots.findIndex((s) => s.contains(target))
      if (i < 0 || i === slots.length - 1 || !target.matches(':focus-visible') || !pinned()) return
      const next = slots[i + 1].getBoundingClientRect().top
      const link = target.getBoundingClientRect()
      if (link.bottom + 12 <= next) return
      // Where the next card would sit if it weren't pinned, and where it has to be for the
      // link to clear it once this card is back at its own pin.
      let flow = el.getBoundingClientRect().top
      for (let k = 0; k <= i + 1; k++) {
        const cs = getComputedStyle(slots[k])
        flow += parseFloat(cs.marginTop)
        if (k <= i) flow += slots[k].offsetHeight + parseFloat(cs.marginBottom)
      }
      const pin = parseFloat(getComputedStyle(slots[i]).top)
      const clear = pin + (link.bottom - slots[i].getBoundingClientRect().top) + 24
      window.scrollBy({ top: flow - clear, behavior: 'instant' })
    }

    const io = new IntersectionObserver((entries) => {
      if (entries[entries.length - 1].isIntersecting) {
        window.addEventListener('scroll', schedule, { passive: true })
        schedule()
      } else {
        window.removeEventListener('scroll', schedule)
      }
    })
    io.observe(el)
    window.addEventListener('resize', schedule)
    el.addEventListener('focusin', onFocus)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      el.removeEventListener('focusin', onFocus)
    }
  }, [scale, dim])

  return (
    <div ref={root} className="stack-cards" style={{ '--n': items.length } as CSSProperties}>
      {items.map((child, i) => (
        <div key={i} className="stack-slot" style={{ '--i': i } as CSSProperties}>
          {child}
        </div>
      ))}
    </div>
  )
}
