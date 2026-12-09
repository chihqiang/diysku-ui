import 'fake-indexeddb/auto'

import { describe, expect, it } from 'vitest'

import { getSharedDesign, saveSharedDesign } from '@/mocks/api/shares'
import { DesignStatus, type Design } from '@/types'

function makeDesign(): Design {
  return {
    id: 'design_test',
    name: 'Summer tee',
    productId: 'prod-classic-tee',
    document: {
      version: 1,
      productId: 'prod-classic-tee',
      activeStageId: 'front',
      stages: {
        front: {
          stageId: 'front',
          canvas: { version: '7.4.0', objects: [{ type: 'textbox', text: 'Hello' }] },
          canvasWidth: 680,
          canvasHeight: 808,
        },
      },
    },
    thumbnail: 'data:image/jpeg;base64,abc',
    status: DesignStatus.Saved,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('share storage', () => {
  it('saves a design snapshot with its title and product slug', async () => {
    const shared = await saveSharedDesign(makeDesign(), 'classic-cotton-tee', 'My summer tee')
    const loaded = await getSharedDesign(shared.id)

    expect(loaded).toBeDefined()
    expect(loaded?.title).toBe('My summer tee')
    expect(loaded?.productSlug).toBe('classic-cotton-tee')
    expect(loaded?.document.stages.front?.canvas).toMatchObject({
      version: '7.4.0',
    })
    expect(loaded?.thumbnail).toMatch(/^data:image\/jpeg/)
  })

  it('falls back to the design name when the title is blank', async () => {
    const shared = await saveSharedDesign(makeDesign(), 'classic-cotton-tee', '   ')
    expect(shared.title).toBe('Summer tee')
  })

  it('returns undefined for an unknown share id', async () => {
    await expect(getSharedDesign('share_missing')).resolves.toBeUndefined()
  })
})
