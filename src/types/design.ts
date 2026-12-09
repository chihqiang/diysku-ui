/** 设计相关数据类型。 */
import type { DesignStatus } from './enums'

/** 序列化的 Fabric.js 画布数据。刻意保持不透明，由 Fabric 自己维护其结构。 */
export type FabricDocument = Record<string, unknown>

export interface DesignStageSnapshot {
  /** 对应印刷面的唯一标识。 */
  stageId: string
  /** 该印刷面的序列化画布数据。 */
  canvas: FabricDocument
  /** 生成快照时的画布宽度，加载时需要据此重新缩放。 */
  canvasWidth?: number
  /** 生成快照时的画布高度，加载时需要据此重新缩放。 */
  canvasHeight?: number
  /** 该印刷面的缩略图地址。 */
  thumbnail?: string
}

export interface DesignDocument {
  /** 文档结构版本号，当前固定为 1。 */
  version: 1
  /** 关联商品 ID。 */
  productId: string
  /** 当前激活的印刷面 ID。 */
  activeStageId: string
  /** 印刷面 ID 到画布快照的映射。 */
  stages: Record<string, DesignStageSnapshot>
}

export interface Design {
  /** 设计唯一标识。 */
  id: string
  /** 设计名称。 */
  name: string
  /** 关联商品 ID。 */
  productId: string
  /** 创建用户 ID，游客设计时为空。 */
  userId?: string
  /** 设计文档内容。 */
  document: DesignDocument
  /** 设计缩略图地址。 */
  thumbnail: string
  /** 设计状态。 */
  status: DesignStatus
  /** 设计创建时间（ISO 日期字符串）。 */
  createdAt: string
  /** 设计最后更新时间（ISO 日期字符串）。 */
  updatedAt: string
}

export interface DesignReference {
  /** 关联设计 ID。 */
  id: string
  /** 关联设计名称。 */
  name: string
  /** 关联设计缩略图地址。 */
  thumbnail: string
  /** 设计覆盖的印刷面数量。 */
  stageCount: number
}

export interface StudioDesignFile {
  /** 文件格式版本号，当前固定为 1。 */
  version: 1
  /** 设计名称。 */
  name: string
  /** 关联商品的 URL 标识。 */
  productSlug: string
  /** 设计文档内容。 */
  document: DesignDocument
}

export interface DesignVersion {
  /** 版本唯一标识。 */
  id: string
  /** 所属设计 ID。 */
  designId: string
  /** 版本创建时间（ISO 日期字符串）。 */
  createdAt: string
  /** 该版本的文档快照。 */
  document: DesignDocument
}

export type StudioTool =
  /** 商品选择工具。 */
  | 'product'
  /** 模板工具。 */
  | 'templates'
  /** 文字工具。 */
  | 'text'
  /** 图片上传工具。 */
  | 'images'
  /** 剪贴画工具。 */
  | 'cliparts'
  /** 形状工具。 */
  | 'shapes'
  /** 手绘工具。 */
  | 'drawing'
  /** 图层管理面板。 */
  | 'layers'

export type ImageMask =
  /** 不应用遮罩。 */
  | 'none'
  /** 圆形遮罩。 */
  | 'circle'
  /** 圆角矩形遮罩。 */
  | 'rounded'
  /** 星形遮罩。 */
  | 'star'

export interface StudioGroupingState {
  /** 当前选中的对象数量。 */
  count: number
  /** 是否可以执行组合操作。 */
  canGroup: boolean
  /** 是否可以执行取消组合操作。 */
  canUngroup: boolean
  /** 当前选中内容是否为组合对象。 */
  isGroup: boolean
}

export interface StudioSelection {
  /** 选中对象唯一标识。 */
  id: string
  /** 对象类型标识，如 text、image 等。 */
  kind: string
  /** 对象名称。 */
  name: string
  /** 文字对象的文本内容。 */
  text?: string
  /** 文字对象的字体族。 */
  fontFamily?: string
  /** 文字对象的字号。 */
  fontSize?: number
  /** 对象填充颜色。 */
  fill?: string
  /** 文字对齐方式。 */
  textAlign?: string
  /** 字符间距。 */
  charSpacing?: number
  /** 行高。 */
  lineHeight?: number
  /** 对象不透明度。 */
  opacity: number
  /** 对象旋转角度。 */
  rotation: number
  /** 对象是否锁定。 */
  locked: boolean
  /** 对象是否可见。 */
  visible: boolean
  /** 对象宽度。 */
  width: number
  /** 对象高度。 */
  height: number
  /** 是否为图片对象。 */
  isImage?: boolean
  /** 图片亮度。 */
  brightness?: number
  /** 图片饱和度。 */
  saturation?: number
  /** 图片对比度。 */
  contrast?: number
  /** 图片应用的遮罩类型。 */
  mask?: ImageMask
  /** 图片的每英寸像素数，用于印刷精度检查。 */
  ppi?: number
  /** 图片的原始像素宽度。 */
  pixelWidth?: number
  /** 图片的原始像素高度。 */
  pixelHeight?: number
  /** 是否为路径文字对象。 */
  isPathText?: boolean
  /** 路径文字使用的特效。 */
  pathEffect?: import('./enums').TextEffect
  /** 路径文字特效的强度。 */
  pathStrength?: number
}

export type StudioExportFormat =
  /** PNG 位图格式。 */
  | 'png'
  /** SVG 矢量格式。 */
  | 'svg'
  /** PDF 文档格式。 */
  | 'pdf'

export type StudioExportScope =
  /** 仅导出当前印刷面。 */
  | 'current'
  /** 导出全部印刷面。 */
  | 'all'

export type StudioExportUnit =
  /** 厘米。 */
  | 'cm'
  /** 英寸。 */
  | 'in'

export interface StudioExportOptions {
  /** 导出文件格式。 */
  format: StudioExportFormat
  /** 导出范围，当前印刷面或全部。 */
  scope: StudioExportScope
  /** 是否包含商品底图。 */
  includeBase: boolean
  /** 导出尺寸数值。 */
  width: number
  /** 导出尺寸使用的单位。 */
  unit: StudioExportUnit
  /** 导出分辨率，取值 150、300 或 600 DPI。 */
  dpi: 150 | 300 | 600
  /** 出血位尺寸。 */
  bleed: number
  /** 是否添加裁切标记。 */
  cropMarks: boolean
}

export interface StudioCanvasHandle {
  /**
   * 添加预设样式的文字图层。
   * @param preset 文字预设样式。
   * @param effect 可选的文字特效。
   */
  addText: (
    preset: 'heading' | 'subheading' | 'body' | 'script',
    effect?: import('./enums').TextEffect,
  ) => void
  /** 根据文本内容生成二维码并添加到画布。 */
  addQrCode: (text: string) => Promise<void>
  /** 上传图片并添加到画布。 */
  addImage: (src: string, name?: string) => Promise<void>
  /** 将剪贴画添加到画布。 */
  addClipart: (clipart: import('./catalog').Clipart, fill?: string) => void
  /** 将预设形状添加到画布。 */
  addShape: (kind: import('./enums').ShapeKind, fill?: string) => void
  /**
   * 应用设计模板到画布。
   * @param mode 追加到现有内容或替换当前内容。
   */
  applyTemplate: (
    template: import('./catalog').DesignTemplate,
    cliparts: import('./catalog').Clipart[],
    mode?: 'append' | 'replace',
  ) => Promise<void>
  /** 撤销上一步操作。 */
  undo: () => Promise<void>
  /** 重做已撤销的操作。 */
  redo: () => Promise<void>
  /** 删除当前选中的对象。 */
  deleteSelected: () => void
  /** 复制当前选中的对象。 */
  duplicateSelected: () => Promise<void>
  /** 按 ID 选中指定图层。 */
  selectLayer: (id: string) => void
  /** 切换指定图层的可见状态。 */
  toggleVisibility: (id: string) => void
  /** 切换指定图层的锁定状态。 */
  toggleLock: (id: string) => void
  /** 上移或下移指定图层。 */
  moveLayer: (id: string, direction: 'up' | 'down') => void
  /** 重命名指定图层。 */
  renameLayer: (id: string, name: string) => void
  /** 用属性补丁更新当前选中对象。 */
  updateSelected: (patch: Partial<StudioSelection>) => Promise<void>
  /** 替换当前选中图片资源。 */
  replaceSelectedImage: (src: string, name?: string) => Promise<void>
  /** 为当前选中图片应用遮罩。 */
  applyImageMask: (mask: ImageMask) => void
  /** 按指定比例裁切图片，传入 null 表示退出裁切模式。 */
  cropImage: (ratio: number | null) => void
  /** 开启或关闭手绘模式。 */
  setDrawingMode: (enabled: boolean) => void
  /** 设置画笔颜色和线宽。 */
  setBrush: (options: { color: string; width: number }) => void
  /** 清空画布上的全部对象。 */
  clearCanvas: () => void
  /** 选中画布上的全部对象。 */
  selectAll: () => void
  /** 将当前选中的多个对象组合。 */
  groupSelected: () => void
  /** 取消当前选中组合的组合状态。 */
  ungroupSelected: () => void
  /** 获取当前印刷面的画布快照。 */
  getStageState: () => DesignStageSnapshot | null
  /** 生成当前画布的缩略图地址。 */
  getThumbnail: () => Promise<string>
  /** 将画布内容适配到视口。 */
  fit: () => void
}
