import { copy } from '@/content/copy'
import { Prose } from './Layout'

export function Hero() {
  return (
    <header className="flex min-h-[90vh] flex-col justify-center py-16">
      <Prose>
        <h1 className="text-4xl leading-tight font-semibold sm:text-6xl">{copy.site.title}</h1>
        <p className="mt-6 text-lg text-ink-2 sm:text-xl">{copy.hero.framing}</p>
        <p className="tabular mt-6 text-sm text-ink-3">{copy.site.authors}</p>
        <p className="tabular mt-16 text-sm font-semibold text-accent" aria-hidden="true">
          {copy.hero.scrollCue} &darr;
        </p>
      </Prose>
    </header>
  )
}
