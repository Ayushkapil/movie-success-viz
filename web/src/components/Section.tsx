import { useInView } from 'framer-motion'
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { StepCopy } from '@/content/copy'
import type { Mode } from '@/lib/encodings'
import type { LoadState } from '@/lib/useData'
import { Loaded } from './Loaded'
import { ModeBadge } from './ModeBadge'
import { ModeToggle } from './ModeToggle'
import { Steps } from './Steps'

export interface SectionCopy<T> {
  id: string
  kicker: string
  title: string
  /** One sentence on why the question matters, under the title. */
  why: string
  steps: StepCopy[]
  loaded: (data: T) => string
  caption: (data: T, mode: Mode) => string
}

/** The mode a non-explore step shows, or for an explore step the one just before it. */
function stepMode(steps: StepCopy[], index: number): Mode {
  for (let i = index; i >= 0; i -= 1) {
    const mode = steps[i]?.mode
    if (mode && mode !== 'explore') return mode
  }
  return 'misleading'
}

/**
 * One view: the question, a full-width chart with the toggle above it, and a step panel
 * below it. The active step drives the mode. On an "explore" step the toggle takes over,
 * starting from the mode the reader just saw; going back to an earlier step hands control
 * back to the steps. `withToggle` is off for views with one version only (05 and most of
 * the extension), so they show neither the toggle nor the mode badge.
 */
export function Section<T>({
  copy,
  state,
  chart,
  withToggle = true,
  tall = false,
  onEnter,
  onNear,
}: {
  copy: SectionCopy<T>
  state: LoadState<T>
  chart: (data: T, mode: Mode, annotate: boolean) => ReactNode
  withToggle?: boolean
  /** A taller chart box, for views with several panels or their own controls. */
  tall?: boolean
  onEnter: (id: string) => void
  /** Called once when the section comes within a screen of the viewport, to start its data loading. */
  onNear?: (id: string) => void
}) {
  const { id, steps } = copy
  const [active, setActive] = useState(0)
  const [readerMode, setReaderMode] = useState<Mode>(() => stepMode(steps, steps.length - 1))
  const exploring = steps[active]?.mode === 'explore'
  const mode: Mode = exploring ? readerMode : stepMode(steps, active)
  // Annotations stay on while exploring, so flipping back to misleading still explains it.
  const annotate = steps[active]?.annotate === true || exploring

  const select = useCallback(
    (index: number) => {
      setActive(index)
      if (steps[index]?.mode === 'explore') setReaderMode(stepMode(steps, index))
    },
    [steps],
  )

  const ref = useRef<HTMLElement>(null)
  // Mount the chart only once the section comes near, so thousands of points are not
  // all drawn at page load.
  const near = useInView(ref, { once: true, margin: '100% 0px 100% 0px' })
  const centered = useInView(ref, { margin: '-50% 0px -50% 0px' })
  useEffect(() => {
    if (centered) onEnter(id)
  }, [centered, id, onEnter])
  useEffect(() => {
    if (near) onNear?.(id)
  }, [near, id, onNear])

  return (
    <section ref={ref} id={id} aria-labelledby={`${id}-title`} className="border-t border-rule">
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-16">
        <header className="relative max-w-[65ch]">
          {/* The view number in the heading face, above the title, or hanging in the left margin when there is room. */}
          <p className="font-serif text-2xl leading-tight text-ink-3 xl:absolute xl:top-0 xl:right-full xl:mr-8 xl:text-4xl">
            {copy.kicker}
          </p>
          <h2 id={`${id}-title`} className="mt-1 text-3xl leading-tight sm:text-4xl xl:mt-0">
            {copy.title}
          </h2>
          <p className="mt-3 text-lg text-ink-2">{copy.why}</p>
        </header>

        <div className="mt-6 flex flex-col gap-2">
          {withToggle && (
            <div className="flex flex-wrap items-center gap-2">
              <ModeBadge mode={mode} />
              <ModeToggle mode={mode} locked={!exploring} onChange={setReaderMode} />
            </div>
          )}
          {/* The caption says what the current version shows, so it doubles as the chart's text summary. */}
          <figure aria-labelledby={`${id}-title`} aria-describedby={`${id}-caption`} className="m-0 flex flex-col gap-2">
            <div className={['relative', tall ? 'h-[80vh] min-h-[32rem] lg:h-[64vh]' : 'h-[55vh] min-h-[20rem] lg:h-[52vh]'].join(' ')}>
              {near ? (
                <Suspense fallback={null}>
                  <Loaded state={state}>{(data) => chart(data, mode, annotate)}</Loaded>
                </Suspense>
              ) : null}
            </div>
            {state.status === 'ready' && (
              <figcaption id={`${id}-caption`} className="tabular text-sm text-ink-2">
                <p>{copy.caption(state.data, mode)}</p>
                <p className="text-ink-3">{copy.loaded(state.data)}</p>
              </figcaption>
            )}
          </figure>
        </div>

        <Steps id={id} steps={steps} active={active} onSelect={select} />
      </div>
    </section>
  )
}
