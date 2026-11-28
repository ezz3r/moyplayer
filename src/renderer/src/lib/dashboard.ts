/** Width of a card: a third, a half or the whole row. */
export type Size = 's' | 'm' | 'l'

/** Every card of the dashboard, in the default order. */
export const WIDGETS = {
  greeting: { title: 'Begrüßung & Uhr', size: 'm' },
  stats: { title: 'Kennzahlen', size: 'm' },
  newest: { title: 'Neueste Clips', size: 's' },
  resume: { title: 'Weiterschauen', size: 's' },
  unseen: { title: 'Ungesehen', size: 's' },
  week: { title: 'Diese Woche', size: 's' },
  memory: { title: 'Rückblick', size: 's' },
  games: { title: 'Spiele', size: 's' },
  activity: { title: 'Aktivität', size: 's' },
  habits: { title: 'Wann du clippst', size: 's' },
  weekly: { title: 'Clips pro Woche', size: 's' }
} satisfies Record<string, { title: string; size: Size }>

export type WidgetId = keyof typeof WIDGETS

export interface Widget {
  id: WidgetId
  size: Size
  hidden: boolean
}

export const DEFAULT_LAYOUT: Widget[] = (Object.keys(WIDGETS) as WidgetId[]).map((id) => ({
  id,
  size: WIDGETS[id].size as Size,
  hidden: false
}))
