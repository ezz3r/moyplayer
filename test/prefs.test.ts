import { expect, test } from 'vitest'
import { DEFAULTS, parsePref } from '../src/renderer/src/lib/prefs'

test('reads stored values', () => {
  expect(parsePref('loop', 'true')).toBe(true)
  expect(parsePref('speed', '0.5')).toBe(0.5)
  expect(parsePref('accent', '"blue"')).toBe('blue')
})

test('falls back for missing, broken or invalid values', () => {
  expect(parsePref('loop', null)).toBe(DEFAULTS.loop)
  expect(parsePref('loop', '{broken')).toBe(false)
  expect(parsePref('loop', '"yes"')).toBe(false)
  expect(parsePref('accent', '"constructor"')).toBe('amber')
  expect(parsePref('speed', '99')).toBe(1)
  expect(parsePref('volume', '7')).toBe(1)
})
