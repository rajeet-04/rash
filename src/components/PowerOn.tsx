'use client'

import { useEffect } from 'react'

// Marks sections as they scroll into view so their headings and timeline joints "power on".
// Without scripts, or with reduced motion, everything simply shows lit.
export default function PowerOn() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const els = document.querySelectorAll<HTMLElement>('[data-power]')
    if (!('IntersectionObserver' in window) || els.length === 0) return
    document.documentElement.classList.add('power')
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('on')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -15% 0px' },
    )
    els.forEach((el) => {
      // Anything already on screen is lit straight away, so nothing flickers on load.
      const r = el.getBoundingClientRect()
      if (r.top < window.innerHeight * 0.85) el.classList.add('on')
      else io.observe(el)
    })
    return () => io.disconnect()
  }, [])
  return null
}
