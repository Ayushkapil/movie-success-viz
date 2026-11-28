import { useInView } from 'framer-motion'
import { useEffect, useRef } from 'react'
import type { StepCopy } from '@/content/copy'

/**
 * A text step that reports when it crosses the middle of the viewport. The margin
 * shrinks the observed area to a single line at 50% height, so exactly one step is
 * active at a time, whichever way the reader scrolls.
 */
export function ScrollStep({
  step,
  index,
  active,
  onActive,
}: {
  step: StepCopy
  index: number
  active: boolean
  onActive: (index: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '-50% 0px -50% 0px' })
  useEffect(() => {
    if (inView) onActive(index)
  }, [inView, index, onActive])

  return (
    <div ref={ref} className="flex min-h-[70vh] items-center py-8 first:pt-[20vh] last:pb-[30vh]">
      <div
        className={[
          'max-w-[36ch] rounded-md border border-rule bg-surface/95 p-4 transition-opacity duration-300 lg:border-0 lg:bg-transparent lg:p-0',
          active ? 'opacity-100' : 'opacity-40',
        ].join(' ')}
      >
        <h3 className="font-sans text-lg font-semibold">{step.heading}</h3>
        <p className="mt-2 text-ink-2">{step.body}</p>
      </div>
    </div>
  )
}
