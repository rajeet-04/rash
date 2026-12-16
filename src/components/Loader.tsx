'use client'

import { useEffect, useState } from 'react'

// The loading screen from the first version of the site, redrawn in the new colours.
// It runs once per visit for about two and a half seconds, and any click or key skips it.
// The steps and the progress bar are pure CSS, so the server and the browser render the
// same markup and the overlay still clears itself if scripts never run.

const steps = [
  { label: 'Initializing core systems...', detail: 'Setting up runtime environment' },
  { label: 'Loading framework modules...', detail: 'React, Next.js, TypeScript' },
  { label: 'Compiling components...', detail: 'Hero, Work, Experience, Contact' },
  { label: 'Applying theme...', detail: 'Circuit green and gold' },
  { label: 'Calibrating the arm...', detail: 'Shoulder and elbow zeroed' },
  { label: 'Portfolio ready!', detail: "Welcome to MEEK's portfolio" },
]

export const LOADER_DONE = 'portfolio:loader-done'
const SEEN_KEY = 'portfolio-loader-seen'

export default function Loader() {
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const finish = () => {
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
    const timer = window.setTimeout(finish, 2900)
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
      <div className="loader-inner">
        <div className="loader-logo">
          {'MEEK'.split('').map((c, i) => (
            <span key={i} style={{ animationDelay: `${0.15 + i * 0.08}s` }}>
              {c}
            </span>
          ))}
        </div>

        <div className="term">
          <div className="term-bar">
            <span className="term-dots">
              <i />
              <i />
              <i />
            </span>
            <span>portfolio.rajeet.in</span>
          </div>
          <div className="term-body">
            <p>
              <span className="prompt">rajeet@portfolio:~$</span> <span className="cmd">npm run dev</span>
            </p>
            <div className="term-steps">
              {steps.map((s, i) => (
                <div key={s.label} className="term-step" style={{ animationDelay: `${0.8 + i * 0.26}s` }}>
                  <span className="term-label">
                    <span className="term-arrow">▶</span> {s.label}
                  </span>
                  <span className="term-detail">{s.detail}</span>
                </div>
              ))}
            </div>
            <p>
              <span className="prompt">rajeet@portfolio:~$</span> <span className="caret" />
            </p>
          </div>
        </div>

        <div className="loader-bar">
          <span />
        </div>
        <p className="loader-skip">Press any key or tap to skip</p>
      </div>
    </div>
  )
}
