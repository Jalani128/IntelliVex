import { Children, useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/motion'

const RISE = 550 // the stack rises into the first slot
const GAP = 140 // between cards leaving the stack
const SLIDE = 850 // each card's slide to its own slot
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
const BOUNCE = 'cubic-bezier(0.34, 1.36, 0.64, 1)'

/** Groups list items into visual rows by their top edge. */
function rows(items) {
  const byTop = new Map()
  for (const el of items) {
    const top = Math.round(el.getBoundingClientRect().top + window.scrollY)
    const key = [...byTop.keys()].find((t) => Math.abs(t - top) < 8) ?? top
    byTop.set(key, [...(byTop.get(key) ?? []), el])
  }
  return [...byTop.values()]
}

/**
 * Deals one row: its cards rise together as a fanned stack in the first slot, then slide out
 * to their own slots one by one and land with a small bounce. Later cards sit under earlier ones.
 */
function deal(row) {
  const first = row[0].getBoundingClientRect()
  return row.map((el, k) => {
    const r = el.getBoundingClientRect()
    const dx = first.left - r.left
    const tilt = k === 0 ? 0 : (k % 2 ? -1 : 1) * (3 + k)
    const stacked = `translate(${dx}px, ${-k * 6}px) rotate(${tilt}deg) scale(0.96)`
    const hold = RISE + k * GAP
    const total = hold + SLIDE
    el.style.zIndex = String(row.length - k)
    const anim = el.animate(
      [
        { offset: 0, opacity: 0, transform: `translate(${dx}px, 80px) rotate(${tilt}deg) scale(0.9)`, easing: EASE_OUT },
        { offset: RISE / total, opacity: 1, transform: stacked, easing: 'linear' },
        { offset: hold / total, opacity: 1, transform: stacked, easing: BOUNCE },
        { offset: 1, opacity: 1, transform: 'none' },
      ],
      { duration: total, fill: 'backwards' },
    )
    anim.finished.then(() => (el.style.zIndex = ''), () => {})
    return anim
  })
}

/**
 * Grid list for game cards: each row deals itself out of a stack when it scrolls into view.
 * Children are the `<li>` items. Without motion support, or with reduced motion, cards just show.
 */
export default function DealList({ className, children }) {
  const ref = useRef(null)
  const count = Children.count(children)

  useEffect(() => {
    const ul = ref.current
    if (!ul || !('IntersectionObserver' in window) || !ul.animate || prefersReducedMotion()) return
    const groups = rows([...ul.children])
    const anims = []
    groups.forEach((row) => row.forEach((el) => el.classList.add('deal-pending')))

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const row = groups.find((g) => g[0] === entry.target)
        io.unobserve(entry.target)
        anims.push(...deal(row))
        row.forEach((el) => el.classList.remove('deal-pending'))
      }
    }, { rootMargin: '0px 0px -12% 0px' })
    groups.forEach((row) => io.observe(row[0]))

    return () => {
      io.disconnect()
      anims.forEach((a) => a.cancel())
      groups.flat().forEach((el) => { el.classList.remove('deal-pending'); el.style.zIndex = '' })
    }
  }, [count])

  return <ul ref={ref} className={className}>{children}</ul>
}
