import platformPc from '../assets/home/platform-pc.png'
import platformMobile from '../assets/home/platform-mobile.png'
import platformConsole from '../assets/home/platform-console.png'

const PLATFORM_ICONS = { pc: platformPc, mobile: platformMobile, console: platformConsole }
const PLATFORM_LABELS = { pc: 'PC', mobile: 'Mobile', console: 'Console' }

/** Platform icons row for a game; the cards themselves are SlantGameCard. */
export function PlatformIcons({ platforms }) {
  return (
    <ul className="flex gap-2.5" aria-label="Platforms">
      {platforms.map((p) => (
        <li key={p}>
          <img src={PLATFORM_ICONS[p]} alt={PLATFORM_LABELS[p]} title={PLATFORM_LABELS[p]} className="size-[22px] object-contain" />
        </li>
      ))}
    </ul>
  )
}
