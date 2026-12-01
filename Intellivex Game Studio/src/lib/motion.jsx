import { useEffect, useRef, useState } from 'react'

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** Mouse or trackpad; touch screens fire hover on tap, so pointer effects stay off there. */
export const hasFinePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

/**
 * Counts a stat like "10+" or "06+" up from zero the first time it scrolls into view,
 * keeping the zero padding and suffix. Values without a leading number ("Global") show as is.
 * Screen readers get the final value only.
 */
export function CountUp({ value, duration = 1400 }) {
  const ref = useRef(null)
  const match = /^(\d+)(.*)$/.exec(String(value ?? ''))
  const [shown, setShown] = useState(value)

  useEffect(() => {
    const node = ref.current
    if (!match || !node || prefersReducedMotion() || !('IntersectionObserver' in window)) return setShown(value)
    const [, digits, suffix] = match
    const target = Number(digits)
    const format = (n) => String(n).padStart(digits.length, '0') + suffix
    setShown(format(0))
    let frame
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const start = performance.now()
      const tick = (now) => {
        const t = Math.min((now - start) / duration, 1)
        setShown(format(Math.round(target * (1 - (1 - t) ** 4)))) // quartic ease-out: fast start, gentle landing
        if (t < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, { threshold: 0.6 })
    observer.observe(node)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <span ref={ref} aria-hidden className="tabular-nums">{shown}</span>
      <span className="sr-only">{value}</span>
    </>
  )
}

/**
 * 3D tilt toward the pointer plus a light spot that follows it, for game posters.
 * Returns handlers for the hover target, a ref for the element that tilts and one for the shine layer.
 */
export function useTilt(maxDeg = 6) {
  const card = useRef(null)
  const shine = useRef(null)
  const frame = useRef(0)
  const hovering = useRef(false)
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1)

  const onPointerMove = (e) => {
    if (!card.current || !hasFinePointer() || prefersReducedMotion()) return
    hovering.current = true
    const { clientX, clientY } = e
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const el = card.current
      if (!el || !hovering.current) return // the pointer left before this frame ran
      const r = el.getBoundingClientRect()
      const x = clamp01((clientX - r.left) / r.width)
      const y = clamp01((clientY - r.top) / r.height)
      el.style.transition = 'transform 150ms ease-out'
      el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * maxDeg * 2}deg) rotateY(${(x - 0.5) * maxDeg * 2}deg)`
      if (shine.current) {
        shine.current.style.opacity = '1'
        shine.current.style.background = `radial-gradient(420px circle at ${x * 100}% ${y * 100}%, rgba(7,249,251,0.22), transparent 55%)`
      }
    })
  }

  const onPointerLeave = () => {
    hovering.current = false
    cancelAnimationFrame(frame.current)
    if (card.current) {
      card.current.style.transition = 'transform 600ms var(--ease-out-soft)'
      card.current.style.transform = ''
    }
    if (shine.current) shine.current.style.opacity = '0'
  }

  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  return { card, shine, handlers: { onPointerMove, onPointerLeave } }
}

/**
 * Moves an element with the scroll at `speed` (0.1 = a tenth of the scroll distance,
 * negative moves against it), measured from where it sits in the viewport, never more
 * than `max` px either way. Desktop only.
 */
export function useParallax(speed = 0.1, max = 60) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion() || !window.matchMedia('(min-width: 1024px)').matches) return
    let frame = 0
    let offset = 0
    const update = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      // Measure from the untranslated position, or the offset would feed back into itself.
      const fromCentre = r.top - offset + r.height / 2 - window.innerHeight / 2
      offset = Math.min(Math.max(-fromCentre * speed, -max), max)
      el.style.translate = `0 ${offset.toFixed(1)}px`
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      el.style.translate = ''
    }
  }, [speed, max])
  return ref
}
