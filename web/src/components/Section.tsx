import { useInView } from 'framer-motion'
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { StepCopy } from '@/content/copy'
import type { Mode } from '@/lib/encodings'
import type { LoadState } from '@/lib/useData'
import { Loaded } from './Loaded'
import { ModeBadge } from './ModeBadge'
import { ModeToggle } from './ModeToggle'
import { ScrollStep } from './ScrollStep'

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
 * One view: a sticky chart beside (desktop) or above (mobile) a column of scroll steps.
 * The active step drives the mode. On an "explore" step the toggle takes over, starting
 * from the mode the reader just saw; scrolling back to an earlier step hands control
 * back to the scroll. `withToggle` is off for view 05, which has one version only, so it shows neither
 * the toggle nor the mode badge.
 */
export function Section<T>({
  copy,
  state,
  chart,
  withToggle = true,
  onEnter,
  onNear,
}: {
  copy: SectionCopy<T>
  state: LoadState<T>
  chart: (data: T, mode: Mode, annotate: boolean) => ReactNode
  withToggle?: boolean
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

  const onActive = useCallback(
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
      <header className="mx-auto max-w-[65ch] px-4 pt-20">
        <p className="tabular text-sm font-semibold text-accent">{copy.kicker}</p>
        <h2 id={`${id}-title`} className="mt-1 text-3xl leading-tight font-semibold sm:text-4xl">
          {copy.title}
        </h2>
        <p className="mt-3 text-lg text-ink-2">{copy.why}</p>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col px-4 lg:grid lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-x-12">
        <div className="sticky top-0 z-20 flex h-[62vh] lg:z-0 flex-col gap-2 bg-surface py-3 lg:order-2 lg:top-[6vh] lg:h-[88vh] lg:self-start">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {withToggle && (
              <>
                <ModeBadge mode={mode} />
                <ModeToggle mode={mode} locked={!exploring} onChange={setReaderMode} />
              </>
            )}
          </div>
          {/* The caption says what the current version shows, so it doubles as the chart's text summary. */}
          <figure aria-labelledby={`${id}-title`} aria-describedby={`${id}-caption`} className="m-0 flex min-h-0 flex-1 flex-col gap-2">
            <div className="relative min-h-0 flex-1">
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

        {/* On a phone the chart sits above the steps, so a card slides under it instead of covering the axes. */}
        <div className="relative z-10 lg:order-1">
          {steps.map((step, index) => (
            <ScrollStep key={step.heading} step={step} index={index} active={index === active} onActive={onActive} />
          ))}
        </div>
      </div>
    </section>
  )
}
