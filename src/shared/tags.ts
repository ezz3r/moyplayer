/** Trims, shortens and de-duplicates tags (ignoring case), at most 20. */
export function cleanTags(tags: string[]): string[] {
  const unique = new Map<string, string>()
  for (const tag of tags) {
    const clean = tag.trim().slice(0, 40)
    if (clean && !unique.has(clean.toLowerCase())) unique.set(clean.toLowerCase(), clean)
  }
  return [...unique.values()].slice(0, 20)
}
