import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const css = readFileSync('src/renderer/src/styles.css', 'utf8')
const tokens = Object.fromEntries(
  [...css.matchAll(/--([\w-]+):\s*#([0-9a-f]{6});/g)].map((match) => [match[1], match[2]])
)

function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ratio(a: string, b: string): number {
  expect(tokens[a], `token --${a}`).toBeDefined()
  expect(tokens[b], `token --${b}`).toBeDefined()
  const [high, low] = [luminance(tokens[a]), luminance(tokens[b])].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

const backgrounds = ['bg', 'surface', 'raised']

test.each(['text', 'muted', 'danger', 'accent'])('--%s is readable on every surface', (color) => {
  for (const background of backgrounds) {
    expect(ratio(color, background), `on --${background}`).toBeGreaterThanOrEqual(4.5)
  }
})

test('the empty slider track is visible', () => {
  expect(ratio('track', 'bg')).toBeGreaterThanOrEqual(3)
})
