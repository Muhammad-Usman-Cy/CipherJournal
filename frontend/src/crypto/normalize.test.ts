import { describe, expect, it } from 'vitest'

import { extractKeywords, normalizeKeyword } from './normalize'

describe('keyword normalization', () => {
  it('normalizes case, Unicode compatibility, whitespace, and edge punctuation', () => {
    expect(normalizeKeyword('  ＳＥＣＵＲＩＴＹ!! ')).toBe('security')
    expect(normalizeKeyword('Research   Project')).toBe('research project')
  })

  it('preserves meaningful internal punctuation', () => {
    expect(normalizeKeyword("student's")).toBe("student's")
    expect(normalizeKeyword('end-to-end')).toBe('end-to-end')
  })

  it('extracts Unicode words once and ignores one-character fragments', () => {
    const words = extractKeywords({ title: 'Security security', body: 'تحقیق project', tags: ['project'], category: 'R' })
    expect(words).toContain('security')
    expect(words).toContain('تحقیق')
    expect(words.filter((word) => word === 'project')).toHaveLength(1)
    expect(words).not.toContain('r')
  })
})

