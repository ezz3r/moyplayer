import { expect, test } from 'vitest'
import {
  changeWidget,
  DEFAULT_LAYOUT,
  moveWidget,
  parseLayout,
  stepWidget
} from '../src/renderer/src/lib/dashboard'

const ids = (layout: { id: string }[]) => layout.map((widget) => widget.id)

test('falls back to the default for nothing or nonsense', () => {
  for (const raw of ['', '{', '5', 'null', '{"id":"stats"}', '[null, 3, {"id":"gone"}]']) {
    expect(parseLayout(raw)).toEqual(DEFAULT_LAYOUT)
  }
})

test('keeps a stored layout, repairs bad values and adds new cards', () => {
  const stored = [
    { id: 'games', size: 'l', hidden: true },
    { id: 'stats', size: 'huge', hidden: 'yes' },
    { id: 'games', size: 's', hidden: false }
  ]
  const layout = parseLayout(JSON.stringify(stored))
  expect(layout.slice(0, 2)).toEqual([
    { id: 'games', size: 'l', hidden: true },
    { id: 'stats', size: 'm', hidden: false }
  ])
  expect(ids(layout).sort()).toEqual(ids(DEFAULT_LAYOUT).sort())
})

test('moves, resizes and hides cards', () => {
  const start = DEFAULT_LAYOUT.slice(0, 4)
  expect(ids(moveWidget(start, 'greeting', 'resume'))).toEqual([
    'stats',
    'newest',
    'resume',
    'greeting'
  ])
  expect(ids(moveWidget(start, 'resume', 'greeting'))[0]).toBe('resume')
  // A hidden card is skipped when stepping.
  const hidden = changeWidget(start, 'stats', { hidden: true })
  expect(ids(stepWidget(hidden, 'greeting', 1))).toEqual(['stats', 'newest', 'greeting', 'resume'])
  expect(stepWidget(hidden, 'greeting', -1)).toBe(hidden)
  expect(changeWidget(start, 'newest', { size: 'l' })[2]).toMatchObject({ size: 'l' })
})
