import { MotionConfig } from 'framer-motion'
import { lazy, useCallback, useMemo, useState } from 'react'
import { Conclusion } from '@/components/Conclusion'
import { Hero } from '@/components/Hero'
import { Layout } from '@/components/Layout'
import { Loaded } from '@/components/Loaded'
import { Methods } from '@/components/Methods'
import { ProgressNav, type NavItem } from '@/components/ProgressNav'
import { Section } from '@/components/Section'
import { copy } from '@/content/copy'
import { coloredGenres, GenreColorContext, GenreListContext, makeGenreColor, OTHER_GRAY } from '@/lib/theme'
import { useData, type LoadState } from '@/lib/useData'

// Each view's code (visx, d3, motion) is its own chunk, fetched when its section mounts.
const View01BudgetRevenue = lazy(() => import('@/views/View01BudgetRevenue').then((m) => ({ default: m.View01BudgetRevenue })))
const View02Ratings = lazy(() => import('@/views/View02Ratings').then((m) => ({ default: m.View02Ratings })))
const View03Genres = lazy(() => import('@/views/View03Genres').then((m) => ({ default: m.View03Genres })))
const View04Ranking = lazy(() => import('@/views/View04Ranking').then((m) => ({ default: m.View04Ranking })))
const View05Success = lazy(() => import('@/views/View05Success').then((m) => ({ default: m.View05Success })))

const navItems: NavItem[] = [
  ...Object.values(copy.views).map((v) => ({ id: v.id, label: `${v.kicker} ${v.title}`, short: v.navLabel })),
  { id: copy.conclusion.id, label: copy.conclusion.title, short: copy.conclusion.navLabel },
  { id: copy.methods.id, label: copy.methods.title, short: copy.methods.navLabel },
]

/**
 * Views that color by genre wait for view03, which fixes the genre order, so their
 * points never draw gray first and then recolor.
 */
function gateOn<T>(state: LoadState<T>, gate: LoadState<unknown>): LoadState<T> {
  return gate.status === 'ready' || state.status !== 'ready' ? state : { status: 'loading' }
}

export function App() {
  // Each view's file loads as its section comes near. View 01 also needs view03 for the
  // genre order. Meta is small and the Methods section quotes it, so it loads up front.
  const [near, setNear] = useState<ReadonlySet<string>>(() => new Set())
  const onNear = useCallback(
    (id: string) => setNear((seen) => (seen.has(id) ? seen : new Set(seen).add(id))),
    [],
  )
  const { v01: c01, v02: c02, v03: c03, v04: c04, v05: c05 } = copy.views
  const v01 = useData('view01', near.has(c01.id))
  const v02 = useData('view02', near.has(c02.id))
  const v03 = useData('view03', near.has(c01.id) || near.has(c03.id))
  const v04 = useData('view04', near.has(c04.id))
  const v05 = useData('view05', near.has(c05.id))
  const meta = useData('meta')

  const genreColor = useMemo(
    () => (v03.status === 'ready' ? makeGenreColor(v03.data.genres) : () => OTHER_GRAY),
    [v03],
  )
  const genreList = useMemo(() => (v03.status === 'ready' ? coloredGenres(v03.data.genres) : []), [v03])

  const [current, setCurrent] = useState<string | null>(null)
  const onEnter = useCallback((id: string) => setCurrent(id), [])

  return (
    <MotionConfig reducedMotion="user">
      <GenreColorContext.Provider value={genreColor}>
      <GenreListContext.Provider value={genreList}>
        <Layout nav={<ProgressNav items={navItems} current={current} />}>
          <Hero />
          <Section
            copy={copy.views.v01}
            state={gateOn(v01, v03)}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View01BudgetRevenue data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={copy.views.v02}
            state={v02}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View02Ratings data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={copy.views.v03}
            state={v03}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View03Genres data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={copy.views.v04}
            state={gateOn(v04, meta)}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) =>
              // The gate holds the chart until meta is ready; its caveats quote meta.
              meta.status === 'ready' && <View04Ranking data={data} meta={meta.data} mode={mode} annotate={annotate} />
            }
          />
          <Section
            copy={copy.views.v05}
            state={gateOn(v05, meta)}
            withToggle={false}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode) =>
              // The floors and the CPI base year come from meta, so the gate waits for it.
              meta.status === 'ready' && <View05Success data={data} meta={meta.data} mode={mode} />
            }
          />
          <Conclusion onEnter={onEnter} />
          <Loaded state={meta}>{(data) => <Methods meta={data} onEnter={onEnter} />}</Loaded>
        </Layout>
      </GenreListContext.Provider>
      </GenreColorContext.Provider>
    </MotionConfig>
  )
}
