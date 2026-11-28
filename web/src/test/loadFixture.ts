/** Test helper: read the real pipeline outputs from public/data, decoded like the app does. */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { SOURCES } from '@/lib/useData'
import type { DataMap } from '@/types/data'

export function loadFixture<K extends keyof DataMap>(key: K): DataMap[K] {
  const source = SOURCES[key]
  const path = fileURLToPath(new URL(`../../public/data/${source.file}`, import.meta.url))
  return source.decode(JSON.parse(readFileSync(path, 'utf-8')))
}
