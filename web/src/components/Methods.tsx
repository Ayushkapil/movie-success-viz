import { useInView } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { copy } from '@/content/copy'
import { number } from '@/lib/format'
import type { Meta } from '@/types/data'
import { Prose } from './Layout'

/** Closing methods, caveats, sources and credits. Every figure is read from meta.json. */
export function Methods({ meta, onEnter }: { meta: Meta; onEnter: (id: string) => void }) {
  const t = copy.methods
  const ref = useRef<HTMLElement>(null)
  const centered = useInView(ref, { margin: '-50% 0px -50% 0px' })
  useEffect(() => {
    if (centered) onEnter(t.id)
  }, [centered, onEnter, t.id])

  return (
    <section ref={ref} id={t.id} aria-labelledby={`${t.id}-title`} className="border-t border-rule py-20">
      <Prose>
        <h2 id={`${t.id}-title`} className="text-3xl font-semibold">
          {t.title}
        </h2>
        <p className="mt-6">
          {t.dataset(meta)}{' '}
          <a className="text-accent underline" href={meta.dataset.source}>
            {meta.dataset.source}
          </a>
        </p>
        <p className="mt-4">{t.filmSets(meta)}</p>
        <p className="mt-4">{t.cpi(meta)}</p>
        <p className="mt-4">{t.ratingsRule(meta)}</p>

        <table className="tabular mt-8 w-full text-left text-sm">
          <caption className="mb-2 text-left font-semibold">{t.stepsCaption}</caption>
          <thead className="border-b border-rule text-ink-2">
            <tr>
              <th scope="col" className="py-1 pr-2 font-normal">Set</th>
              <th scope="col" className="py-1 pr-2 font-normal">Step</th>
              <th scope="col" className="py-1 pr-2 text-right font-normal">Rows after</th>
              <th scope="col" className="py-1 text-right font-normal">Dropped</th>
            </tr>
          </thead>
          <tbody>
            {meta.steps.map((step) => (
              <tr key={`${step.branch}-${step.step}`} className="border-b border-rule/60">
                <td className="py-1 pr-2 text-ink-3">{step.branch}</td>
                <td className="py-1 pr-2">{step.step}</td>
                <td className="py-1 pr-2 text-right">{number(step.rows_after)}</td>
                <td className="py-1 text-right">{step.dropped > 0 ? number(step.dropped) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {meta.excluded_films.length > 0 && (
          <>
            <h3 className="mt-8 font-semibold">{t.excludedTitle}</h3>
            <ul className="mt-2 list-disc pl-5">
              {meta.excluded_films.map((film) => (
                <li key={film.id}>
                  {film.title} ({film.year}): {film.reason}
                </li>
              ))}
            </ul>
          </>
        )}

        <p className="tabular mt-10 text-sm text-ink-3">{t.credits(meta)}</p>
      </Prose>
    </section>
  )
}
