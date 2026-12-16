'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, stagger } from 'motion'
import NumberFlow from '@number-flow/react'

// The entry sequence: the board powers on, Rajeet's name comes up on the chip, the status
// line works through four steps, and a curtain lifts into the hero. It always runs for at
// least MIN_MS, and it waits for the page (fonts and assets) to be ready before it hands
// over, so a fast connection doesn't cut it short. Any click or key skips to the handoff.
// With reduced motion it is a short, still fade.

export const LOADER_DONE = 'portfolio:loader-done'

// Set once the loader has finished, so anything that mounts later can check it instead of
// waiting for an event that already fired.
export const loaderState = { done: false }

const MIN_MS = 2400
const MAX_WAIT_MS = 6000

// Strong curves from the house set: ease-out for entering, ease-in-out for the curtain.
const EASE_OUT = [0.23, 1, 0.32, 1] as const
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const

// Traces from the board edge to the chip, in the order they power on (middle rails first).
const traces = [
  'M 0 150 H 130',
  'M 400 150 H 270',
  'M 200 300 V 200',
  'M 0 92 H 70 L 90 112 H 130',
  'M 400 208 H 330 L 310 188 H 270',
  'M 170 0 V 60 L 180 70 V 100',
  'M 0 208 H 70 L 90 188 H 130',
  'M 400 92 H 330 L 310 112 H 270',
  'M 230 0 V 60 L 220 70 V 100',
]
const pins = [112, 131, 150, 169, 188]

// Status steps: [label, percent, at seconds].
const steps: [string, number, number][] = [
  ['Powering the rails', 0, 0],
  ['Loading projects', 35, 0.9],
  ['Calibrating the arm', 70, 1.6],
  ['Almost there', 90, 2.2],
]

const NAME = ['Rajeet', 'Ash']

function pageReady(): Promise<void> {
  const load =
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise<void>((r) => window.addEventListener('load', () => r(), { once: true }))
  const fonts = document.fonts?.ready.then(() => undefined) ?? Promise.resolve()
  return Promise.all([load, fonts]).then(() => undefined)
}

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

export default function Loader() {
  const root = useRef<HTMLDivElement>(null)
  const [gone, setGone] = useState(false)
  const [step, setStep] = useState(0)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = root.current
    if (!el) return
    // Scripts are running, so the CSS safety net that hides the screen on its own isn't needed.
    el.style.animation = 'none'

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const q = <T extends Element>(s: string) => Array.from(el.querySelectorAll<T>(s))
    const hero = Array.from(document.querySelectorAll<HTMLElement>('[data-enter]'))
    const header = document.querySelector<HTMLElement>('.top')
    const running: { stop: () => void; complete: () => void }[] = []
    const timers: number[] = []
    let skipped = false
    let cancelled = false
    let skipNow: () => void = () => {}
    const skipSignal = new Promise<void>((r) => (skipNow = r))

    const finish = () => {
      if (cancelled) return
      loaderState.done = true
      window.dispatchEvent(new Event(LOADER_DONE))
    }

    // The hero waits under the screen in its starting pose.
    const heroFrom = (h: HTMLElement) => Number(h.dataset.enter || 0)
    if (!reduce) {
      hero.forEach((h) => {
        h.style.opacity = '0'
        h.style.transform = `translateY(${heroFrom(h)}px)`
      })
      if (header) header.style.opacity = '0'
    }

    const play = () => {
      if (reduce) {
        // Everything shown lit at once; nothing travels.
        q<SVGPathElement>('.board-live').forEach((p) => (p.style.strokeDashoffset = '0'))
        q<HTMLElement>('.ld-char').forEach((c) => (c.style.opacity = '1'))
        el.classList.add('lit', 'still')
        return
      }
      running.push(
        animate('.ld-grid', { opacity: [0, 1] }, { duration: 0.4, ease: 'easeOut' }),
        // Lead: signals race in from the edges. Gaps shrink so it reads as one surge.
        animate(
          q('.board-live'),
          { strokeDashoffset: [1, 0] },
          { duration: 0.7, ease: EASE_OUT, delay: stagger(0.07, { startDelay: 0.15, ease: 'easeOut' }) },
        ),
        // The chip lights as the first signals land on its pins.
        animate('.ld-chip', { opacity: [0.35, 1] }, { duration: 0.35, delay: 0.85, ease: 'easeOut' }),
        // Support: the name comes up letter by letter once the chip is live.
        animate(
          q('.ld-char'),
          { opacity: [0, 1], transform: ['translateY(0.35em)', 'translateY(0)'] },
          { duration: 0.5, ease: EASE_OUT, delay: stagger(0.045, { startDelay: 1.0, ease: 'easeOut' }) },
        ),
        // Decoration: status LEDs click on, no movement.
        animate(q('.led'), { opacity: [0.25, 1] }, { duration: 0.12, delay: stagger(0.1, { startDelay: 1.55, ease: 'easeOut' }) }),
        // The progress trace fills in steps that match the status line.
        animate(
          '.ld-bar-fill',
          { transform: ['scaleX(0)', 'scaleX(0.35)', 'scaleX(0.7)', 'scaleX(0.9)'] },
          { duration: 2.2, times: [0, 0.4, 0.72, 1], ease: EASE_OUT },
        ),
      )
      timers.push(window.setTimeout(() => el.classList.add('lit'), 850))
      steps.forEach(([, , at], i) => i > 0 && timers.push(window.setTimeout(() => setStep(i), at * 1000)))
    }

    const handoff = async () => {
      setReady(true)
      if (reduce) {
        await wait(skipped ? 0 : 350)
        await animate(el, { opacity: 0 }, { duration: 0.25, ease: 'easeOut' }).finished
        if (!cancelled) setGone(true)
        finish()
        return
      }
      running.forEach((a) => a.complete())
      // Close out: the bar fills and the status reads Ready for a beat.
      await animate('.ld-bar-fill', { transform: 'scaleX(1)' }, { duration: 0.3, ease: EASE_OUT }).finished
      await wait(skipped ? 0 : 220)
      if (cancelled) return
      // The board steps back while the curtain lifts, and the hero rises into the space.
      animate('.ld-stage', { opacity: 0, transform: 'scale(0.97)' }, { duration: 0.3, ease: EASE_OUT })
      const curtain = animate(
        el,
        { clipPath: ['inset(0% 0% 0% 0%)', 'inset(100% 0% 0% 0%)'] },
        { duration: 0.75, delay: 0.1, ease: EASE_IN_OUT },
      )
      if (header) animate(header, { opacity: 1 }, { duration: 0.5, delay: 0.2, ease: 'easeOut' })
      animate(
        hero,
        { opacity: 1, transform: 'translateY(0px)' },
        { duration: 0.7, ease: EASE_OUT, delay: stagger(0.11, { startDelay: 0.22, ease: 'easeOut' }) },
      )
      // The arm unfolds as the curtain clears its corner.
      timers.push(window.setTimeout(finish, 450))
      await curtain.finished
      if (!cancelled) setGone(true)
    }

    const onSkip = () => {
      skipped = true
      skipNow()
    }
    window.addEventListener('keydown', onSkip, { once: true })
    window.addEventListener('pointerdown', onSkip, { once: true })

    play()
    const minTime = wait(reduce ? 600 : MIN_MS)
    const readyOrTimeout = Promise.race([pageReady(), wait(MAX_WAIT_MS)])
    Promise.race([Promise.all([minTime, readyOrTimeout]), skipSignal]).then(() => {
      if (!cancelled) handoff()
    })

    return () => {
      cancelled = true
      running.forEach((a) => a.stop())
      timers.forEach((t) => window.clearTimeout(t))
      window.removeEventListener('keydown', onSkip)
      window.removeEventListener('pointerdown', onSkip)
      hero.forEach((h) => {
        h.style.opacity = ''
        h.style.transform = ''
      })
      if (header) header.style.opacity = ''
    }
  }, [])

  if (gone) return null

  const label = ready ? 'Ready' : steps[step][0]
  const pct = ready ? 100 : steps[step][1]

  return (
    <div ref={root} className="loader" aria-hidden="true">
      <div className="ld-stage">
        <div className="ld-board">
          <svg className="board" viewBox="0 0 400 300">
            <g className="ld-grid">
              {traces.map((d) => (
                <path key={d} d={d} className="board-trace" />
              ))}
              {pins.map((y) => (
                <g key={y}>
                  <line x1={122} y1={y} x2={130} y2={y} className="board-pin" />
                  <line x1={270} y1={y} x2={278} y2={y} className="board-pin" />
                </g>
              ))}
            </g>
            {traces.map((d) => (
              <path key={d} d={d} className="board-live" pathLength={1} />
            ))}
            <g className="ld-chip">
              <rect x={130} y={100} width={140} height={100} rx={8} className="chip" />
              <circle cx={142} cy={112} r={3} className="chip-dot" />
              {[0, 1, 2].map((i) => (
                <circle key={i} cx={232 + i * 12} cy={186} r={3.2} className="led" />
              ))}
            </g>
          </svg>
          <p className="ld-name">
            {NAME.map((word) => (
              <span key={word} className="ld-word">
                {word.split('').map((ch, i) => (
                  <span key={i} className="ld-char">
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </p>
        </div>
        <div className="ld-status">
          <div className="ld-bar">
            <span className="ld-bar-fill" />
          </div>
          <p className="ld-line">
            <span key={label} className="ld-label">
              {label}
            </span>
            <NumberFlow className="ld-pct" value={pct} suffix="%" />
          </p>
        </div>
      </div>
    </div>
  )
}
