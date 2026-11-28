import { isExportLimit } from '../../../shared/limit'
import { SPEEDS } from './playback'
import { SORTS } from './view'

export const ACCENTS = {
  amber: { label: 'Amber', color: '#ffb224' },
  blue: { label: 'Blau', color: '#78bdff' },
  green: { label: 'Grün', color: '#63d67e' },
  pink: { label: 'Pink', color: '#ff93c6' },
  violet: { label: 'Violett', color: '#c9adff' }
}

export const CARD_SIZES = {
  small: { label: 'Klein', width: 200 },
  medium: { label: 'Mittel', width: 264 },
  large: { label: 'Groß', width: 360 }
}

export const SKIPS = [3, 5, 10]

export interface Prefs {
  startPage: string
  confirmDelete: boolean
  accent: string
  cardSize: string
  groupByDay: boolean
  hoverPreview: boolean
  autoplay: boolean
  autoplayNext: boolean
  loop: boolean
  resume: boolean
  volume: number
  muted: boolean
  speed: number
  skipSeconds: number
  openFullscreen: boolean
  exportMaxMb: number
  /** Order, width and visibility of the home cards, see dashboard.ts. Empty: default. */
  dashboard: string
  sort: string
}

export const DEFAULTS: Prefs = {
  startPage: 'home',
  confirmDelete: true,
  accent: 'green',
  cardSize: 'medium',
  groupByDay: true,
  hoverPreview: true,
  autoplay: true,
  autoplayNext: false,
  loop: false,
  resume: true,
  volume: 1,
  muted: false,
  speed: 1,
  skipSeconds: 5,
  openFullscreen: false,
  exportMaxMb: 20,
  dashboard: '',
  sort: 'newest'
}

const CHOICES: { [K in keyof Prefs]?: Prefs[K][] } = {
  startPage: ['home', 'clips'],
  accent: Object.keys(ACCENTS),
  cardSize: Object.keys(CARD_SIZES),
  speed: SPEEDS,
  skipSeconds: SKIPS,
  sort: Object.keys(SORTS)
}

/** A stored preference, or the default if it is missing or not a valid value. */
export function parsePref<K extends keyof Prefs>(key: K, raw: string | null): Prefs[K] {
  const fallback = DEFAULTS[key]
  let value: unknown
  try {
    value = JSON.parse(raw ?? 'null')
  } catch {
    return fallback
  }
  if (typeof value !== typeof fallback) return fallback
  const choices = CHOICES[key] as unknown[] | undefined
  if (choices && !choices.includes(value)) return fallback
  if (key === 'volume' && !((value as number) >= 0 && (value as number) <= 1)) return fallback
  if (key === 'exportMaxMb' && !isExportLimit(value)) return fallback
  return value as Prefs[K]
}
