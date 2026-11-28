import { expect, test } from 'vitest'
import { supportsMica } from '../src/main/material'

test('uses mica only on Windows 11 22H2 or newer', () => {
  expect(supportsMica('win32', '10.0.22631')).toBe(true)
  expect(supportsMica('win32', '10.0.19045')).toBe(false)
  expect(supportsMica('linux', '6.18.33')).toBe(false)
})
