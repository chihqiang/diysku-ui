/** PDF 字体处理工具。 */
const PDF_FONTS = [
  { family: 'Anton', file: 'anton-400.ttf', path: '/fonts/export/anton-400.ttf' },
  { family: 'Bebas Neue', file: 'bebas-neue-400.ttf', path: '/fonts/export/bebas-neue-400.ttf' },
  {
    family: 'Playfair Display',
    file: 'playfair-display-400.ttf',
    path: '/fonts/export/playfair-display-400.ttf',
  },
  { family: 'Caveat', file: 'caveat-400.ttf', path: '/fonts/export/caveat-400.ttf' },
  {
    family: 'Space Grotesk',
    file: 'space-grotesk-400.ttf',
    path: '/fonts/export/space-grotesk-400.ttf',
  },
  {
    family: 'Libre Baskerville',
    file: 'libre-baskerville-400.ttf',
    path: '/fonts/export/libre-baskerville-400.ttf',
  },
  {
    family: 'DM Serif Display',
    file: 'dm-serif-display-400.ttf',
    path: '/fonts/export/dm-serif-display-400.ttf',
  },
  { family: 'Manrope Variable', file: 'manrope-400.ttf', path: '/fonts/export/manrope-400.ttf' },
  { family: 'Fraunces Variable', file: 'fraunces-400.ttf', path: '/fonts/export/fraunces-400.ttf' },
]

interface FontDocument {
  addFileToVFS: (filename: string, data: string) => void
  addFont: (filename: string, family: string, style: string) => void
}

/**
 * 读取字体文件并转换为 Base64 文本。
 */
async function fontBase64(path: string): Promise<string> {
  const blob = await (await fetch(path)).blob()
  return await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/**
 * 为 PDF 文档注册所需字体。
 */
export async function registerPdfFonts(doc: FontDocument): Promise<void> {
  for (const font of PDF_FONTS) {
    try {
      doc.addFileToVFS(font.file, await fontBase64(font.path))
      doc.addFont(font.file, font.family, 'normal')
    } catch {
      // 缺少可选字体不应中断 PDF 导出。
    }
  }
}
