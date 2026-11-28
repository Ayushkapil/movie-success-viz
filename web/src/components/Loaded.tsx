import type { ReactNode } from 'react'
import { copy } from '@/content/copy'
import type { LoadState } from '@/lib/useData'

/** Renders children once the data is ready, or a loading or error message. */
export function Loaded<T>({ state, children }: { state: LoadState<T>; children: (data: T) => ReactNode }) {
  if (state.status === 'ready') return children(state.data)
  if (state.status === 'error') {
    return (
      <p role="alert" className="tabular p-4 text-sm text-ink">
        {copy.status.error(state.error)}
      </p>
    )
  }
  return (
    <p className="tabular p-4 text-sm text-ink-3" aria-busy="true">
      {copy.status.loading}
    </p>
  )
}
