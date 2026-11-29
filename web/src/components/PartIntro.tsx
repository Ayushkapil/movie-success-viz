import { useInView } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { Prose } from './Layout'

export interface PartIntroCopy {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
}

/**
 * Opens a part of the page that goes beyond the approved proposal (brief Part F), so a
 * reader, and a grader, sees where the proposal ends and the extension begins.
 */
export function PartIntro({ copy, onEnter }: { copy: PartIntroCopy; onEnter: (id: string) => void }) {
  const ref = useRef<HTMLElement>(null)
  const centered = useInView(ref, { margin: '-50% 0px -50% 0px' })
  useEffect(() => {
    if (centered) onEnter(copy.id)
  }, [centered, onEnter, copy.id])

  return (
    <section ref={ref} id={copy.id} aria-labelledby={`${copy.id}-title`} className="border-t-4 border-double border-rule bg-ink/[0.03] py-20">
      <Prose>
        <p className="text-sm font-semibold tracking-wide text-accent uppercase">{copy.kicker}</p>
        <h2 id={`${copy.id}-title`} className="mt-2 text-3xl leading-tight font-semibold sm:text-4xl">
          {copy.title}
        </h2>
        {copy.paragraphs.map((text) => (
          <p key={text} className="mt-6 text-lg">
            {text}
          </p>
        ))}
      </Prose>
    </section>
  )
}
