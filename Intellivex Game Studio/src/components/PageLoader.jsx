import logo from '../assets/home/logo.png'

/**
 * Shown while a page's CMS data loads, so the built-in content never flashes first:
 * the studio logo breathes under a cyan glow above a thin sweeping bar.
 */
export default function PageLoader() {
  return (
    <div role="status" className="grid min-h-[70vh] place-items-center">
      <div className="flex flex-col items-center gap-6">
        <img src={logo} alt="" aria-hidden className="loader-logo h-[68px] w-auto" />
        <span aria-hidden className="relative block h-[3px] w-40 overflow-hidden rounded-full bg-cyan/15">
          <span className="loader-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-cyan shadow-[0_0_12px_#07f9fb]" />
        </span>
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}
