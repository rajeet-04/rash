'use client'

import { useEffect, useState } from 'react'

// The loading screen from the first site, redesigned for this one: a board powers on.
// Copper traces light up toward a chip with Rajeet's name, its status LEDs come on,
// and the page takes over. About a second and a half, once per visit; any click or key
// skips it, and it is off for reduced motion. All timing is CSS, so the server and the
// browser render the same markup and the screen clears itself even if scripts never run.

export const LOADER_DONE = 'portfolio:loader-done'

// Set once the loader has finished, so anything that mounts later can check it instead of
// waiting for an event that already fired.
export const loaderState = { done: false }
const SEEN_KEY = 'portfolio-loader-seen'

// Traces from the board edge to the chip's pins: [path, delay in seconds].
const traces: [string, number][] = [
  ['M 0 92 H 70 L 90 112 H 130', 0],
  ['M 0 150 H 130', 0.08],
  ['M 0 208 H 70 L 90 188 H 130', 0.16],
  ['M 400 92 H 330 L 310 112 H 270', 0.04],
  ['M 400 150 H 270', 0.12],
  ['M 400 208 H 330 L 310 188 H 270', 0.2],
  ['M 170 0 V 60 L 180 70 V 100', 0.1],
  ['M 230 0 V 60 L 220 70 V 100', 0.18],
  ['M 200 300 V 200', 0.22],
]

const pins = [112, 131, 150, 169, 188]

export default function Loader() {
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const finish = () => {
      loaderState.done = true
      setGone(true)
      window.dispatchEvent(new Event(LOADER_DONE))
    }
    let seen = false
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === '1'
      sessionStorage.setItem(SEEN_KEY, '1')
    } catch {}
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (seen || reduce) {
      finish()
      return
    }
    const timer = window.setTimeout(finish, 1700)
    const skip = () => finish()
    window.addEventListener('keydown', skip, { once: true })
    window.addEventListener('pointerdown', skip, { once: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('pointerdown', skip)
    }
  }, [])

  if (gone) return null

  return (
    <div className="loader" aria-hidden="true">
      <svg className="board" viewBox="0 0 400 300">
        {traces.map(([d, delay]) => (
          <g key={d}>
            <path d={d} className="board-trace" />
            <path d={d} className="board-live" pathLength={1} style={{ animationDelay: `${delay}s` }} />
          </g>
        ))}
        {pins.map((y) => (
          <g key={y}>
            <line x1={122} y1={y} x2={130} y2={y} className="board-pin" />
            <line x1={270} y1={y} x2={278} y2={y} className="board-pin" />
          </g>
        ))}
        <rect x={130} y={100} width={140} height={100} rx={8} className="chip" />
        <circle cx={142} cy={112} r={3} className="chip-dot" />
        <text x={200} y={146} className="chip-name">
          Rajeet
        </text>
        <text x={200} y={174} className="chip-name">
          Ash
        </text>
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={232 + i * 12} cy={186} r={3.2} className="led" style={{ animationDelay: `${0.85 + i * 0.1}s` }} />
        ))}
      </svg>
      <p className="boot">
        <span className="boot-a">Powering up</span>
        <span className="boot-b">Ready</span>
      </p>
    </div>
  )
}
