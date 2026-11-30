import { MotionConfig } from 'framer-motion'
import { lazy, useCallback, useMemo, useState } from 'react'
import { Conclusion } from '@/components/Conclusion'
import { Hero } from '@/components/Hero'
import { Layout } from '@/components/Layout'
import { Loaded } from '@/components/Loaded'
import { Methods } from '@/components/Methods'
import { PartIntro } from '@/components/PartIntro'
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
const View06Month = lazy(() => import('@/views/View06Month').then((m) => ({ default: m.View06Month })))
const View07Runtime = lazy(() => import('@/views/View07Runtime').then((m) => ({ default: m.View07Runtime })))
const View08Popularity = lazy(() => import('@/views/View08Popularity').then((m) => ({ default: m.View08Popularity })))
const View09Studios = lazy(() => import('@/views/View09Studios').then((m) => ({ default: m.View09Studios })))
const View10Model = lazy(() => import('@/views/View10Model').then((m) => ({ default: m.View10Model })))
const View11Drivers = lazy(() => import('@/views/View11Drivers').then((m) => ({ default: m.View11Drivers })))
const View12Hits = lazy(() => import('@/views/View12Hits').then((m) => ({ default: m.View12Hits })))
const View13Try = lazy(() => import('@/views/View13Try').then((m) => ({ default: m.View13Try })))

const ext = copy.extension
const viewNav = (v: { id: string; kicker: string; title: string; navLabel: string }): NavItem => ({
  id: v.id,
  label: `${v.kicker} ${v.title}`,
  short: v.navLabel,
})

const navItems: NavItem[] = [
  ...Object.values(copy.views).map(viewNav),
  { id: copy.conclusion.id, label: copy.conclusion.title, short: copy.conclusion.navLabel },
  { id: ext.intro.id, label: ext.intro.title, short: ext.intro.navLabel, groupStart: true },
  ...[ext.views.v06, ext.views.v07, ext.views.v08, ext.views.v09].map(viewNav),
  { id: ext.modelIntro.id, label: ext.modelIntro.title, short: ext.modelIntro.navLabel },
  ...[ext.views.v10, ext.views.v11, ext.views.v12, ext.views.v13].map(viewNav),
  { id: copy.methods.id, label: copy.methods.title, short: copy.methods.navLabel, groupStart: true },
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
  const e = ext.views
  const v06 = useData('view06', near.has(e.v06.id))
  const vExt = useData('extension', near.has(e.v07.id) || near.has(e.v08.id))
  const v09 = useData('view09', near.has(e.v09.id))
  const mlRevenue = useData('mlRevenue', near.has(e.v10.id))
  const mlDrivers = useData('mlDrivers', near.has(e.v11.id))
  const mlHit = useData('mlHit', near.has(e.v12.id))
  const mlPredictor = useData('mlPredictor', near.has(e.v13.id))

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
          <PartIntro copy={ext.intro} onEnter={onEnter} />
          <Section
            copy={e.v06}
            state={v06}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View06Month data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={e.v07}
            state={vExt}
            withToggle={false}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View07Runtime data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={e.v08}
            state={vExt}
            withToggle={false}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View08Popularity data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={e.v09}
            state={v09}
            withToggle={false}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View09Studios data={data} mode={mode} annotate={annotate} />}
          />
          <Loaded state={meta}>{(m) => <PartIntro copy={{ ...ext.modelIntro, paragraphs: ext.modelIntro.paragraphs(m) }} onEnter={onEnter} />}</Loaded>
          <Section
            copy={e.v10}
            state={mlRevenue}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View10Model data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={e.v11}
            state={mlDrivers}
            withToggle={false}
            tall
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View11Drivers data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={e.v12}
            state={mlHit}
            withToggle={false}
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View12Hits data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={e.v13}
            state={mlPredictor}
            withToggle={false}
            tall
            onEnter={onEnter}
            onNear={onNear}
            chart={(data, mode, annotate) => <View13Try data={data} mode={mode} annotate={annotate} />}
          />
          <Loaded state={meta}>{(data) => <Methods meta={data} onEnter={onEnter} />}</Loaded>
        </Layout>
      </GenreListContext.Provider>
      </GenreColorContext.Provider>
    </MotionConfig>
  )
}
