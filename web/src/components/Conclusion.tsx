import { useInView } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { copy } from '@/content/copy'
import { Prose } from './Layout'

/** The closing argument, between view 05 and the methods. */
export function Conclusion({ onEnter }: { onEnter: (id: string) => void }) {
  const t = copy.conclusion
  const ref = useRef<HTMLElement>(null)
  const centered = useInView(ref, { margin: '-50% 0px -50% 0px' })
  useEffect(() => {
    if (centered) onEnter(t.id)
  }, [centered, onEnter, t.id])

  return (
    <section ref={ref} id={t.id} aria-labelledby={`${t.id}-title`} className="border-t border-rule py-20">
      <Prose>
        <h2 id={`${t.id}-title`} className="text-3xl leading-tight font-semibold sm:text-4xl">
          {t.title}
        </h2>
        {t.paragraphs.map((text) => (
          <p key={text} className="mt-6 text-lg">
            {text}
          </p>
        ))}
      </Prose>
    </section>
  )
}
