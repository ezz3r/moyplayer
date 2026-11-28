/** Parses a single HTTP byte range. null = no range header, 'invalid' = not satisfiable. */
export function parseRange(
  header: string | null,
  size: number
): { start: number; end: number } | 'invalid' | null {
  if (!header) return null
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!match || (!match[1] && !match[2])) return 'invalid'
  const [, from, to] = match
  const start = from ? Number(from) : Math.max(size - Number(to), 0)
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1
  return start <= end && start < size ? { start, end } : 'invalid'
}
