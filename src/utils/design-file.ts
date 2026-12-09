/** 设计文件序列化工具。 */
import type { DesignDocument, StudioDesignFile } from '@/types'

/**
 * 把设计数据序列化为可导出的文件。
 */
export function createDesignFile(
  name: string,
  productSlug: string,
  document: DesignDocument,
): StudioDesignFile {
  return {
    version: 1,
    name: name.trim() || 'Untitled design',
    productSlug,
    document,
  }
}

/**
 * 解析导入的设计文件文本。
 */
export function parseDesignFile(text: string): StudioDesignFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('INVALID_JSON')
  }

  if (!raw || typeof raw !== 'object') throw new Error('INVALID_FILE')
  const value = raw as Partial<StudioDesignFile>
  if (value.version !== 1) throw new Error('UNSUPPORTED_VERSION')
  if (!value.document || typeof value.document !== 'object') throw new Error('INVALID_DOCUMENT')
  if (value.document.version !== 1) throw new Error('UNSUPPORTED_VERSION')
  if (!value.document.stages || typeof value.document.stages !== 'object') {
    throw new Error('INVALID_DOCUMENT')
  }
  if (!Object.keys(value.document.stages).length) throw new Error('EMPTY_DESIGN')

  const stages = Object.entries(value.document.stages)
  for (const [, stage] of stages) {
    if (!stage || typeof stage !== 'object' || !stage.canvas || typeof stage.canvas !== 'object') {
      throw new Error('INVALID_DOCUMENT')
    }
  }

  return {
    version: 1,
    name: typeof value.name === 'string' && value.name.trim() ? value.name : 'Untitled design',
    productSlug: typeof value.productSlug === 'string' ? value.productSlug : '',
    document: value.document,
  }
}
