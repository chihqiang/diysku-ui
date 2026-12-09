/**
 * 全局领域枚举定义。
 * 商城、设计工作室和后台共用这些枚举。
 * 枚举值会持久化到模拟存储中，如需重命名请先安排数据迁移。
 */

export enum Currency {
  /** 美元。 */
  USD = 'USD',
  /** 欧元。 */
  EUR = 'EUR',
  /** 英镑。 */
  GBP = 'GBP',
  /** 人民币。 */
  CNY = 'CNY',
}

export enum Locale {
  /** 英文。 */
  English = 'en',
  /** 简体中文。 */
  Chinese = 'zh-CN',
}

export enum ProductStatus {
  /** 草稿，商品尚未发布。 */
  Draft = 'draft',
  /** 上架，商品对顾客可见。 */
  Active = 'active',
  /** 归档，商品已下架且不再展示。 */
  Archived = 'archived',
}

export enum ProductStageSide {
  /** 正面。 */
  Front = 'front',
  /** 背面。 */
  Back = 'back',
  /** 左侧面。 */
  Left = 'left',
  /** 右侧面。 */
  Right = 'right',
}

export enum ProductOptionType {
  /** 尺码选项。 */
  Size = 'size',
  /** 颜色选项。 */
  Color = 'color',
  /** 材质选项。 */
  Material = 'material',
  /** 表面处理选项。 */
  Finish = 'finish',
  /** 下拉选择选项。 */
  Select = 'select',
  /** 数量选项。 */
  Quantity = 'quantity',
}

export enum PrintMethod {
  /** 数码直喷。 */
  Dtg = 'dtg',
  /** 丝网印刷。 */
  ScreenPrint = 'screen-print',
  /** 刺绣。 */
  Embroidery = 'embroidery',
  /** UV 打印。 */
  Uv = 'uv',
}

export enum CategoryType {
  /** 商品分类。 */
  Product = 'product',
  /** 设计模板分类。 */
  Template = 'template',
  /** 剪贴画分类。 */
  Clipart = 'clipart',
}

export enum DesignObjectKind {
  /** 文字图层。 */
  Text = 'text',
  /** 图片图层。 */
  Image = 'image',
  /** 剪贴画图层。 */
  Clipart = 'clipart',
  /** 形状图层。 */
  Shape = 'shape',
  /** 组合对象。 */
  Group = 'group',
}

export enum TextEffect {
  /** 无特效。 */
  None = 'none',
  /** 弧形文字。 */
  Curved = 'curved',
  /** 拱桥形文字。 */
  Bridge = 'bridge',
  /** 倾斜文字。 */
  Oblique = 'oblique',
}

export enum ShapeKind {
  /** 矩形。 */
  Rectangle = 'rectangle',
  /** 圆形。 */
  Circle = 'circle',
  /** 三角形。 */
  Triangle = 'triangle',
  /** 星形。 */
  Star = 'star',
  /** 直线。 */
  Line = 'line',
  /** 心形。 */
  Heart = 'heart',
  /** 六边形。 */
  Hexagon = 'hexagon',
  /** 菱形。 */
  Diamond = 'diamond',
  /** 箭头。 */
  Arrow = 'arrow',
  /** 对话气泡。 */
  Bubble = 'bubble',
}

export enum FontCategory {
  /** 无衬线字体。 */
  Sans = 'sans',
  /** 衬线字体。 */
  Serif = 'serif',
  /** 展示字体。 */
  Display = 'display',
  /** 手写体。 */
  Script = 'script',
}

export enum DesignStatus {
  /** 草稿，尚未保存完成。 */
  Draft = 'draft',
  /** 已保存。 */
  Saved = 'saved',
  /** 已下单。 */
  Ordered = 'ordered',
}

export enum OrderStatus {
  /** 待处理。 */
  Pending = 'pending',
  /** 处理中。 */
  Processing = 'processing',
  /** 已发货。 */
  Shipped = 'shipped',
  /** 已送达。 */
  Delivered = 'delivered',
  /** 已取消。 */
  Cancelled = 'cancelled',
}

export enum PaymentStatus {
  /** 未支付。 */
  Unpaid = 'unpaid',
  /** 已支付。 */
  Paid = 'paid',
  /** 已退款。 */
  Refunded = 'refunded',
}

export enum PaymentMethod {
  /** 银行卡支付。 */
  Card = 'card',
  /** PayPal 支付。 */
  PayPal = 'paypal',
  /** 货到付款。 */
  CashOnDelivery = 'cod',
}

export enum ShippingMethod {
  /** 标准配送。 */
  Standard = 'standard',
  /** 快捷配送。 */
  Express = 'express',
  /** 到店自提。 */
  Pickup = 'pickup',
}

export enum UserRole {
  /** 普通顾客。 */
  Customer = 'customer',
  /** 管理员。 */
  Admin = 'admin',
}

export enum ProductSort {
  /** 按精选程度排序。 */
  Featured = 'featured',
  /** 最新上架。 */
  Newest = 'newest',
  /** 价格从低到高。 */
  PriceAsc = 'price-asc',
  /** 价格从高到低。 */
  PriceDesc = 'price-desc',
  /** 销量最高。 */
  BestSelling = 'best-selling',
}

export enum ProductAvailability {
  /** 有现货。 */
  InStock = 'in-stock',
  /** 按需制作。 */
  MadeToOrder = 'made-to-order',
  /** 已售罄。 */
  SoldOut = 'sold-out',
}
