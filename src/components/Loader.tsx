'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, stagger } from 'motion'
import CountUp from './reactbits/CountUp'

// The entry sequence, told as code: an editor types out a small module describing Rajeet, a
// terminal builds it (his real projects compile one by one, a warning gets fixed), and the
// output renders the page: the name string in the code moves up and becomes the hero title.
// It plays once per browser session: a small script in layout.tsx marks later loads before the
// first paint, so CSS hides this screen and nothing here runs.
// When it plays, it runs for at least MIN_MS and waits for the page (fonts and assets) to be ready,
// so a fast connection doesn't cut it short. Any click or key skips to the handoff.
// With reduced motion everything shows at once and the screen fades.

export const LOADER_DONE = 'portfolio:loader-done'

// Set once the loader has finished, so anything that mounts later can check it instead of
// waiting for an event that already fired.
export const loaderState = { done: false }

// Also read by the inline script in layout.tsx.
const SEEN_KEY = 'portfolio:intro-seen'

const MIN_MS = 3200
const MAX_WAIT_MS = 6500

// Strong curves from the house set: ease-out for entering, ease-in-out for moving on screen.
const EASE_OUT = [0.23, 1, 0.32, 1] as const
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const

type Tok = [string, string?]
// The module, as tokens with a syntax class. 'name' marks the string that becomes the title.
const CODE: Tok[][] = [
  [['export ', 'kw'], ['const ', 'kw'], ['rajeet', 'id'], [' = {', 'p']],
  [['  name', 'key'], [': ', 'p'], ['"', 'str'], ['Rajeet Ash', 'name'], ['"', 'str'], [',', 'p']],
  [['  role', 'key'], [': ', 'p'], ['"Robotics & AI Engineer"', 'str'], [',', 'p']],
  [['  stack', 'key'], [': [', 'p'], ['"Kotlin"', 'str'], [', ', 'p'], ['"TypeScript"', 'str'], [', ', 'p'], ['"Python"', 'str'], ['],', 'p']],
  [['  ships', 'key'], [': [', 'p'], ['"juke"', 'str'], [', ', 'p'], ['"thermis"', 'str'], [', ', 'p'], ['"intentfence"', 'str'], ['],', 'p']],
  [['}', 'p']],
]
const lineText = (l: Tok[]) => l.map((t) => t[0]).join('')
const indentOf = (s: string) => s.length - s.trimStart().length

// Build log, after the command is typed: [text, status, at seconds from the start].
// Gaps shrink as the build picks up speed.
const LOG: [string, 'run' | 'ok' | 'warn', number][] = [
  ['compiling 3 modules', 'run', 2.05],
  ['juke         android/kotlin', 'ok', 2.3],
  ['thermis      geo-ai/typescript', 'ok', 2.5],
  ['intentfence  agent-security/python', 'ok', 2.66],
  ["'sleep' is declared but never used", 'warn', 2.78],
]
const WARN_FIXED_AT = 3.0
const COMMAND = 'npm run build'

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
  const [pct, setPct] = useState(0)
  const [fixed, setFixed] = useState(false)
  const [doneIn, setDoneIn] = useState<string | null>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    if (document.documentElement.hasAttribute('data-intro-seen')) {
      loaderState.done = true
      window.dispatchEvent(new Event(LOADER_DONE))
      setGone(true)
      return
    }
    // Scripts are running, so the CSS safety net that hides the screen on its own isn't needed.
    el.style.animation = 'none'

    const t0 = performance.now()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const q = <T extends Element>(s: string) => Array.from(el.querySelectorAll<T>(s))
    const h1 = document.querySelector<HTMLElement>('.hero h1')
    const rest = Array.from(document.querySelectorAll<HTMLElement>('[data-enter]')).filter((h) => h !== h1)
    const header = document.querySelector<HTMLElement>('.top')
    const caret = el.querySelector<HTMLElement>('.ld-src .ld-caret')
    const termCaret = el.querySelector<HTMLElement>('.ld-prompt .ld-caret')
    const running: { stop: () => void; complete: () => void }[] = []
    const timers: number[] = []
    let skipped = false
    let cancelled = false
    let typing = true
    let skipNow: () => void = () => {}
    const skipSignal = new Promise<void>((r) => (skipNow = r))
    const at = (s: number, fn: () => void) => timers.push(window.setTimeout(fn, s * 1000))

    const finish = () => {
      if (cancelled) return
      loaderState.done = true
      try {
        sessionStorage.setItem(SEEN_KEY, '1')
      } catch {
        // Storage can be blocked; the intro then simply plays again next time.
      }
      window.dispatchEvent(new Event(LOADER_DONE))
    }

    // The page waits under the screen in its starting pose.
    if (!reduce) {
      ;[h1, ...rest].forEach((h) => {
        if (!h) return
        h.style.opacity = '0'
        h.style.transform = `translateY(${Number(h.dataset.enter || 0)}px)`
      })
      if (header) header.style.opacity = '0'
    }

    // Typing: a line is revealed one character at a time by clipping it, and the caret steps
    // along with it. No text is inserted while it runs, so nothing reflows.
    const reveal = (line: HTMLElement, n: number, len: number) => {
      line.style.clipPath = n >= len ? 'none' : `inset(0 ${len - n}ch 0 0)`
    }
    const placeCaret = (row: number, col: number, term = false) => {
      const c = term ? termCaret : caret
      if (!c || !typing) return
      if (term && caret) {
        caret.style.visibility = 'hidden'
        c.style.visibility = 'visible'
      }
      c.style.transform = `translate(${col}ch, ${row * 1.7}em)`
    }
    const type = (line: HTMLElement, row: number, from: number, len: number, start: number, cps: number, term = false) => {
      const dur = (len - from) / cps
      at(start, () => {
        placeCaret(row, from, term)
        running.push(
          animate(from, len, {
            duration: dur,
            ease: 'linear',
            onUpdate: (v) => {
              const n = Math.floor(v)
              reveal(line, n, len)
              placeCaret(row, n, term)
            },
          }),
        )
      })
      return start + dur
    }

    const showAll = () => {
      q<HTMLElement>('.ld-ln, .ld-cmd').forEach((l) => (l.style.clipPath = 'none'))
      q<HTMLElement>('.ld-log li').forEach((l) => {
        l.style.opacity = '1'
        l.style.transform = 'none'
      })
      setPct(100)
      setFixed(true)
    }

    const play = () => {
      if (reduce) {
        showAll()
        el.classList.add('still')
        return
      }
      // The window settles in.
      running.push(
        animate('.ld-win', { opacity: [0, 1], transform: ['translateY(10px) scale(0.97)', 'translateY(0px) scale(1)'] }, { duration: 0.5, ease: EASE_OUT }),
      )
      // Lead: the module types out. The name line goes at reading pace, the rest quicker.
      const lines = q<HTMLElement>('.ld-ln')
      let t = 0.4
      lines.forEach((line, row) => {
        const text = lineText(CODE[row])
        const from = indentOf(text)
        reveal(line, from, text.length)
        t = type(line, row, from, text.length, t, row === 1 ? 45 : 110) + 0.06
      })
      // Support: the terminal runs the build.
      const cmd = el.querySelector<HTMLElement>('.ld-cmd')
      if (cmd) {
        reveal(cmd, 0, COMMAND.length)
        type(cmd, 0, 0, COMMAND.length, Math.min(t + 0.05, 1.8), 70, true)
      }
      const items = q<HTMLElement>('.ld-log li')
      LOG.forEach(([, , when], i) =>
        at(when, () => {
          running.push(animate(items[i], { opacity: [0, 1], transform: ['translateY(4px)', 'translateY(0px)'] }, { duration: 0.25, ease: EASE_OUT }))
          if (i === 0 && termCaret) termCaret.style.visibility = 'hidden'
          setPct(Math.round(((i + 1) / LOG.length) * 90))
        }),
      )
      at(WARN_FIXED_AT, () => {
        setFixed(true)
        setPct(96)
      })
    }

    const handoff = async () => {
      const secs = ((performance.now() - t0) / 1000).toFixed(1)
      setDoneIn(secs)
      if (reduce) {
        await wait(skipped ? 0 : 350)
        await animate(el, { opacity: 0 }, { duration: 0.25, ease: 'easeOut' }).finished
        if (!cancelled) setGone(true)
        finish()
        return
      }
      typing = false
      running.forEach((a) => a.complete())
      timers.forEach((t) => window.clearTimeout(t))
      showAll()
      ;[caret, termCaret].forEach((c) => c && (c.style.visibility = 'hidden'))
      // Hold on the finished build for a beat, so "ready" registers.
      await wait(skipped ? 60 : 420)
      if (cancelled) return

      // Render: the name string in the code becomes the hero title. Measure where the title
      // will rest, start it over the string at the string's size, and move it home.
      const str = el.querySelector<HTMLElement>('.t-name')
      if (h1 && str) {
        const s = str.getBoundingClientRect()
        h1.style.transform = 'none'
        const h = h1.getBoundingClientRect()
        const fsH = parseFloat(getComputedStyle(h1).fontSize)
        const fsS = parseFloat(getComputedStyle(str).fontSize)
        const k = (fsS / fsH) * 1.15
        const from = `translate(${s.left - h.left}px, ${s.top - h.top - fsS * 0.2}px) scale(${k})`
        h1.style.transformOrigin = '0 0'
        h1.style.position = 'relative'
        h1.style.zIndex = '101'
        h1.style.transform = from
        animate(str, { opacity: 0 }, { duration: 0.18, ease: 'easeOut' })
        // A short blur bridges the change from code type to the display face.
        animate(h1, { opacity: [0, 1], filter: ['blur(4px)', 'blur(0px)'] }, { duration: 0.3, delay: 0.08, ease: 'easeOut' })
        animate(h1, { transform: [from, 'translate(0px, 0px) scale(1)'] }, { duration: 0.85, ease: EASE_IN_OUT }).finished.then(() => requestAnimationFrame(() => {
          h1.style.transform = ''
          h1.style.transformOrigin = ''
          h1.style.position = ''
          h1.style.zIndex = ''
          h1.style.filter = ''
        }))
      }
      // The editor steps back and the screen clears while the title travels.
      animate('.ld-win', { opacity: 0, transform: 'scale(0.98)' }, { duration: 0.25, ease: EASE_OUT })
      const clear = animate(el, { opacity: 0 }, { duration: 0.5, delay: 0.15, ease: 'easeOut' })
      if (header) animate(header, { opacity: 1 }, { duration: 0.5, delay: 0.45, ease: 'easeOut' })
      animate(
        rest,
        { opacity: 1, transform: 'translateY(0px)' },
        { duration: 0.6, ease: EASE_OUT, delay: stagger(0.09, { startDelay: 0.55, ease: 'easeOut' }) },
      )
      // The arm unfolds as the title lands.
      window.setTimeout(finish, 650)
      await clear.finished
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
      ;[h1, ...rest].forEach((h) => {
        if (!h) return
        h.style.opacity = ''
        h.style.transform = ''
      })
      if (header) header.style.opacity = ''
    }
  }, [])

  if (gone) return null

  return (
    <div ref={root} className="loader" aria-hidden="true">
      <div className="ld-win">
        <div className="ld-titlebar">
          <span className="ld-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="ld-tab">rajeet.ts</span>
          <span className="ld-path">~/portfolio</span>
        </div>
        <div className="ld-code">
          <ol className="ld-gutter">
            {CODE.map((_, i) => (
              <li key={i}>{i + 1}</li>
            ))}
          </ol>
          <div className="ld-src">
            {CODE.map((line, i) => (
              <span key={i} className="ld-ln">
                {line.map(([text, cls], j) => (
                  <span key={j} className={cls ? `t-${cls}` : undefined}>
                    {text}
                  </span>
                ))}
              </span>
            ))}
            <span className="ld-caret" />
          </div>
        </div>
        <div className="ld-term">
          <p className="ld-prompt">
            <span className="t-p">$ </span>
            <span className="ld-cmd-wrap">
              <span className="ld-cmd">{COMMAND}</span>
              <span className="ld-caret" />
            </span>
          </p>
          <ul className="ld-log">
            {LOG.map(([text, kind], i) => {
              const k = kind === 'warn' && fixed ? 'ok' : kind
              return (
                <li key={i} className={`log-${k}`}>
                  <span className="ld-mark">{k === 'ok' ? '✓' : k === 'warn' ? '!' : '›'}</span>
                  <span className="ld-msg">{kind === 'warn' ? (fixed ? 'removed unused sleep()' : text) : text}</span>
                  {kind === 'run' && (
                    <span className="ld-prog">
                      <span className="ld-prog-track">
                        <span className="ld-prog-fill" style={{ transform: `scaleX(${pct / 100})` }} />
                      </span>
                      <CountUp className="ld-pct" to={pct} suffix="%" duration={0.4} trigger="load" />
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
          <p className={doneIn ? 'ld-done on' : 'ld-done'}>
            <span className="ld-mark">✓</span>
            <span className="ld-msg">{doneIn ? `ready in ${doneIn}s` : 'ready'}</span>
          </p>
        </div>
      </div>
    </div>
  )
}
