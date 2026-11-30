import { useInView } from 'framer-motion'
import { useEffect, useRef, type ReactNode } from 'react'
import { copy } from '@/content/copy'
import { number } from '@/lib/format'
import type { Meta } from '@/types/data'
import { Prose } from './Layout'

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mt-10 text-xl font-semibold">{children}</h3>
}

function List({ items }: { items: ReactNode[] }) {
  return <ul className="mt-3 list-disc space-y-2 pl-5">{items}</ul>
}

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="text-accent underline" href={href}>
      {children}
    </a>
  )
}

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

        <Heading>{t.dataTitle}</Heading>
        <p className="mt-3">{t.dataset(meta)}</p>
        <p className="mt-3">{t.sources(meta)}</p>
        <p className="mt-3">{t.filmSets(meta)}</p>

        <table className="tabular mt-6 w-full text-left text-sm">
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
            <h4 className="mt-6 font-semibold">{t.excludedTitle}</h4>
            <List
              items={meta.excluded_films.map((film) => (
                <li key={film.id}>
                  {film.title} ({film.year}): {film.reason}
                </li>
              ))}
            />
          </>
        )}

        <Heading>{t.rulesTitle}</Heading>
        <List items={t.rules(meta).map((rule) => <li key={rule}>{rule}</li>)} />

        <Heading>{t.extensionTitle}</Heading>
        <List items={t.extensionRules(meta).map((rule) => <li key={rule}>{rule}</li>)} />

        <Heading>{t.modelTitle}</Heading>
        <List items={t.modelRules(meta).map((rule) => <li key={rule}>{rule}</li>)} />

        <Heading>{t.caveatsTitle}</Heading>
        <List items={t.caveats(meta).map((caveat) => <li key={caveat}>{caveat}</li>)} />

        <Heading>{t.referencesTitle}</Heading>
        <List
          items={t.references.map((ref) => (
            <li key={ref.name}>
              {ref.url ? <Link href={ref.url}>{ref.name}</Link> : ref.name}, {ref.publisher}: {ref.note}.
            </li>
          ))}
        />

        <Heading>{t.otherSourcesTitle}</Heading>
        <List
          items={[
            <li key="dataset">
              <Link href={meta.dataset.source}>{t.datasetSource(meta)}</Link>
            </li>,
            <li key="recent">
              <Link href={meta.dataset_recent.source}>{t.recentSource(meta)}</Link>. {meta.dataset_recent.notice}{' '}
              <img
                src={`${import.meta.env.BASE_URL}tmdb-logo.svg`}
                alt={t.tmdbLogoAlt}
                className="inline-block h-[0.7em] w-auto align-baseline"
              />
            </li>,
            <li key="cpi">
              <Link href={t.cpiUrl}>{t.cpiSource(meta)}</Link>
            </li>,
          ]}
        />

        <Heading>{t.creditsTitle}</Heading>
        <p className="tabular mt-3 text-ink-2">{t.credits(meta)}</p>
      </Prose>
    </section>
  )
}
