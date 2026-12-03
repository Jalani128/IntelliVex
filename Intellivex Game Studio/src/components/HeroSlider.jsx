import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from './Button'
import { hasFinePointer, prefersReducedMotion } from '../lib/motion'

const INTERVAL = 6000

/* Copy placement inside the 1276px content box, from the three Figma frames:
   slide 1 flush right (x=999), slide 2 at x=125, slide 3 at x=443 and lower. */
const ALIGN = {
  right: 'lg:ml-auto lg:w-[360px]',
  left: 'lg:ml-[43px] lg:w-[360px]',
  center: 'lg:ml-[361px] lg:mt-[150px]',
}

/**
 * Copy on the active slide rises in line by line (eyebrow, the three lines, text, buttons),
 * 110ms apart after the crossfade starts; leaving slides drop it at once.
 */
const enter = (active, step) => ({
  className: `transition-[opacity,translate] duration-700 ease-[var(--ease-out-soft)] motion-reduce:translate-y-0 ${active ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'}`,
  style: { transitionDelay: active ? `${200 + step * 110}ms` : '0ms' },
})

export default function HeroSlider({ slides, page }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  // With a mouse, the artwork drifts up to 14px against the pointer and the characters lean toward
  // it by depth. One rAF loop eases toward the pointer (frame-rate independent), so fast moves glide
  // instead of restarting a CSS transition on every event; it stops once settled.
  const section = useRef(null)
  const frame = useRef(0)
  const target = useRef({ x: 0, y: 0 })
  const current = useRef({ x: 0, y: 0 })
  const last = useRef(0)
  const tick = (now) => {
    const dt = Math.min(64, now - (last.current || now))
    last.current = now
    const t = target.current
    const c = current.current
    const k = 1 - Math.exp(-dt / 140)
    c.x += (t.x - c.x) * k
    c.y += (t.y - c.y) * k
    const settled = Math.abs(t.x - c.x) < 0.05 && Math.abs(t.y - c.y) < 0.05
    if (settled) Object.assign(c, t)
    const root = section.current
    if (root) {
      root.querySelectorAll('.hero-art').forEach((el) => (el.style.translate = `${c.x.toFixed(2)}px ${c.y.toFixed(2)}px`))
      root.querySelectorAll('[data-depth]').forEach((el) => {
        const d = Number(el.dataset.depth)
        el.style.translate = `${(-c.x * d).toFixed(2)}px ${(-c.y * d * 0.5).toFixed(2)}px`
      })
    }
    frame.current = settled ? 0 : requestAnimationFrame(tick)
  }
  const moveTo = (x, y) => {
    target.current = { x, y }
    if (!frame.current) { last.current = 0; frame.current = requestAnimationFrame(tick) }
  }
  const onPointerMove = (e) => {
    if (!hasFinePointer() || prefersReducedMotion()) return
    const r = section.current?.getBoundingClientRect()
    if (!r) return
    moveTo(((e.clientX - r.left) / r.width - 0.5) * -28, ((e.clientY - r.top) / r.height - 0.5) * -28)
  }
  const onPointerLeave = () => moveTo(0, 0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (paused || reduce || slides.length < 2) return
    const id = setTimeout(() => setIndex((i) => (i + 1) % slides.length), INTERVAL)
    return () => clearTimeout(id)
  }, [index, paused, slides.length])

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      ref={section}
      className="relative isolate -mt-[79px] h-[640px] overflow-hidden sm:h-[716px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { setPaused(false); onPointerLeave() }}
      onPointerMove={onPointerMove}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((slide, i) => {
        const active = i === index
        return (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            aria-hidden={!active}
            inert={active ? undefined : ''}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${active ? 'z-10 opacity-100' : 'z-0 opacity-0'}`}
          >
            {/* Artwork fades into the page at the bottom (Figma mask: solid to 81%, gone by 97%). */}
            {/* Drawn 16px past each edge so the pointer drift never shows a gap. */}
            <div className="hero-art absolute -inset-4">
              <img
                src={slide.image}
                alt=""
                fetchpriority={i === 0 ? 'high' : 'low'}
                className={`absolute inset-0 size-full object-cover transition-transform duration-[7000ms] ease-out [mask-image:linear-gradient(to_bottom,#000_81%,transparent_97%)] ${active ? 'scale-100' : 'scale-105'} ${
                  slide.characters ? 'object-center' : slide.align === 'left' ? 'object-[70%_50%]' : slide.align === 'right' ? 'object-[30%_50%]' : 'object-center'
                }`}
              />
            </div>
            {slide.characters && <CharacterStage characters={slide.characters} active={active} href={slide.href} />}
            {/* Keeps the copy readable on small screens, where it sits over the art. */}
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-transparent lg:hidden" />

            {/* The copy layer spans the slide; only the copy itself takes clicks, so a character behind it can be clicked. */}
            <div className="pointer-events-none relative flex h-full items-end pb-24 lg:items-center lg:pb-0">
              <div className="container-studio">
                <div className={`pointer-events-auto ${ALIGN[slide.align]}`}>
                  <p style={enter(active, 0).style} className={`${enter(active, 0).className} font-display text-[14px] tracking-[0.14em] uppercase sm:text-[16px]`}>{slide.eyebrow}</p>
                  {i === 0 ? <h1 className="sr-only">IntelliVex Studios</h1> : null}
                  {slide.title ? (
                    <p className="hero-title mt-2 font-display text-[36px] leading-[1.02] font-extrabold tracking-[0.08em] uppercase sm:text-[52px]">
                      <span style={enter(active, 1).style} className={`${enter(active, 1).className} text-neon block`}>{slide.title}</span>
                    </p>
                  ) : (
                    <p className="hero-title mt-2 font-display text-[32px] leading-[1.02] font-extrabold tracking-[0.14em] uppercase sm:text-[42px]">
                      <span style={enter(active, 1).style} className={`${enter(active, 1).className} block`}>{slide.lines[0]}</span>
                      <span style={enter(active, 2).style} className={`${enter(active, 2).className} text-neon block`}>{slide.lines[1]}</span>
                      <span style={enter(active, 3).style} className={`${enter(active, 3).className} text-neon block`}>{slide.lines[2]}</span>
                    </p>
                  )}
                  {slide.text && (
                    <p style={enter(active, 4).style} className={`${enter(active, 4).className} mt-4 max-w-[355px] font-display text-[15px] leading-[1.5] text-mist`}>{slide.text}</p>
                  )}
                  <div style={enter(active, 5).style} className={`${enter(active, 5).className} mt-6 flex gap-4 ${slide.align === 'center' ? 'flex-wrap' : 'flex-col items-start'}`}>
                    {slide.href
                      ? <Button to={slide.href}>View game</Button>
                      : <Button href="#featured-games">{page?.text('hero_demo_button', 'Watch demo') ?? 'Watch demo'}</Button>}
                    <Button to="/games">{page?.text('hero_games_button', 'Explore our games') ?? 'Explore our games'}</Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      })}

      {/* Slide dots */}
      <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 gap-2.5">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show slide ${i + 1}`}
            aria-current={i === index}
            className="grid h-6 place-items-center"
          >
            <span className={`block h-1.5 rounded-full transition-all duration-500 ${i === index ? 'w-8 bg-cyan shadow-[0_0_12px_#07f9fb]' : 'w-3 bg-white/40 hover:bg-white/70'}`} />
          </button>
        ))}
      </div>
    </section>
  )
}

// Entrances glide in on a long expo-out; exits leave quickly so the next slide owns the motion.
const IN = 'duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
const OUT = 'duration-500 ease-[cubic-bezier(0.7,0,0.84,0)]'

/**
 * Cutout characters over a slowly turning neon ring: each glides in from its side (450ms, then
 * 160ms apart) as its slide becomes active, bobs while shown, and drifts with the pointer by depth.
 * With `href`, clicking a character opens its game (the copy's "View game" button is the
 * keyboard and screen-reader route, so the character link stays out of the tab order).
 */
function CharacterStage({ characters, active, href }) {
  return (
    <>
      <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-r from-ink/70 via-ink/20 to-transparent lg:block" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[79px] bottom-[40%] max-lg:opacity-55 lg:bottom-0 lg:left-auto lg:w-[60%] lg:[mask-image:linear-gradient(to_bottom,#000_86%,transparent_99%)]">
        <div className={`absolute top-1/2 left-1/2 aspect-square w-[min(92%,600px)] -translate-x-1/2 -translate-y-1/2 transition-[opacity,scale,rotate] will-change-[opacity,scale,rotate] ${active ? `${IN} scale-100 rotate-0 opacity-100 delay-200` : `${OUT} scale-75 -rotate-45 opacity-0`}`}>
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(7,249,251,0.26),rgba(3,105,250,0.12)_45%,transparent_68%)]" />
          <svg viewBox="0 0 200 200" className="hero-ring absolute inset-0 size-full">
            <circle cx="100" cy="100" r="97" fill="none" stroke="#07f9fb" strokeOpacity="0.55" strokeWidth="0.6" strokeDasharray="1.5 5" />
            <circle cx="100" cy="100" r="90" fill="none" stroke="#07f9fb" strokeOpacity="0.2" strokeWidth="0.4" />
          </svg>
          <svg viewBox="0 0 200 200" className="hero-ring-reverse absolute inset-[9%] size-[82%]">
            <circle cx="100" cy="100" r="96" fill="none" stroke="#0369fa" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" strokeDasharray="70 40 18 40" />
          </svg>
        </div>

        {characters.map((c, n) => {
          const bob = { animationDelay: `${-n * 2.4}s`, '--float': `${c.float ?? 12}px` }
          const paused = active ? '' : '[animation-play-state:paused]'
          return (
            <div key={n} className="absolute" style={c.box}>
              <div
                style={{ transitionDelay: active ? `${450 + n * 160}ms` : '0ms' }}
                className={`relative h-full transition-[opacity,translate,scale] will-change-[opacity,translate,scale] motion-reduce:translate-x-0 motion-reduce:scale-100 ${
                  active ? `${IN} translate-x-0 scale-100 opacity-100` : `${OUT} ${c.from === 'left' ? '-translate-x-[45%]' : 'translate-x-[45%]'} scale-[0.94] opacity-0`
                }`}
              >
                <div data-depth={c.depth} className="relative h-full will-change-[translate]">
                  {/* Contact shadow: a soft gradient, not a filter, that tightens as the figure rises. */}
                  {c.ground && <span aria-hidden style={bob} className={`hero-shadow absolute -bottom-[3%] left-[12%] h-[7%] w-[76%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(0,0,0,0.6),transparent)] ${paused}`} />}
                  <CharacterLink href={href} className={c.box.width ? 'w-full' : 'h-full'}>
                    <img
                      src={c.src}
                      alt=""
                      decoding="async"
                      style={bob}
                      className={`hero-float relative ${c.box.width ? 'w-full' : 'h-full w-auto max-w-none'} ${paused}`}
                    />
                  </CharacterLink>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

/** Wraps a hero character in a link to its game; the character grows a little on hover. */
function CharacterLink({ href, className, children }) {
  if (!href) return children
  return (
    <Link
      to={href}
      tabIndex={-1}
      draggable={false}
      className={`pointer-events-auto relative block cursor-pointer transition-[scale] duration-500 ease-[var(--ease-out-soft)] hover:scale-[1.03] motion-reduce:transition-none ${className}`}
    >
      {children}
    </Link>
  )
}
