import { useInView } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import type { StepCopy } from '@/content/copy'

/** Tailwind's lg breakpoint, where the chart moves beside the steps. */
const WIDE = '(min-width: 64rem)'

/**
 * Where a step turns active. Beside the chart (lg and up) that is the middle of the
 * viewport. On a phone the sticky chart fills the top 62vh and the steps slide under
 * it, so the line sits in the middle of the clear strip below.
 */
const LINE_WIDE = '-50% 0px -50% 0px'
const LINE_NARROW = '-81% 0px -19% 0px'

function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  useEffect(() => {
    const query = window.matchMedia(WIDE)
    const onChange = () => setWide(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return wide
}

/**
 * A text step that reports when it crosses the activation line. The margin shrinks the
 * observed area to that single line, so exactly one step is active at a time, whichever
 * way the reader scrolls.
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
  const inView = useInView(ref, { margin: useWide() ? LINE_WIDE : LINE_NARROW })
  useEffect(() => {
    if (inView) onActive(index)
  }, [inView, index, onActive])

  return (
    <div ref={ref} className="flex min-h-[70vh] items-center py-8 lg:min-h-[55vh] first:pt-[20vh] last:pb-[30vh]">
      <div
        className={[
          'max-w-[36ch] rounded-md border border-rule bg-surface/95 p-4 lg:border-0 lg:bg-transparent lg:p-0',
          // Inactive steps fade by color, not opacity, so their text keeps AA contrast.
          '[&>*]:transition-colors [&>*]:duration-300',
        ].join(' ')}
      >
        <h3 className={['font-sans text-lg font-semibold', active ? 'text-ink' : 'text-ink-3'].join(' ')}>{step.heading}</h3>
        <p className={['mt-2', active ? 'text-ink-2' : 'text-ink-3'].join(' ')}>{step.body}</p>
      </div>
    </div>
  )
}
