import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import CarouselArrow from './CarouselArrow'
import SlantGameCard from './SlantGameCard'
import { prefersReducedMotion } from '../lib/motion'

const SHRINK = 0.045 // scale lost per slot away from the centre card
const AUTOPLAY = 3000 // ms on each card before the next one slides in

// Deal on first reveal: the visible cards rise as a fanned stack in the centre slot, then
// slide out to both sides, nearest first, landing with a small bounce.
const RISE = 550
const GAP = 140
const SLIDE = 850
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
const BOUNCE = 'cubic-bezier(0.34, 1.36, 0.64, 1)'

const mod = (a, n) => ((a % n) + n) % n
const scaleAt = (d) => Math.max(0.6, 1 - d * SHRINK)

/** How far a card `off` slots from the centre moves inward so shrunken cards still interlock. */
function pull(off, step) {
  const d = Math.abs(off)
  let centre = 0
  for (let j = 0; j < d; j++) centre += (step * (scaleAt(j) + scaleAt(j + 1))) / 2
  return Math.sign(off) * (centre - d * step)
}

/**
 * Card size follows the viewport so five cards show whole (the centre one and two each side):
 * 200–380px wide, 1.65× as tall, overlapping by 16%. Phones show fewer, at the 200px minimum.
 */
function measure() {
  const vw = window.innerWidth
  const w = Math.round(Math.min(380, Math.max(200, vw / 4.3)))
  return { vw, w, h: Math.round(w * 1.65), step: Math.round(w * 0.84) }
}

function Slide({ game, idx, offset, dims, focusable, onFocus, register }) {
  const d = Math.abs(offset)
  return (
    <div ref={(el) => register(idx, el)} className="absolute top-0" style={{ left: idx * dims.step, width: dims.w, height: dims.h, zIndex: 50 - d }}>
      <div
        className="size-full transition-[scale,translate] duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none"
        style={{ scale: String(scaleAt(d)), translate: `${pull(offset, dims.step)}px 0` }}
      >
        {/* Side cards sit a little darker; hover or the centre slot brings them up. */}
        <SlantGameCard
          game={game}
          muted={d !== 0}
          className="size-full"
          tabIndex={focusable ? 0 : -1}
          aria-hidden={focusable ? undefined : true}
          onFocus={onFocus}
        />
      </div>
    </div>
  )
}

/**
 * Looping carousel of slanted game cards (after riotgames.com): the centre card is full size and
 * the rest shrink and dim with distance. Arrows, drag and swipe move it; Tab walks one copy of
 * each game and centres the focused card. Cards tilt toward the pointer on hover.
 */
export default function GameCarousel({ games }) {
  const n = games.length
  const half = Math.floor((n - 1) / 2)
  const [dims, setDims] = useState(measure)
  // `anchor` is the first of the n cards that take focus; only arrows and drag move it,
  // so tabbing through the cards ends after the last one instead of looping forever.
  const [view, setView] = useState({ index: 0, anchor: -half })
  const [pending, setPending] = useState(true)
  // Autoplay waits while the pointer is over the cards, focus is inside, a drag is under way,
  // or the carousel is off screen.
  const [hold, setHold] = useState({ hover: false, focus: false, drag: false, offscreen: true })
  const holdIf = (key, value) => setHold((h) => (h[key] === value ? h : { ...h, [key]: value }))
  const viewport = useRef(null)
  const track = useRef(null)
  const slides = useRef(new Map())
  const drag = useRef(null)
  const dragged = useRef(false)
  const live = useRef({})
  const reach = Math.ceil(dims.vw / 2 / dims.step) + 2
  live.current = { dims, index: view.index, reach }

  useEffect(() => {
    const onResize = () => setDims(measure())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const place = (index, dx = 0, animate = true) => {
    const el = track.current
    if (!el) return
    el.style.transition = animate && !prefersReducedMotion() ? 'transform 750ms var(--ease-out-soft)' : 'none'
    el.style.transform = `translateX(${-index * dims.step - dims.w / 2 + dx}px)`
  }
  useLayoutEffect(() => place(view.index), [view.index, dims]) // eslint-disable-line react-hooks/exhaustive-deps

  // Steps are relative and read the latest state, so quick repeated clicks all count.
  const move = (delta) => setView((v) => ({ index: v.index + delta, anchor: v.index + delta - half }))
  const register = (idx, el) => (el ? slides.current.set(idx, el) : slides.current.delete(idx))

  // Deal the visible cards out of a stack the first time the carousel scrolls into view.
  useEffect(() => {
    const vp = viewport.current
    if (!vp || !('IntersectionObserver' in window) || !vp.animate || prefersReducedMotion()) {
      setPending(false)
      return
    }
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      io.disconnect()
      const { dims: size, index, reach: far } = live.current
      slides.current.forEach((el, idx) => {
        const off = idx - index
        const d = Math.abs(off)
        if (d > far - 2) return
        const tilt = off === 0 ? 0 : Math.sign(off) * (2 + d * 1.5)
        const stacked = `translate(${-off * size.step}px, ${-d * 6}px) rotate(${tilt}deg)`
        const hold = RISE + d * GAP
        const total = hold + SLIDE
        el.animate(
          [
            { offset: 0, opacity: 0, transform: `translate(${-off * size.step}px, 90px) rotate(${tilt}deg) scale(0.9)`, easing: EASE_OUT },
            { offset: RISE / total, opacity: 1, transform: stacked, easing: 'linear' },
            { offset: hold / total, opacity: 1, transform: stacked, easing: BOUNCE },
            { offset: 1, opacity: 1, transform: 'none' },
          ],
          { duration: total, fill: 'backwards' },
        )
      })
      setPending(false)
    }, { rootMargin: '0px 0px -15% 0px' })
    io.observe(vp)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const vp = viewport.current
    if (!vp || !('IntersectionObserver' in window)) return holdIf('offscreen', false)
    const io = new IntersectionObserver(([entry]) => holdIf('offscreen', !entry.isIntersecting))
    io.observe(vp)
    return () => io.disconnect()
  }, [])

  // Next card every 3s, like riotgames.com; any move (arrow, drag, autoplay) restarts the wait.
  const paused = pending || n < 2 || Object.values(hold).some(Boolean)
  useEffect(() => {
    if (paused || prefersReducedMotion()) return
    const id = setTimeout(() => move(1), AUTOPLAY)
    return () => clearTimeout(id)
  }, [view.index, paused]) // eslint-disable-line react-hooks/exhaustive-deps

  // Drag or swipe sideways; a vertical move is left to the page scroll.
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    drag.current = { x: e.clientX, y: e.clientY, dx: 0, active: false }
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    if (!d.active) {
      if (Math.abs(dx) < 8) return
      if (Math.abs(e.clientY - d.y) > Math.abs(dx)) { drag.current = null; return }
      d.active = true
      holdIf('drag', true)
      try { viewport.current.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
    }
    d.dx = dx
    place(view.index, dx, false)
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (!d?.active) return
    holdIf('drag', false)
    dragged.current = true
    setTimeout(() => (dragged.current = false), 0)
    let moved = Math.round(-d.dx / dims.step)
    if (!moved && Math.abs(d.dx) > dims.step * 0.18) moved = -Math.sign(d.dx)
    if (moved) move(moved)
    else place(view.index)
  }

  if (!n) return null

  const lo = Math.min(view.index - reach, view.anchor)
  const hi = Math.max(view.index + reach, view.anchor + n - 1)
  const ids = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k)

  return (
    <div className="mt-12 lg:mt-[72px]">
      <div
        ref={viewport}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured games"
        className="relative cursor-grab touch-pan-y overflow-x-clip select-none active:cursor-grabbing"
        style={{ height: dims.h }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerEnter={(e) => e.pointerType === 'mouse' && holdIf('hover', true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && holdIf('hover', false)}
        onFocus={(e) => e.target.matches(':focus-visible') && holdIf('focus', true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && holdIf('focus', false)}
        onClickCapture={(e) => dragged.current && e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') move(-1)
          if (e.key === 'ArrowRight') move(1)
        }}
      >
        <div ref={track} className={`absolute inset-y-0 left-1/2 ${pending ? 'opacity-0' : ''}`}>
          {ids.map((idx) => (
            <Slide
              key={idx}
              idx={idx}
              game={games[mod(idx, n)]}
              offset={idx - view.index}
              dims={dims}
              focusable={idx >= view.anchor && idx < view.anchor + n}
              // Only keyboard focus centres a card: a mouse press focuses too, and moving the card
              // then would pull it out from under the pointer so the click never opened it.
              onFocus={(e) => e.target.matches(':focus-visible') && setView((v) => ({ ...v, index: idx }))}
              register={register}
            />
          ))}
        </div>
      </div>

      <div className="mt-8 flex items-center justify-center gap-6">
        <CarouselArrow direction="prev" label="Previous game" onClick={() => move(-1)} />
        <p className="min-w-[60px] text-center font-display text-[14px] tracking-[0.14em] text-mist tabular-nums" aria-live="polite">
          {String(mod(view.index, n) + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
        </p>
        <CarouselArrow direction="next" label="Next game" onClick={() => move(1)} />
      </div>
    </div>
  )
}
