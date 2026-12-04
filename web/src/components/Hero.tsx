import { copy } from '@/content/copy'

/**
 * The masthead: byline over a rule, the title, the framing and a link down to the first
 * view. It sits on the same left edge as the sections and is only as tall as its text, so
 * the first view starts on the first screen.
 */
export function Hero() {
  return (
    <header className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:pt-20">
      <p className="tabular border-t-2 border-ink pt-2 text-sm text-ink-2">{copy.site.authors}</p>
      <h1 className="mt-10 max-w-[18ch] text-4xl leading-[1.05] sm:text-6xl lg:text-7xl">{copy.site.title}</h1>
      <p className="mt-8 max-w-[60ch] text-lg sm:text-xl">{copy.hero.framing}</p>
      <a
        href={`#${copy.views.v01.id}`}
        className="tabular mt-8 inline-block text-sm font-semibold text-accent underline-offset-4 hover:underline"
      >
        {copy.hero.scrollCue} <span aria-hidden="true">&darr;</span>
      </a>
    </header>
  )
}
