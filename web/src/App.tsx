import { MotionConfig } from 'framer-motion'
import { useCallback, useMemo, useState } from 'react'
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
import { View01BudgetRevenue } from '@/views/View01BudgetRevenue'
import { View02Ratings } from '@/views/View02Ratings'
import { View03Genres } from '@/views/View03Genres'
import { View04Ranking } from '@/views/View04Ranking'
import { View05Success } from '@/views/View05Success'

const navItems: NavItem[] = [
  ...Object.values(copy.views).map((v) => ({ id: v.id, label: `${v.kicker} ${v.title}`, short: v.kicker })),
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
  const v01 = useData('view01')
  const v02 = useData('view02')
  const v03 = useData('view03')
  const v04 = useData('view04')
  const v05 = useData('view05')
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
            chart={(data, mode, annotate) => <View01BudgetRevenue data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={copy.views.v02}
            state={v02}
            onEnter={onEnter}
            chart={(data, mode, annotate) => <View02Ratings data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={copy.views.v03}
            state={v03}
            onEnter={onEnter}
            chart={(data, mode, annotate) => <View03Genres data={data} mode={mode} annotate={annotate} />}
          />
          <Section
            copy={copy.views.v04}
            state={gateOn(v04, meta)}
            onEnter={onEnter}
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
