'use client'

import { useEffect, useRef } from 'react'
import { animate } from 'motion'

// Adapted from React Bits (https://reactbits.dev, David Haz, MIT + Commons Clause).
// Counts to a number when it scrolls into view, or straight away with trigger="load"; if the
// number changes later it carries on from where it was. Trimmed for this site: the exported
// HTML holds the final number, so it reads correctly without scripts, and it uses the small
// `animate` the entry sequence already loads instead of pulling in motion/react.
export default function CountUp({
  to,
  from = 0,
  duration = 1.2,
  suffix = '',
  trigger = 'view',
  className,
}: {
  to: number
  from?: number
  duration?: number
  suffix?: string
  trigger?: 'view' | 'load'
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const value = useRef<number | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const show = (v: number) => {
      value.current = v
      el.textContent = `${Math.round(v)}${suffix}`
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(to)
      return
    }
    let run: { stop: () => void } | undefined
    const play = () => {
      run = animate(value.current ?? from, to, { duration, ease: [0.23, 1, 0.32, 1], onUpdate: show })
    }
    if (trigger === 'load') {
      play()
      return () => run?.stop()
    }
    // Already on screen: leave the final number alone rather than flicker back to the start.
    if (el.getBoundingClientRect().top < window.innerHeight) return
    show(from)
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        play()
      },
      { rootMargin: '0px 0px -15% 0px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      run?.stop()
      show(to)
    }
  }, [to, from, duration, suffix, trigger])

  return (
    <span ref={ref} className={className}>
      {trigger === 'load' ? from : to}
      {suffix}
    </span>
  )
}
