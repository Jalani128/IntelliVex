/**
 * Scroll reveal for any element marked `data-reveal` (optionally `="fade"` or `="zoom"`,
 * with `--reveal-delay` for a stagger). Elements get `data-revealed` once on screen and
 * styles/motion.css animates them in. Content added later (after data loads, on a new
 * page) is picked up by the MutationObserver. Without IntersectionObserver nothing is
 * hidden, so content never stays invisible.
 */
export function startReveal() {
  if (!('IntersectionObserver' in window) || !('MutationObserver' in window)) return
  document.documentElement.classList.add('reveal-ready')

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-revealed', '')
        io.unobserve(entry.target)
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  )

  const watch = (node) => {
    if (node.nodeType !== 1) return
    if (node.matches('[data-reveal]:not([data-revealed])')) io.observe(node)
    node.querySelectorAll('[data-reveal]:not([data-revealed])').forEach((el) => io.observe(el))
  }

  watch(document.body)
  new MutationObserver((mutations) => mutations.forEach((m) => m.addedNodes.forEach(watch))).observe(document.body, {
    childList: true,
    subtree: true,
  })
}
