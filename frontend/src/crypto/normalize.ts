const EDGE_PUNCTUATION = /^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu

export function normalizeKeyword(input: string): string {
  return input
    .normalize('NFKC')
    .toLocaleLowerCase('en-US')
    .trim()
    .replace(/\s+/gu, ' ')
    .replace(EDGE_PUNCTUATION, '')
    .trim()
}

export function extractKeywords(entry: { title: string; body: string; tags: string[]; category: string }): string[] {
  const text = `${entry.title} ${entry.body} ${entry.tags.join(' ')} ${entry.category}`.normalize('NFKC')
  const candidates = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []
  return [...new Set(candidates.map(normalizeKeyword).filter((word) => word.length >= 2 && word.length <= 64))]
}

