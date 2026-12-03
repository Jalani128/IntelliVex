import navBase from '../assets/home/nav-base.png'
import navArrow from '../assets/home/nav-arrow.svg'

/** Diamond arrow button used by the home carousels. */
export default function CarouselArrow({ direction, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label ?? (direction === 'prev' ? 'Previous' : 'Next')}
      className="relative grid size-[42px] place-items-center transition-transform duration-300 hover:scale-110 active:scale-95"
    >
      <img src={navBase} alt="" aria-hidden className="absolute size-[35px] -rotate-45 opacity-90" />
      <img src={navArrow} alt="" aria-hidden className={`relative h-[9.5px] w-2.5 ${direction === 'prev' ? 'rotate-180' : ''}`} />
    </button>
  )
}
