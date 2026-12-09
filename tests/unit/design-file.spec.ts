import { describe, expect, it } from 'vitest'

import { createDesignFile, parseDesignFile } from '@/utils/design-file'

const document = {
  version: 1 as const,
  productId: 'prod-classic-tee',
  activeStageId: 'front',
  stages: {
    front: {
      stageId: 'front',
      canvas: { version: '7.4.0', objects: [] },
    },
  },
}

describe('design file', () => {
  it('creates and parses a design file', () => {
    const file = createDesignFile('Summer tee', 'classic-cotton-tee', document)
    const parsed = parseDesignFile(JSON.stringify(file))
    expect(parsed.name).toBe('Summer tee')
    expect(parsed.productSlug).toBe('classic-cotton-tee')
    expect(parsed.document.activeStageId).toBe('front')
  })

  it('falls back to an untitled name and empty product slug', () => {
    const parsed = parseDesignFile(JSON.stringify({ version: 1, name: '  ', document }))
    expect(parsed.name).toBe('Untitled design')
    expect(parsed.productSlug).toBe('')
  })

  it('rejects invalid and empty files', () => {
    expect(() => parseDesignFile('not-json')).toThrow('INVALID_JSON')
    expect(() => parseDesignFile(JSON.stringify({ version: 2, document }))).toThrow(
      'UNSUPPORTED_VERSION',
    )
    expect(() =>
      parseDesignFile(JSON.stringify({ version: 1, document: { ...document, stages: {} } })),
    ).toThrow('EMPTY_DESIGN')
    expect(() =>
      parseDesignFile(
        JSON.stringify({ version: 1, document: { ...document, stages: { front: {} } } }),
      ),
    ).toThrow('INVALID_DOCUMENT')
  })
})
