/** 使用 OpenCV.js 从 alpha 通道提取外轮廓。 */
import cvModule from '@techstark/opencv-js'

import type { OutlineOptions, OutlinePoint } from '@/utils/image-outline'

interface CvMat {
  data: Uint8Array
  data32S: Int32Array
  delete: () => void
}

interface CvMatVector {
  size: () => number
  get: (index: number) => CvMat
  delete: () => void
}

interface CvModule {
  Mat: new (rows: number, cols: number, type: number) => CvMat
  MatVector: new () => CvMatVector
  CV_8UC1: number
  CV_8UC4: number
  THRESH_BINARY: number
  RETR_EXTERNAL: number
  CHAIN_APPROX_SIMPLE: number
  split: (src: CvMat, channels: CvMatVector) => void
  threshold: (src: CvMat, dst: CvMat, threshold: number, max: number, type: number) => void
  findContours: (
    src: CvMat,
    contours: CvMatVector,
    hierarchy: CvMat,
    mode: number,
    method: number,
  ) => void
}

function waitForRuntime(cv: CvModule): Promise<void> {
  if (cv.Mat) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const started = Date.now()
    const timer = setInterval(() => {
      if (cv.Mat) {
        clearInterval(timer)
        resolve()
      } else if (Date.now() - started > 20_000) {
        clearInterval(timer)
        reject(new Error('OpenCV.js runtime timed out.'))
      }
    }, 100)
  })
}

function polygonArea(points: OutlinePoint[]): number {
  let area = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!
    area += current.x * next.y - next.x * current.y
  }
  return Math.abs(area / 2)
}

/** 在当前线程运行 OpenCV.js，提取所有外轮廓。 */
export async function extractLoopsWithOpenCv(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: OutlineOptions,
): Promise<OutlinePoint[][]> {
  const cv = cvModule as unknown as CvModule
  await waitForRuntime(cv)

  const src = new cv.Mat(height, width, cv.CV_8UC4)
  const channels = new cv.MatVector()
  const binary = new cv.Mat(0, 0, cv.CV_8UC1)
  const contours = new cv.MatVector()
  const hierarchy = new cv.Mat(0, 0, cv.CV_8UC1)

  try {
    src.data.set(new Uint8Array(data.buffer))
    cv.split(src, channels)
    const alpha = channels.get(3)
    try {
      cv.threshold(alpha, binary, options.threshold, 255, cv.THRESH_BINARY)
    } finally {
      alpha.delete()
    }
    cv.findContours(binary, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)

    const minArea = Math.max(8, width * height * 0.00002)
    const loops: OutlinePoint[][] = []
    for (let index = 0; index < contours.size(); index += 1) {
      const contour = contours.get(index)
      try {
        const values = contour.data32S
        const loop: OutlinePoint[] = []
        for (let pointIndex = 0; pointIndex + 1 < values.length; pointIndex += 2) {
          loop.push({ x: values[pointIndex]!, y: values[pointIndex + 1]! })
        }
        if (loop.length >= 3 && polygonArea(loop) >= minArea) loops.push(loop)
      } finally {
        contour.delete()
      }
    }

    loops.sort((a, b) => polygonArea(b) - polygonArea(a))
    const selected = options.allSubjects ? loops : loops.slice(0, 1)
    if (!selected.length) throw new Error('No opaque outline was found.')
    return selected
  } finally {
    src.delete()
    channels.delete()
    binary.delete()
    contours.delete()
    hierarchy.delete()
  }
}
