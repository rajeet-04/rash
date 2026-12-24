'use client'

import { useEffect, useRef, useState } from 'react'
import { LOADER_DONE, loaderState } from './Loader'

// A two-link planar arm that reaches for the pointer, solved with inverse kinematics.
// Coordinates are SVG user units; the base sits near the bottom middle.
const BASE = { x: 210, y: 372 }
const L1 = 150
const L2 = 128
const REST = { x: 330, y: 190 }
const FOLDED = { x: 250, y: 330 }

type Pose = { a1: number; a2: number; ex: number; ey: number; hx: number; hy: number }

// Round drawn numbers so tiny floating-point differences never reach the markup.
const r2 = (v: number) => Math.round(v * 100) / 100

// The folded pose, written out so the server and the browser render identical markup.
// The arm only starts solving for the pointer after it mounts.
const FOLDED_POSE: Pose = { a1: -1.8, a2: 2.75, ex: 175.28, ey: 226.07, hx: 250, hy: 330 }

function solve(rawX: number, rawY: number): Pose {
  // Keep the hand inside the drawing so the arm is never clipped.
  const tx = Math.min(396, Math.max(24, rawX))
  const ty = Math.max(28, rawY)
  let dx = tx - BASE.x
  let dy = ty - BASE.y
  // Keep the target above the base plate.
  if (dy > -12) dy = -12
  let d = Math.hypot(dx, dy)
  const max = L1 + L2 - 0.5
  const min = Math.abs(L1 - L2) + 8
  if (d > max) {
    dx *= max / d
    dy *= max / d
    d = max
  } else if (d < min) {
    dx *= min / d
    dy *= min / d
    d = min
  }
  const cos2 = Math.max(-1, Math.min(1, (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2)))
  const bend = Math.acos(cos2)
  const theta = Math.atan2(dy, dx)
  // Two ways to bend the elbow reach the same point. SVG y points down, so take the one
  // whose elbow sits higher: the arm then always arches up and never dips below its base.
  const pick = (a2: number) => {
    const a1 = theta - Math.atan2(L2 * Math.sin(a2), L1 + L2 * Math.cos(a2))
    return { a1, a2, ex: BASE.x + L1 * Math.cos(a1), ey: BASE.y + L1 * Math.sin(a1) }
  }
  const p1 = pick(bend)
  const p2 = pick(-bend)
  const { a1, a2, ex, ey } = p1.ey <= p2.ey ? p1 : p2
  // The forearm always starts at the elbow, so the links stay joined.
  const hx = ex + L2 * Math.cos(a1 + a2)
  const hy = ey + L2 * Math.sin(a1 + a2)
  return { a1, a2, ex: r2(ex), ey: r2(ey), hx: r2(hx), hy: r2(hy) }
}

const deg = (r: number) => Math.round((r * 180) / Math.PI)

// A link drawn as an outlined bar between two joints, like a mechanism diagram.
// Its length is the fixed link length, never measured from the joints.
function Link({ x, y, angle, len, w }: { x: number; y: number; angle: number; len: number; w: number }) {
  const ang = r2((angle * 180) / Math.PI)
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang})`}>
      <rect x={-w / 2} y={-w / 2} width={len + w} height={w} rx={w / 2} className="arm-link" />
      <line x1={0} y1={0} x2={len} y2={0} className="arm-axis" />
    </g>
  )
}

export default function Arm() {
  const svgRef = useRef<SVGSVGElement>(null)
  const target = useRef({ ...FOLDED })
  const current = useRef({ ...FOLDED })
  const [pose, setPose] = useState<Pose>(FOLDED_POSE)
  const [aim, setAim] = useState<{ x: number; y: number } | null>(null)
  const [grip, setGrip] = useState(false)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const svg = svgRef.current
    if (!svg) return

    const toLocal = (clientX: number, clientY: number) => {
      const r = svg.getBoundingClientRect()
      return {
        x: ((clientX - r.left) / r.width) * 420,
        y: ((clientY - r.top) / r.height) * 400,
      }
    }

    let moved = false
    let visible = true
    let raf = 0

    // Runs only while the arm is on its way somewhere, and stops when it gets there.
    const tick = () => {
      raf = 0
      const c = current.current
      const t = target.current
      const nx = c.x + (t.x - c.x) * 0.12
      const ny = c.y + (t.y - c.y) * 0.12
      if (Math.abs(nx - c.x) <= 0.05 && Math.abs(ny - c.y) <= 0.05) return
      current.current = { x: nx, y: ny }
      setPose(solve(nx, ny))
      raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (!raf && !reduce && visible) raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting
      wake()
    })
    io.observe(svg)

    const onLoaderDone = () => {
      if (!moved) target.current = { ...REST }
      wake()
    }

    // The one moment of unprompted motion: the arm unfolds to its rest pose on load.
    if (reduce) {
      current.current = { ...REST }
      target.current = { ...REST }
      setPose(solve(REST.x, REST.y))
    } else if (!loaderState.done && document.querySelector('.loader')) {
      // Unfold once the loading screen has cleared, so the move is seen.
      // If the pointer has already moved, keep following it instead.
      window.addEventListener(LOADER_DONE, onLoaderDone, { once: true })
    } else {
      target.current = { ...REST }
      wake()
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && e.type === 'pointermove' && !e.isPrimary) return
      if (!visible) return
      moved = true
      const p = toLocal(e.clientX, e.clientY)
      target.current = p
      setAim(p)
      if (reduce) {
        current.current = p
        setPose(solve(p.x, p.y))
      }
      wake()
    }
    let gripTimer = 0
    const onDown = (e: PointerEvent) => {
      onMove(e)
      setGrip(true)
      window.clearTimeout(gripTimer)
      gripTimer = window.setTimeout(() => setGrip(false), 220)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener(LOADER_DONE, onLoaderDone)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.clearTimeout(gripTimer)
    }
  }, [])

  const { a1, a2, ex, ey, hx, hy } = pose
  const wrist = a1 + a2

  return (
    <figure className="arm">
      <svg
        ref={svgRef}
        viewBox="0 0 420 400"
        role="img"
        aria-label="Line drawing of a two-joint robot arm that reaches toward your pointer"
      >
        <circle cx={BASE.x} cy={BASE.y} r={L1 + L2} className="arm-reach" />
        <circle cx={BASE.x} cy={BASE.y} r={Math.abs(L1 - L2) + 8} className="arm-reach" />
        <line x1={20} y1={BASE.y + 18} x2={400} y2={BASE.y + 18} className="arm-ground" />

        {aim && (
          <g className="arm-aim" transform={`translate(${r2(aim.x)} ${r2(aim.y)})`}>
            <line x1={-9} y1={0} x2={9} y2={0} />
            <line x1={0} y1={-9} x2={0} y2={9} />
          </g>
        )}

        <rect x={BASE.x - 42} y={BASE.y + 2} width={84} height={16} rx={3} className="arm-plate" />
        <Link x={BASE.x} y={BASE.y} angle={a1} len={L1} w={26} />
        <Link x={ex} y={ey} angle={wrist} len={L2} w={20} />

        <g transform={`translate(${hx} ${hy}) rotate(${r2((wrist * 180) / Math.PI)})`}>
          <g className={grip ? 'arm-hand closed' : 'arm-hand'}>
            <path d="M 4 -14 L 22 -14 L 22 -6 M 4 14 L 22 14 L 22 6" className="arm-grip" />
            <line x1={4} y1={-14} x2={4} y2={14} className="arm-grip" />
          </g>
        </g>

        <circle cx={BASE.x} cy={BASE.y} r={11} className="arm-joint" />
        <circle cx={ex} cy={ey} r={9} className="arm-joint" />
        <circle cx={hx} cy={hy} r={5} className="arm-tip" />
      </svg>
      <figcaption className="arm-readout" aria-hidden="true">
        <span>shoulder {deg(-Math.atan2(Math.sin(a1), Math.cos(a1)))}°</span>
        <span>elbow {deg(Math.abs(a2))}°</span>
      </figcaption>
    </figure>
  )
}
