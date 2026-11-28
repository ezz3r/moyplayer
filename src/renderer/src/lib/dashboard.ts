/** Width of a card: a third, a half or the whole row. */
export const SIZES = [
  { size: 's', label: '⅓', hint: 'Ein Drittel breit' },
  { size: 'm', label: '½', hint: 'Halb breit' },
  { size: 'l', label: 'Ganz', hint: 'Ganze Breite' }
] as const

export type Size = (typeof SIZES)[number]['size']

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

/**
 * Reads a stored layout. Anything unknown or broken falls back to the default, and cards the
 * stored layout does not know yet are added at the end.
 */
export function parseLayout(raw: string): Widget[] {
  let stored: unknown
  try {
    stored = JSON.parse(raw)
  } catch {
    // Nothing stored yet, or broken.
  }
  const layout: Widget[] = []
  for (const entry of Array.isArray(stored) ? stored : []) {
    const { id, size, hidden } = (entry ?? {}) as Partial<Widget>
    const known = DEFAULT_LAYOUT.find((widget) => widget.id === id)
    if (!known || layout.some((widget) => widget.id === id)) continue
    const valid = SIZES.some((option) => option.size === size)
    layout.push({ id: known.id, size: valid ? size! : known.size, hidden: hidden === true })
  }
  const missing = DEFAULT_LAYOUT.filter((known) => !layout.some((w) => w.id === known.id))
  return [...layout, ...missing]
}

/** Moves a card to the place of another one; the cards in between close up. */
export function moveWidget(layout: Widget[], id: WidgetId, onto: WidgetId): Widget[] {
  const from = layout.findIndex((widget) => widget.id === id)
  const to = layout.findIndex((widget) => widget.id === onto)
  if (from < 0 || to < 0) return layout
  const next = [...layout]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** Moves a card one visible place forwards or back. */
export function stepWidget(layout: Widget[], id: WidgetId, step: 1 | -1): Widget[] {
  const visible = layout.filter((widget) => !widget.hidden)
  const neighbour = visible[visible.findIndex((widget) => widget.id === id) + step]
  return neighbour ? moveWidget(layout, id, neighbour.id) : layout
}

export const changeWidget = (layout: Widget[], id: WidgetId, change: Partial<Widget>): Widget[] =>
  layout.map((widget) => (widget.id === id ? { ...widget, ...change, id } : widget))
