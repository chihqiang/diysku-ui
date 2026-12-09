/** 商品目录相关数据类型。 */
import type {
  CategoryType,
  DesignObjectKind,
  FontCategory,
  PrintMethod,
  ProductAvailability,
  ProductOptionType,
  ProductStageSide,
  ProductStatus,
  ShapeKind,
  TextEffect,
} from './enums'

export interface PrintArea {
  /** 相对于样机图片归一化（0–1）的印刷区域左上角 X 坐标。 */
  x: number
  /** 相对于样机图片归一化（0–1）的印刷区域左上角 Y 坐标。 */
  y: number
  /** 相对于样机图片归一化（0–1）的印刷区域宽度。 */
  width: number
  /** 相对于样机图片归一化（0–1）的印刷区域高度。 */
  height: number
}

export interface ProductStage {
  /** 印刷面的唯一标识。 */
  id: string
  /** 印刷面名称，例如「正面」「背面」。 */
  name: string
  /** 印刷面所在方位。 */
  side: ProductStageSide
  /** 该印刷面的样机图片地址。 */
  imageUrl: string
  /** 样机图片的替代文本，用于无障碍访问。 */
  alt: string
  /** 该印刷面的可印刷区域。 */
  printArea: PrintArea
  /** 印刷区域的实际物理宽度（厘米），用于 PPI 精度检查。 */
  printWidthCm?: number
  /** 该印刷面的背景图或背景色。 */
  background?: string
}

export interface ProductOptionValue {
  /** 选项值的唯一标识。 */
  id: string
  /** 选项值的展示名称。 */
  label: string
  /** 选项值对应的实际值。 */
  value: string
  /** 选择该值时的价格增减额。 */
  priceDelta: number
  /** 颜色选项对应的色块色值。 */
  swatch?: string
  /** 选项值的补充说明。 */
  description?: string
}

export interface ProductOption {
  /** 商品选项的唯一标识。 */
  id: string
  /** 选项名称，例如「尺码」。 */
  name: string
  /** 选项类型，决定交互与展示方式。 */
  type: ProductOptionType
  /** 是否必选。 */
  required: boolean
  /** 该选项下所有可选值。 */
  values: ProductOptionValue[]
  /** 选项的帮助提示文案。 */
  helpText?: string
}

export interface QuantityPriceTier {
  /** 享受该折扣的最低购买数量。 */
  minQuantity: number
  /** 应用至单件价格的折扣百分比，取值 0–100。 */
  discountPercent: number
}

export interface ProductPackage {
  /** 套装的唯一标识。 */
  id: string
  /** 套装的展示名称。 */
  label: string
  /** 套装内商品数量。 */
  quantity: number
  /** 套装的固定商品小计，不含印刷与设计附加费用。 */
  totalPrice: number
}

export interface ProductVariant {
  /** 商品变体的唯一标识。 */
  id: string
  /** 商品变体的库存单位编码。 */
  sku: string
  /** 选项 ID 到选项值 ID 的映射，标识该变体的选项组合。 */
  combination: Record<string, string>
  /** 以货币最小单位表示的绝对单件价格。 */
  price: number
  /** 该变体是否可售。 */
  available: boolean
}

export interface ProductPrinting {
  /** 印刷工艺的唯一标识。 */
  id: string
  /** 印刷工艺名称。 */
  name: string
  /** 印刷工艺的工艺类型。 */
  method: PrintMethod
  /** 该印刷工艺的附加费用。 */
  price: number
  /** 印刷工艺的说明文案。 */
  description: string
}

export interface ProductSpec {
  /** 规格项名称，例如「材质」。 */
  label: string
  /** 规格项对应的值，例如「纯棉」。 */
  value: string
}

export interface Product {
  /** 商品唯一标识。 */
  id: string
  /** 商品 URL 标识。 */
  slug: string
  /** 商品名称。 */
  name: string
  /** 商品简短标语。 */
  tagline: string
  /** 商品详细描述。 */
  description: string
  /** 所属分类 ID。 */
  categoryId: string
  /** 商品基础价格。 */
  basePrice: number
  /** 划线价，用于展示折扣前的原价。 */
  compareAtPrice?: number
  /** 商品展示图片地址列表。 */
  images: string[]
  /** 商品可设计的印刷面列表。 */
  stages: ProductStage[]
  /** 商品可选选项列表。 */
  options: ProductOption[]
  /** 商品的 SKU 变体列表。 */
  variants?: ProductVariant[]
  /** 数量阶梯折扣列表。 */
  quantityTiers?: QuantityPriceTier[]
  /** 固定数量套装列表。 */
  packages?: ProductPackage[]
  /** 商品支持的印刷工艺列表。 */
  printings: ProductPrinting[]
  /** 商品规格参数列表。 */
  specs: ProductSpec[]
  /** 商品标签列表，用于筛选与搜索。 */
  tags: string[]
  /** 商品上架状态。 */
  status: ProductStatus
  /** 商品库存状态。 */
  availability: ProductAvailability
  /** 是否为精选商品。 */
  featured: boolean
  /** 商品评分（如 4.5）。 */
  rating: number
  /** 评价数量。 */
  reviewCount: number
  /** 已售数量。 */
  soldCount: number
  /** 商品创建时间（ISO 日期字符串）。 */
  createdAt: string
  /** 商品最后更新时间（ISO 日期字符串）。 */
  updatedAt: string
}

export interface Category {
  /** 分类唯一标识。 */
  id: string
  /** 分类名称。 */
  name: string
  /** 分类 URL 标识。 */
  slug: string
  /** 分类描述。 */
  description: string
  /** 分类类型，区分商品、模板与剪贴画。 */
  type: CategoryType
  /** 分类封面图片地址。 */
  image?: string
  /** 分类主题强调色。 */
  accent: string
  /** 是否为精选分类。 */
  featured: boolean
}

export interface ClipartPath {
  /** SVG path 的 d 属性，描述剪贴画轮廓。 */
  d: string
  /** SVG 填充规则，决定重叠区域如何填充。 */
  fillRule?: 'nonzero' | 'evenodd'
}

export interface Clipart {
  /** 剪贴画唯一标识。 */
  id: string
  /** 剪贴画名称。 */
  name: string
  /** 所属分类 ID。 */
  categoryId: string
  /** 剪贴画标签列表。 */
  tags: string[]
  /** 构成剪贴画的 SVG 路径列表。 */
  paths: ClipartPath[]
  /** 剪贴画画布尺寸（宽高）。 */
  viewBox: { width: number; height: number }
  /** 是否为精选剪贴画。 */
  featured: boolean
  /** 被使用次数。 */
  useCount: number
}

export interface TemplateTextLayer {
  /** 图层上显示的文字内容。 */
  text: string
  /** 文字使用的字体族。 */
  fontFamily: string
  /** 字号大小。 */
  fontSize: number
  /** 文字填充颜色。 */
  fill: string
  /** 图层左上角 X 坐标。 */
  x: number
  /** 图层左上角 Y 坐标。 */
  y: number
  /** 图层宽度。 */
  width: number
  /** 图层旋转角度。 */
  rotation?: number
  /** 字符间距。 */
  letterSpacing?: number
  /** 文本对齐方式。 */
  align?: 'left' | 'center' | 'right'
  /** 文字特效，如弧形、拱形等。 */
  effect?: TextEffect
}

export interface TemplateShapeLayer {
  /** 形状类型，如矩形、圆形等。 */
  kind: ShapeKind
  /** 形状填充颜色。 */
  fill: string
  /** 图层左上角 X 坐标。 */
  x: number
  /** 图层左上角 Y 坐标。 */
  y: number
  /** 形状宽度。 */
  width: number
  /** 形状高度。 */
  height: number
  /** 图层旋转角度。 */
  rotation?: number
  /** 图层不透明度。 */
  opacity?: number
}

export interface TemplateClipartLayer {
  /** 引用的剪贴画 ID。 */
  clipartId: string
  /** 剪贴画填充颜色。 */
  fill: string
  /** 图层左上角 X 坐标。 */
  x: number
  /** 图层左上角 Y 坐标。 */
  y: number
  /** 剪贴画缩放比例。 */
  scale: number
}

export interface DesignTemplate {
  /** 模板唯一标识。 */
  id: string
  /** 模板名称。 */
  name: string
  /** 所属分类 ID。 */
  categoryId: string
  /** 模板描述。 */
  description: string
  /** 模板标签列表。 */
  tags: string[]
  /** 模板价格。 */
  price: number
  /** 是否为精选模板。 */
  featured: boolean
  /** 模板预览图配置。 */
  preview: {
    /** 预览背景图或背景色。 */
    background: string
    /** 预览前景图。 */
    foreground: string
  }
  /** 模板包含的文字图层列表。 */
  textLayers: TemplateTextLayer[]
  /** 模板包含的形状图层列表。 */
  shapeLayers: TemplateShapeLayer[]
  /** 模板包含的剪贴画图层列表。 */
  clipartLayers?: TemplateClipartLayer[]
}

export interface FontDefinition {
  /** 字体族名称，用于 CSS font-family。 */
  family: string
  /** 字体展示名称。 */
  label: string
  /** 字体分类，如无衬线、衬线等。 */
  category: FontCategory
  /** 该字体可用的字重列表。 */
  weights: number[]
  /** 字体预览文本。 */
  previewText: string
}

export interface Testimonial {
  /** 用户评价唯一标识。 */
  id: string
  /** 评价引用文案。 */
  quote: string
  /** 评价作者姓名。 */
  author: string
  /** 评价作者身份或角色。 */
  role: string
  /** 评价评分。 */
  rating: number
  /** 作者头像占位文字（姓名首字母）。 */
  initials: string
  /** 评价卡片的强调色。 */
  accent: string
}

/** 设计工作室图层面板中附加到图层的元数据。 */
export interface DesignLayerSummary {
  /** 图层唯一标识。 */
  id: string
  /** 图层对象类型。 */
  kind: DesignObjectKind
  /** 图层名称。 */
  name: string
  /** 图层是否可见。 */
  visible: boolean
  /** 图层是否锁定。 */
  locked: boolean
}

export interface ShapePreset {
  /** 预设形状的类型。 */
  kind: ShapeKind
  /** 预设形状的展示名称。 */
  name: string
  /** 预设形状的图标标识。 */
  icon: string
}
