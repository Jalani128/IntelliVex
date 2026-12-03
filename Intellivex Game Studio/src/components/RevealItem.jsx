import { useEffect, useRef } from 'react'

/**
 * List item that animates in: cards already on screen when it mounts (first load, or a list
 * re-keyed by a filter or page change) rise in at once in a stagger; cards below the fold
 * wait until they scroll into view. Content stays visible without JavaScript or motion.
 */
export default function RevealItem({ children, index = 0 }) {
  const ref = useRef(null)

  useEffect(() => {
    const node = ref.current
    if (!node || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (node.getBoundingClientRect().top < window.innerHeight) {
      node.classList.add('card-enter')
      return () => node.classList.remove('card-enter')
    }

    node.classList.add('card-reveal-pending')
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        node.classList.remove('card-reveal-pending')
        observer.disconnect()
      }
    }, { threshold: 0.08 })
    observer.observe(node)
    return () => { observer.disconnect(); node.classList.remove('card-reveal-pending') }
  }, [])

  return <li ref={ref} className="card-reveal" style={{ '--reveal-delay': `${(index % 4) * 110}ms` }}>{children}</li>
}
