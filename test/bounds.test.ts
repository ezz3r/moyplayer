import { expect, test } from 'vitest'
import { visibleOn } from '../src/main/bounds'

test('accepts only windows that can be reached on a screen', () => {
  const screens = [{ x: 0, y: 0, width: 1920, height: 1040 }]
  const window = { x: 100, y: 100, width: 1280, height: 800 }
  expect(visibleOn(window, screens)).toBe(true)
  expect(visibleOn({ ...window, x: 2500 }, screens)).toBe(false)
  expect(visibleOn({ ...window, y: -500 }, screens)).toBe(false)
})
