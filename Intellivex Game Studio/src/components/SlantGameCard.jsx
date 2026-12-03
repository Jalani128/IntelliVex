import { forwardRef } from 'react'
import { Link } from 'react-router-dom'
import { PlatformIcons } from './GameCard'
import { useTilt } from '../lib/motion'

/**
 * Slanted game card (after riotgames.com): the top edge runs from `slant`% to 100% and the
 * bottom edge from 0 to (100 − slant)%, so cards set side by side interlock. It tilts toward
 * the pointer under a moving light spot; `muted` dims it until hovered (carousel side cards).
 * Any other props go to the link.
 */
const SlantGameCard = forwardRef(function SlantGameCard({ game, slant = 20, muted = false, className = '', ...link }, ref) {
  const { card, shine, handlers } = useTilt()
  return (
    <Link
      ref={ref}
      to={`/games/${game.slug}`}
      draggable={false}
      {...handlers}
      {...link}
      className={`group relative block outline-none ${className}`}
    >
      <div ref={card} className="relative size-full">
        <div
          className="absolute inset-0 overflow-hidden bg-navy"
          style={{ clipPath: `polygon(${slant}% 0, 100% 0, ${100 - slant}% 100%, 0 100%)` }}
        >
          <img
            src={game.image}
            alt=""
            draggable={false}
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-[var(--ease-out-soft)] group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            style={{ objectPosition: game.imagePosition }}
          />
          <span ref={shine} aria-hidden className="pointer-events-none absolute inset-0 z-10 opacity-0 mix-blend-screen transition-opacity duration-300" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-ink/0 to-ink/95" />
          <div
            aria-hidden
            className={`absolute inset-0 bg-ink transition-opacity duration-500 group-hover:opacity-0 group-focus-visible:opacity-0 ${muted ? 'opacity-40' : 'opacity-0'}`}
          />
          {/* Centred on the bottom edge's span, 0 to (100 − slant)%, and leaning with the card's sides (about 7deg). */}
          <div className="absolute bottom-[6%] -skew-x-[7deg] text-center" style={{ left: `${slant * 0.4}%`, right: `${slant + 6}%` }}>
            <h3 className="font-display text-[18px] leading-[1.05] font-semibold sm:text-[22px]">{game.title}</h3>
            <p className="mt-1 font-display text-[13px] leading-[1.1] text-cyan sm:text-[15px]">{game.genre}</p>
            <div className="mt-3 [&_ul]:justify-center"><PlatformIcons platforms={game.platforms} /></div>
          </div>
        </div>
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className={`pointer-events-none absolute inset-0 size-full overflow-visible transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 ${muted ? 'opacity-25' : 'opacity-100'}`}
        >
          <polygon points={`${slant},0 100,0 ${100 - slant},100 0,100`} fill="none" stroke="#07f9fb" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </Link>
  )
})

export default SlantGameCard
